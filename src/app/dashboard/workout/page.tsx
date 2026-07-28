import { Dumbbell } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { workoutsSchema } from "@/lib/training-plan";

import { WorkoutSession } from "./workout-session";

export const dynamic = "force-dynamic";

export default async function WorkoutPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    redirect("/login?next=/dashboard/workout");
  }

  const { data: activePlan, error: planError } = await supabase
    .from("plans")
    .select("id, duration_days, workouts, start_date")
    .eq("user_id", userId)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (planError) {
    throw new Error("Não foi possível carregar o treino de hoje.");
  }

  if (!activePlan) {
    return (
      <WorkoutMessage
        title="Você ainda não tem um plano de treino"
        description="Gere seu primeiro plano para começar a treinar com o FitAI."
        actionLabel="Gerar meu primeiro plano"
        actionHref="/dashboard/new-plan"
      />
    );
  }

  const today = getTodayInSaoPaulo();
  const { data: todayCheckin, error: checkinError } = await supabase
    .from("checkins")
    .select("id")
    .eq("user_id", userId)
    .eq("plan_id", activePlan.id)
    .eq("checkin_date", today)
    .maybeSingle();

  if (checkinError) {
    throw new Error("Não foi possível verificar o treino de hoje.");
  }

  if (todayCheckin) {
    return (
      <WorkoutMessage
        title="Você já treinou hoje!"
        description="Descanse e volte amanhã 🧘‍♀️"
        actionLabel="Voltar para a dashboard"
        actionHref="/dashboard"
      />
    );
  }

  const parsedWorkouts = workoutsSchema.safeParse(activePlan.workouts);

  if (!parsedWorkouts.success) {
    return (
      <WorkoutMessage
        title="Este plano precisa ser gerado novamente"
        description="Não conseguimos interpretar os exercícios do plano ativo."
        actionLabel="Gerar novo plano"
        actionHref="/dashboard/new-plan"
      />
    );
  }

  const planDay = getCurrentPlanDay(
    activePlan.start_date,
    activePlan.duration_days,
    today,
  );
  const workoutIndex = (planDay - 1) % parsedWorkouts.data.length;
  const workout = parsedWorkouts.data[workoutIndex];

  return (
    <WorkoutSession
      planId={activePlan.id}
      planDay={planDay}
      workout={workout}
    />
  );
}

type WorkoutMessageProps = {
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
};

function WorkoutMessage({
  title,
  description,
  actionLabel,
  actionHref,
}: WorkoutMessageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border border-white/10 bg-card/70 p-7 text-center shadow-xl shadow-black/20">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
          <Dumbbell aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
        <Button
          className="mt-6 h-11 w-full"
          nativeButton={false}
          render={<Link href={actionHref} />}
        >
          {actionLabel}
        </Button>
      </section>
    </main>
  );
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
