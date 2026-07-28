import {
  ArrowRight,
  Check,
  Dumbbell,
  LogOut,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardHomeButton } from "@/components/dashboard/home-button";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

import { signOut } from "./actions";

export const dynamic = "force-dynamic";

const weekDayIndexes: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    redirect("/login");
  }

  const [profileResult, activePlanResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("name")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("plans")
      .select("id, title, duration_days, workouts, start_date")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileResult.error || activePlanResult.error) {
    throw new Error("Não foi possível carregar os dados da dashboard.");
  }

  if (!profileResult.data) {
    redirect("/onboarding");
  }

  const profile = profileResult.data;
  const activePlan = activePlanResult.data;
  const firstName = profile.name.split(" ")[0] || "atleta";

  const checkinsResult = activePlan
    ? await supabase
        .from("checkins")
        .select("day_number, checkin_date")
        .eq("user_id", userId)
        .eq("plan_id", activePlan.id)
        .order("day_number", { ascending: true })
    : { data: [], error: null };

  if (checkinsResult.error) {
    throw new Error("Não foi possível carregar seus check-ins.");
  }

  const today = getTodayInSaoPaulo();
  const planDay = activePlan
    ? getCurrentPlanDay(
        activePlan.start_date,
        activePlan.duration_days,
        today,
      )
    : 0;
  const completedDays = new Set(
    checkinsResult.data.map((checkin) => checkin.day_number),
  );
  const trainedToday = checkinsResult.data.some(
    (checkin) => checkin.checkin_date === today,
  );
  const scheduledDays = activePlan
    ? getScheduledPlanDays(
        activePlan.start_date,
        activePlan.duration_days,
        extractWorkoutWeekDays(activePlan.workouts),
      )
    : [];
  const completedScheduledDays = scheduledDays.filter((day) =>
    completedDays.has(day),
  ).length;
  const progressPercentage =
    scheduledDays.length > 0
      ? Math.min(
          100,
          Math.round((completedScheduledDays / scheduledDays.length) * 100),
        )
      : 0;

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-5 sm:px-8 sm:py-7 lg:px-10">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.14),transparent_62%)]" />

      <div className="mx-auto max-w-5xl">
        <DashboardHeader />

        <section className="pb-7 pt-10 sm:pb-9 sm:pt-12">
          <p className="text-sm font-medium text-violet-300">Seu progresso</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Olá, {firstName}! 💪
          </h1>
          {activePlan ? (
            <p className="mt-3 text-muted-foreground">
              {getMotivationalMessage(progressPercentage)}
            </p>
          ) : null}
        </section>

        {activePlan ? (
          <div className="space-y-5">
            <section className="rounded-2xl border border-white/10 bg-card/70 p-5 shadow-xl shadow-black/10 backdrop-blur-xl sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet-300">
                    Plano ativo
                  </p>
                  <h2 className="mt-2 text-xl font-semibold sm:text-2xl">
                    {activePlan.title}
                  </h2>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-medium">
                    Dia {planDay} de {activePlan.duration_days}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {progressPercentage}% concluído
                  </p>
                </div>
              </div>

              <div
                className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/7"
                role="progressbar"
                aria-label="Progresso do plano"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercentage}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 via-violet-400 to-indigo-500 transition-[width] duration-700"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-card/60 p-4 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Calendário do plano</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Acompanhe cada dia do seu ciclo
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {completedScheduledDays}/{scheduledDays.length} treinos
                </span>
              </div>

              <PlanCalendar
                durationDays={activePlan.duration_days}
                currentDay={planDay}
                completedDays={completedDays}
                scheduledDays={new Set(scheduledDays)}
              />

              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-[0.7rem] text-muted-foreground">
                <Legend colorClass="bg-emerald-500" label="Concluído" />
                <Legend colorClass="bg-violet-500" label="Hoje" />
                <Legend colorClass="bg-red-500/50" label="Treino perdido" />
                <Legend colorClass="bg-white/10" label="Futuro ou descanso" />
              </div>
            </section>

            {trainedToday ? (
              <Button
                type="button"
                size="lg"
                className="h-14 w-full text-base"
                disabled
              >
                <Check aria-hidden="true" />
                Treino concluído ✓
              </Button>
            ) : (
              <Button
                size="lg"
                className="h-14 w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-base text-white shadow-lg shadow-violet-950/30 hover:from-violet-500 hover:to-indigo-500"
                nativeButton={false}
                render={<Link href="/dashboard/workout" />}
              >
                <Dumbbell aria-hidden="true" />
                Treinar agora
                <ArrowRight aria-hidden="true" className="ml-auto" />
              </Button>
            )}
          </div>
        ) : (
          <NoPlanCard />
        )}
      </div>
    </main>
  );
}

function DashboardHeader() {
  return (
    <header className="flex items-center justify-between border-b border-white/10 pb-5">
      <div className="flex items-center gap-2">
        <span className="flex size-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
          <Dumbbell aria-hidden="true" className="size-5" />
        </span>
        <span className="text-lg font-semibold">
          Fit<span className="text-violet-400">AI</span>
        </span>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          aria-label="Conversar com o personal FitAI"
          nativeButton={false}
          render={<Link href="/dashboard/chat" />}
        >
          <MessageCircle aria-hidden="true" />
          <span className="hidden sm:inline">Personal IA</span>
        </Button>
        <DashboardHomeButton />
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut aria-hidden="true" />
            Sair
          </Button>
        </form>
      </div>
    </header>
  );
}

type PlanCalendarProps = {
  durationDays: number;
  currentDay: number;
  completedDays: Set<number>;
  scheduledDays: Set<number>;
};

function PlanCalendar({
  durationDays,
  currentDay,
  completedDays,
  scheduledDays,
}: PlanCalendarProps) {
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {Array.from({ length: durationDays }, (_, index) => {
        const day = index + 1;
        const isCompleted = completedDays.has(day);
        const isToday = day === currentDay;
        const isMissed =
          day < currentDay && scheduledDays.has(day) && !isCompleted;

        return (
          <div
            key={day}
            title={getDayStatus(isCompleted, isToday, isMissed)}
            aria-label={`Dia ${day}: ${getDayStatus(isCompleted, isToday, isMissed)}`}
            className={cn(
              "relative flex aspect-square min-w-0 items-center justify-center rounded-lg border text-xs font-medium transition-colors sm:rounded-xl sm:text-sm",
              isCompleted &&
                "border-emerald-400/30 bg-emerald-500/20 text-emerald-300",
              isToday &&
                !isCompleted &&
                "animate-pulse border-violet-400/60 bg-violet-500/25 text-violet-200 shadow-[0_0_18px_rgba(139,92,246,0.22)]",
              isToday &&
                isCompleted &&
                "ring-2 ring-violet-400/70 ring-offset-2 ring-offset-background",
              isMissed &&
                "border-red-400/20 bg-red-500/10 text-red-300/80",
              !isCompleted &&
                !isToday &&
                !isMissed &&
                "border-white/8 bg-white/[0.035] text-muted-foreground",
            )}
          >
            {isCompleted ? <Check aria-hidden="true" className="size-3.5" /> : day}
          </div>
        );
      })}
    </div>
  );
}

function NoPlanCard() {
  return (
    <section className="rounded-2xl border border-white/10 bg-card/70 p-7 text-center shadow-xl shadow-black/10 backdrop-blur-xl sm:p-10">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
        <Sparkles aria-hidden="true" className="size-6" />
      </span>
      <h2 className="mt-5 text-xl font-semibold">
        Você ainda não tem um plano de treino
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
        Use seu perfil para criar um ciclo personalizado de 30 dias com a ajuda
        da inteligência artificial.
      </p>
      <Button
        size="lg"
        className="mt-6 bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500"
        nativeButton={false}
        render={<Link href="/dashboard/new-plan" />}
      >
        <Sparkles aria-hidden="true" />
        Gerar meu primeiro plano
      </Button>
    </section>
  );
}

function Legend({
  colorClass,
  label,
}: {
  colorClass: string;
  label: string;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2 rounded-full", colorClass)} />
      {label}
    </span>
  );
}

function extractWorkoutWeekDays(workouts: unknown): number[] {
  if (!Array.isArray(workouts)) {
    return [];
  }

  const weekDays = workouts.flatMap((workout) => {
    if (!workout || typeof workout !== "object") {
      return [];
    }

    const dayOfWeek = (workout as Record<string, unknown>).dayOfWeek;

    return typeof dayOfWeek === "string" && dayOfWeek in weekDayIndexes
      ? [weekDayIndexes[dayOfWeek]]
      : [];
  });

  return [...new Set(weekDays)];
}

function getScheduledPlanDays(
  startDate: string,
  durationDays: number,
  workoutWeekDays: number[],
): number[] {
  if (workoutWeekDays.length === 0) {
    return Array.from({ length: durationDays }, (_, index) => index + 1);
  }

  const scheduledWeekDays = new Set(workoutWeekDays);

  return Array.from({ length: durationDays }, (_, index) => index + 1).filter(
    (day) => {
      const date = addDays(startDate, day - 1);
      return scheduledWeekDays.has(date.getUTCDay());
    },
  );
}

function getCurrentPlanDay(
  startDate: string,
  durationDays: number,
  today: string,
): number {
  const elapsedDays = differenceInCalendarDays(today, startDate) + 1;
  return Math.min(durationDays, Math.max(1, elapsedDays));
}

function differenceInCalendarDays(date: string, comparisonDate: string): number {
  return Math.floor(
    (parseDate(date).getTime() - parseDate(comparisonDate).getTime()) /
      86_400_000,
  );
}

function addDays(date: string, days: number): Date {
  const result = parseDate(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function parseDate(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function getTodayInSaoPaulo(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function getMotivationalMessage(progressPercentage: number): string {
  if (progressPercentage > 50) {
    return "Você tá voando!";
  }

  if (progressPercentage < 25) {
    return "Bora manter o ritmo!";
  }

  return "Continue assim, um treino de cada vez!";
}

function getDayStatus(
  isCompleted: boolean,
  isToday: boolean,
  isMissed: boolean,
): string {
  if (isCompleted) {
    return isToday ? "treino de hoje concluído" : "treino concluído";
  }

  if (isToday) {
    return "hoje";
  }

  if (isMissed) {
    return "treino não realizado";
  }

  return "futuro ou descanso";
}
