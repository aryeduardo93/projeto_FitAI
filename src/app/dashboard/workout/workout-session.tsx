"use client";

import { Check, ChevronLeft, CircleAlert, Clock3, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import type { Workout } from "@/lib/training-plan";
import { cn } from "@/lib/utils";

import { completeWorkout } from "./actions";

type WorkoutSessionProps = {
  planId: number;
  planDay: number;
  workout: Workout;
};

const confettiPieces = Array.from({ length: 24 }, (_, index) => ({
  id: index,
  left: `${(index * 37) % 100}%`,
  delay: `${(index % 8) * 70}ms`,
  color: ["bg-violet-400", "bg-indigo-400", "bg-emerald-400", "bg-amber-300"][
    index % 4
  ],
}));

export function WorkoutSession({
  planId,
  planDay,
  workout,
}: WorkoutSessionProps) {
  const router = useRouter();
  const [completedExercises, setCompletedExercises] = useState<Set<number>>(
    new Set(),
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [isPending, startTransition] = useTransition();
  const completedCount = completedExercises.size;
  const allCompleted = completedCount === workout.exercises.length;

  useEffect(() => {
    if (!celebrating) {
      return;
    }

    const redirectTimer = window.setTimeout(() => {
      router.push("/dashboard");
      router.refresh();
    }, 2000);

    return () => window.clearTimeout(redirectTimer);
  }, [celebrating, router]);

  function toggleExercise(index: number) {
    setCompletedExercises((current) => {
      const next = new Set(current);

      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }

      return next;
    });
  }

  function handleComplete() {
    if (!allCompleted || isPending) {
      return;
    }

    setErrorMessage(null);
    startTransition(async () => {
      const result = await completeWorkout(planId);

      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      setCelebrating(true);
    });
  }

  return (
    <>
      <main className="min-h-screen bg-background pb-32">
        <div className="mx-auto max-w-2xl px-4 pb-8 pt-5 sm:px-6">
          <header className="flex items-center justify-between">
            <Button
              variant="ghost"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <ChevronLeft aria-hidden="true" />
              Voltar
            </Button>
            <span className="rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200">
              Dia {planDay}
            </span>
          </header>

          <section className="pb-7 pt-8">
            <p className="text-sm font-medium text-violet-300">
              Treino de hoje
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              {workout.title}
            </h1>
            <p className="mt-3 rounded-xl border border-white/8 bg-white/3 p-4 text-sm leading-6 text-muted-foreground">
              <span aria-hidden="true">✨</span> {workout.dailyTip}
            </p>
          </section>

          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-medium">Exercícios</h2>
            <span
              className="text-sm font-medium text-violet-300"
              aria-live="polite"
            >
              {completedCount} de {workout.exercises.length} exercícios
            </span>
          </div>

          <div className="space-y-3">
            {workout.exercises.map((exercise, index) => {
              const isCompleted = completedExercises.has(index);
              const inputId = `exercise-${index}`;

              return (
                <label
                  key={`${exercise.name}-${index}`}
                  htmlFor={inputId}
                  className={cn(
                    "flex cursor-pointer gap-4 rounded-2xl border border-white/10 bg-card/70 p-4 transition-all duration-200 hover:border-violet-400/30 hover:bg-card sm:p-5",
                    isCompleted && "border-emerald-500/20 opacity-55",
                  )}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={isCompleted}
                    onChange={() => toggleExercise(index)}
                    className="mt-0.5 size-6 shrink-0 cursor-pointer accent-violet-500"
                  />

                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block text-base font-semibold transition-all",
                        isCompleted && "line-through",
                      )}
                    >
                      {exercise.name}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                      <span>
                        {exercise.sets} séries · {exercise.repetitions}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 aria-hidden="true" className="size-3.5" />
                        {exercise.rest}
                      </span>
                    </span>
                    <span className="mt-3 block text-sm leading-6 text-foreground/75">
                      {exercise.executionTip}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>

          {errorMessage ? (
            <p
              className="mt-4 flex items-center gap-2 text-sm text-red-300"
              role="alert"
            >
              <CircleAlert aria-hidden="true" className="size-4" />
              {errorMessage}
            </p>
          ) : null}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-background/90 p-4 backdrop-blur-xl">
          <div className="mx-auto max-w-2xl">
            <Button
              type="button"
              size="lg"
              className="h-14 w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-base text-white shadow-xl shadow-violet-950/40 hover:from-violet-500 hover:to-indigo-500"
              disabled={!allCompleted || isPending}
              onClick={handleComplete}
            >
              <Check aria-hidden="true" />
              {isPending ? "Registrando treino..." : "Concluir treino"}
            </Button>
          </div>
        </div>
      </main>

      {celebrating ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-background/90 px-6 backdrop-blur-md"
          role="status"
          aria-live="assertive"
        >
          {confettiPieces.map((piece) => (
            <span
              key={piece.id}
              className={cn(
                "absolute top-[-8%] h-3 w-2 animate-[confetti-fall_1.7s_ease-in_forwards]",
                piece.color,
              )}
              style={{
                left: piece.left,
                animationDelay: piece.delay,
                rotate: `${piece.id * 29}deg`,
              }}
            />
          ))}
          <div className="relative text-center">
            <span className="mx-auto flex size-24 animate-bounce items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 shadow-2xl shadow-violet-500/30">
              <Trophy aria-hidden="true" className="size-12 text-white" />
            </span>
            <h2 className="mt-6 text-3xl font-semibold">Treino concluído!</h2>
            <p className="mt-2 text-muted-foreground">
              Mandou muito bem. Continue nesse ritmo! 💪
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
