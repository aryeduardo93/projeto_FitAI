import { ArrowLeft, CalendarDays, Dumbbell, Target, UserRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { GeneratePlanButton } from "@/components/plans/generate-plan-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import {
  experienceLabels,
  goalLabels,
  profileForPlanSchema,
} from "@/lib/training-plan";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function NewPlanPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    redirect("/login");
  }

  const { data: storedProfile, error } = await supabase
    .from("profiles")
    .select(
      "name, age, weight_kg, height_cm, goal, experience_level, training_days_per_week",
    )
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("Não foi possível carregar seu perfil.");
  }

  if (!storedProfile) {
    redirect("/onboarding");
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
    redirect("/onboarding");
  }

  const profile = profileResult.data;

  return (
    <main className="relative min-h-screen overflow-hidden px-5 py-8 sm:px-8">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.18),transparent_42%)]" />
      <div className="mx-auto max-w-3xl">
        <Link
          href="/dashboard"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "mb-6 text-muted-foreground hover:text-foreground",
          )}
        >
          <ArrowLeft aria-hidden="true" />
          Voltar ao dashboard
        </Link>

        <header className="mb-8">
          <p className="text-sm font-medium text-violet-300">Plano inteligente</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Seu próximo ciclo de treino
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Confira seu perfil. A IA usará estes dados para montar um plano
            personalizado de 30 dias.
          </p>
        </header>

        <Card className="border-white/10 bg-card/70 shadow-2xl shadow-violet-950/20 backdrop-blur-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Dumbbell aria-hidden="true" className="size-5 text-violet-300" />
              Resumo do perfil
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <ProfileItem
                icon={UserRound}
                label="Aluno"
                value={`${profile.name}, ${profile.age} anos`}
              />
              <ProfileItem
                icon={Target}
                label="Objetivo"
                value={goalLabels[profile.goal]}
              />
              <ProfileItem
                icon={Dumbbell}
                label="Nível"
                value={experienceLabels[profile.experienceLevel]}
              />
              <ProfileItem
                icon={CalendarDays}
                label="Frequência"
                value={`${profile.trainingDaysPerWeek} dias por semana`}
              />
            </div>

            <div className="rounded-xl border border-white/10 bg-background/40 px-4 py-3 text-sm text-muted-foreground">
              {profile.weightKg} kg · {profile.heightCm} cm · plano de 30 dias
            </div>

            <GeneratePlanButton profile={profile} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

type ProfileItemProps = {
  icon: typeof UserRound;
  label: string;
  value: string;
};

function ProfileItem({ icon: Icon, label, value }: ProfileItemProps) {
  return (
    <div className="rounded-xl border border-white/10 bg-background/35 p-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon aria-hidden="true" className="size-4 text-violet-300" />
        {label}
      </div>
      <p className="mt-2 font-medium">{value}</p>
    </div>
  );
}
