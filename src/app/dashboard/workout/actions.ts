"use server";

import { createClient } from "@/lib/supabase/server";
import { workoutsSchema } from "@/lib/training-plan";

type CompleteWorkoutResult =
  | { success: true }
  | { success: false; message: string };

export async function completeWorkout(
  planId: number,
): Promise<CompleteWorkoutResult> {
  if (!Number.isSafeInteger(planId) || planId <= 0) {
    return { success: false, message: "Plano inválido." };
  }

  const supabase = await createClient();
  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (claimsError || !userId) {
    return {
      success: false,
      message: "Sua sessão expirou. Entre novamente para continuar.",
    };
  }

  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, duration_days, workouts, start_date")
    .eq("id", planId)
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (planError || !plan) {
    return {
      success: false,
      message: "Não foi possível encontrar seu plano ativo.",
    };
  }

  const parsedWorkouts = workoutsSchema.safeParse(plan.workouts);

  if (!parsedWorkouts.success) {
    return {
      success: false,
      message: "Os dados deste plano estão incompletos.",
    };
  }

  const today = getTodayInSaoPaulo();
  const planDay = getCurrentPlanDay(
    plan.start_date,
    plan.duration_days,
    today,
  );
  const workoutIndex = (planDay - 1) % parsedWorkouts.data.length;
  const workout = parsedWorkouts.data[workoutIndex];

  const { data: existingCheckin, error: existingCheckinError } =
    await supabase
      .from("checkins")
      .select("id")
      .eq("user_id", userId)
      .eq("plan_id", plan.id)
      .eq("checkin_date", today)
      .maybeSingle();

  if (existingCheckinError) {
    return {
      success: false,
      message: "Não foi possível verificar o treino de hoje.",
    };
  }

  if (existingCheckin) {
    return { success: true };
  }

  const { error: insertError } = await supabase.from("checkins").insert({
    user_id: userId,
    plan_id: plan.id,
    day_number: planDay,
    workout_completed: {
      title: workout.title,
      exercises: workout.exercises.map((exercise) => exercise.name),
    },
  });

  if (insertError) {
    if (insertError.code === "23505") {
      return { success: true };
    }

    return {
      success: false,
      message: "Não foi possível registrar o treino. Tente novamente.",
    };
  }

  return { success: true };
}

function getTodayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getCurrentPlanDay(
  startDate: string,
  durationDays: number,
  today: string,
): number {
  const elapsedDays = Math.floor(
    (Date.parse(`${today}T00:00:00Z`) -
      Date.parse(`${startDate}T00:00:00Z`)) /
      86_400_000,
  );

  return Math.min(durationDays, Math.max(1, elapsedDays + 1));
}
