import OpenAI from "openai";
import { NextResponse } from "next/server";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import {
  experienceLabels,
  goalLabels,
  profileForPlanSchema,
  trainingPlanJsonSchema,
  trainingPlanSchema,
  type ProfileForPlan,
  type TrainingPlan,
} from "@/lib/training-plan";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const requestSchema = z.object({
  profile: profileForPlanSchema,
});

export async function POST(request: Request): Promise<NextResponse> {
  const requestBody: unknown = await request.json().catch(() => null);
  const parsedRequest = requestSchema.safeParse(requestBody);

  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: "Os dados do perfil são inválidos." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    return NextResponse.json(
      { error: "Sua sessão expirou. Entre novamente." },
      { status: 401 },
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Configure OPENAI_API_KEY no arquivo .env.local." },
      { status: 503 },
    );
  }

  const { data: storedProfile, error: profileError } = await supabase
    .from("profiles")
    .select(
      "name, age, weight_kg, height_cm, goal, experience_level, training_days_per_week",
    )
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json(
      { error: "Não foi possível carregar seu perfil." },
      { status: 500 },
    );
  }

  if (!storedProfile) {
    return NextResponse.json(
      { error: "Conclua seu perfil antes de gerar um plano." },
      { status: 409 },
    );
  }

  const profileResult = profileForPlanSchema.safeParse({
    name: storedProfile.name,
    age: storedProfile.age,
    weightKg: storedProfile.weight_kg,
    heightCm: storedProfile.height_cm,
    goal: storedProfile.goal,
    experienceLevel: storedProfile.experience_level,
    trainingDaysPerWeek: storedProfile.training_days_per_week,
  });

  if (!profileResult.success) {
    return NextResponse.json(
      { error: "Seu perfil está incompleto. Atualize os dados e tente novamente." },
      { status: 409 },
    );
  }

  let plan: TrainingPlan;

  try {
    plan = await generateTrainingPlan(profileResult.data, apiKey);
  } catch (error: unknown) {
    if (error instanceof OpenAI.APIError) {
      if (error.code === "insufficient_quota") {
        return NextResponse.json(
          {
            error:
              "A conta da OpenAI está sem créditos disponíveis. Adicione saldo ou configure o faturamento e tente novamente.",
          },
          { status: 429 },
        );
      }

      if (error.code === "invalid_api_key") {
        return NextResponse.json(
          {
            error:
              "A chave da OpenAI é inválida. Atualize OPENAI_API_KEY no .env.local.",
          },
          { status: 503 },
        );
      }

      if (error.code === "model_not_found") {
        return NextResponse.json(
          {
            error:
              "O modelo configurado não está disponível para esta conta. Atualize OPENAI_MODEL.",
          },
          { status: 503 },
        );
      }
    }

    return NextResponse.json(
      { error: "A IA não conseguiu montar um plano válido. Tente novamente." },
      { status: 502 },
    );
  }

  const { data: previouslyActivePlans, error: activePlansError } =
    await supabase
      .from("plans")
      .select("id")
      .eq("user_id", userId)
      .eq("is_active", true);

  if (activePlansError) {
    return NextResponse.json(
      { error: "Não foi possível preparar o novo plano." },
      { status: 500 },
    );
  }

  const previousPlanIds = previouslyActivePlans.map(
    (previousPlan) => previousPlan.id,
  );

  if (previousPlanIds.length > 0) {
    const { error: deactivateError } = await supabase
      .from("plans")
      .update({ is_active: false })
      .eq("user_id", userId)
      .in("id", previousPlanIds);

    if (deactivateError) {
      return NextResponse.json(
        { error: "Não foi possível desativar o plano anterior." },
        { status: 500 },
      );
    }
  }

  const { data: savedPlan, error: insertError } = await supabase
    .from("plans")
    .insert({
      user_id: userId,
      title: plan.title,
      description: plan.description,
      duration_days: plan.durationDays,
      workouts: plan.workouts,
      is_active: true,
      start_date: getTodayInSaoPaulo(),
    })
    .select("id")
    .single();

  if (insertError) {
    if (previousPlanIds.length > 0) {
      await supabase
        .from("plans")
        .update({ is_active: true })
        .eq("user_id", userId)
        .in("id", previousPlanIds);
    }

    return NextResponse.json(
      { error: "O plano foi gerado, mas não pôde ser salvo." },
      { status: 500 },
    );
  }

  return NextResponse.json({ planId: savedPlan.id }, { status: 201 });
}

async function generateTrainingPlan(
  profile: ProfileForPlan,
  apiKey: string,
): Promise<TrainingPlan> {
  const openai = new OpenAI({ apiKey });
  const model = process.env.OPENAI_MODEL || "gpt-5.6-luna";
  const prompt = buildPrompt(profile);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await openai.responses.create({
      model,
      instructions:
        "Você é um personal trainer profissional, responsável e experiente. Responda em português do Brasil e siga rigorosamente o schema JSON solicitado.",
      input:
        attempt === 0
          ? prompt
          : `${prompt}\n\nA resposta anterior foi inválida. Gere novamente do zero, conferindo todos os campos, quantidades e regras antes de responder.`,
      text: {
        format: {
          type: "json_schema",
          name: "fitai_training_plan",
          strict: true,
          schema: trainingPlanJsonSchema,
        },
      },
    });

    const parsedPlan = parsePlan(response.output_text, profile);

    if (parsedPlan) {
      return parsedPlan;
    }
  }

  throw new Error("A OpenAI não retornou um plano válido.");
}

function parsePlan(
  outputText: string,
  profile: ProfileForPlan,
): TrainingPlan | null {
  try {
    const json: unknown = JSON.parse(outputText);
    const parsed = trainingPlanSchema.safeParse(json);

    if (!parsed.success) {
      return null;
    }

    const uniqueDays = new Set(
      parsed.data.workouts.map((workout) => workout.dayOfWeek),
    );

    if (
      parsed.data.workouts.length !== profile.trainingDaysPerWeek ||
      uniqueDays.size !== parsed.data.workouts.length
    ) {
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}

function buildPrompt(profile: ProfileForPlan): string {
  return `Crie um plano de treino personalizado e seguro com duração de exatamente 30 dias.

Perfil do aluno:
- Nome: ${profile.name}
- Idade: ${profile.age} anos
- Peso: ${profile.weightKg} kg
- Altura: ${profile.heightCm} cm
- Objetivo: ${goalLabels[profile.goal]}
- Nível: ${experienceLabels[profile.experienceLevel]}
- Frequência disponível: ${profile.trainingDaysPerWeek} dias por semana

Regras obrigatórias:
1. Crie exatamente ${profile.trainingDaysPerWeek} treinos semanais, cada um associado a um dia da semana diferente.
2. Cada treino deve ser diferente e adequado ao objetivo e ao nível do aluno.
3. Cada treino deve conter de 5 a 7 exercícios no total.
4. O primeiro exercício de todo treino deve ser um aquecimento e ter category igual a "warmup".
5. Todos os outros exercícios devem ter category igual a "exercise".
6. Para cada exercício, informe nome, séries, repetições ou duração, descanso e uma dica objetiva de execução.
7. Inclua uma dica do dia em cada treino.
8. Não prescreva cargas absolutas. Oriente intensidade e técnica de forma segura.
9. Retorne somente o JSON que respeita o schema fornecido.`;
}

function getTodayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
