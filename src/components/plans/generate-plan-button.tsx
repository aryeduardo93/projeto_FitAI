"use client";

import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ProfileForPlan } from "@/lib/training-plan";

type GeneratePlanButtonProps = {
  profile: ProfileForPlan;
};

type GeneratePlanResponse = {
  error?: string;
  planId?: number;
};

export function GeneratePlanButton({ profile }: GeneratePlanButtonProps) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGeneratePlan(): Promise<void> {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/plans/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const result: unknown = await response.json();
      const parsedResult = parseResponse(result);

      if (!response.ok) {
        setError(parsedResult.error ?? "Não foi possível gerar seu plano.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Não foi possível conectar à IA. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="button"
        size="lg"
        className="h-14 w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-base text-white shadow-lg shadow-violet-950/40 hover:from-violet-500 hover:to-indigo-500"
        disabled={isGenerating}
        onClick={handleGeneratePlan}
      >
        <Sparkles
          aria-hidden="true"
          className={isGenerating ? "animate-pulse" : ""}
        />
        {isGenerating
          ? "A IA está montando seu treino..."
          : "Gerar meu plano com IA"}
      </Button>

      {isGenerating ? (
        <div
          className="flex items-center justify-center gap-2 text-sm text-violet-200"
          role="status"
        >
          <span className="size-2 animate-pulse rounded-full bg-violet-400" />
          <span className="size-2 animate-pulse rounded-full bg-indigo-400 [animation-delay:150ms]" />
          <span className="size-2 animate-pulse rounded-full bg-violet-300 [animation-delay:300ms]" />
          <span className="sr-only">Gerando plano de treino</span>
        </div>
      ) : null}
    </div>
  );
}

function parseResponse(value: unknown): GeneratePlanResponse {
  if (!value || typeof value !== "object") {
    return {};
  }

  const response = value as Record<string, unknown>;

  return {
    error: typeof response.error === "string" ? response.error : undefined,
    planId: typeof response.planId === "number" ? response.planId : undefined,
  };
}
