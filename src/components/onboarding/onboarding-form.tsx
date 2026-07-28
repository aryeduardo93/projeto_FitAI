"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Dumbbell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { z } from "zod";

import {
  saveProfile,
  type SaveProfileInput,
} from "@/app/onboarding/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const onboardingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Informe seu nome.")
    .max(120, "O nome é muito longo."),
  age: z
    .string()
    .regex(/^\d+$/, "Informe uma idade válida.")
    .refine((value) => {
      const age = Number(value);
      return age >= 13 && age <= 120;
    }, "A idade deve estar entre 13 e 120 anos."),
  weightKg: z
    .string()
    .regex(/^\d+(?:[.,]\d{1,2})?$/, "Informe um peso válido.")
    .refine((value) => {
      const weight = Number(value.replace(",", "."));
      return weight > 0 && weight <= 500;
    }, "Informe um peso entre 1 e 500 kg."),
  heightCm: z
    .string()
    .regex(/^\d+$/, "Informe uma altura válida.")
    .refine((value) => {
      const height = Number(value);
      return height >= 80 && height <= 250;
    }, "A altura deve estar entre 80 e 250 cm."),
  goal: z.enum(["lose_weight", "gain_muscle", "conditioning"], {
    error: "Escolha um objetivo.",
  }),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"], {
    error: "Escolha seu nível de experiência.",
  }),
  trainingDaysPerWeek: z
    .number()
    .int()
    .min(2, "Escolha quantos dias pode treinar.")
    .max(6, "Escolha quantos dias pode treinar."),
});

type OnboardingFormValues = z.infer<typeof onboardingSchema>;

const steps = [
  {
    title: "Sobre você",
    description: "Conte um pouco sobre seu corpo e sua rotina atual.",
    fields: ["name", "age", "weightKg", "heightCm"],
  },
  {
    title: "Seu objetivo",
    description: "Escolha o resultado que você quer alcançar primeiro.",
    fields: ["goal"],
  },
  {
    title: "Nível e frequência",
    description: "Ajuste a intensidade à sua experiência e disponibilidade.",
    fields: ["experienceLevel", "trainingDaysPerWeek"],
  },
] as const satisfies ReadonlyArray<{
  title: string;
  description: string;
  fields: ReadonlyArray<FieldPath<OnboardingFormValues>>;
}>;

const goals = [
  {
    value: "lose_weight",
    emoji: "🔥",
    title: "Emagrecer",
    description: "Perder gordura e definir o corpo",
  },
  {
    value: "gain_muscle",
    emoji: "💪",
    title: "Ganhar massa",
    description: "Aumentar massa muscular e força",
  },
  {
    value: "conditioning",
    emoji: "🏃",
    title: "Condicionamento",
    description: "Melhorar resistência e saúde geral",
  },
] as const;

const experienceLevels = [
  {
    value: "beginner",
    emoji: "🌱",
    title: "Iniciante",
    description: "Comecei há pouco tempo ou estou voltando",
  },
  {
    value: "intermediate",
    emoji: "💪",
    title: "Intermediário",
    description: "Treino há alguns meses com regularidade",
  },
  {
    value: "advanced",
    emoji: "🔥",
    title: "Avançado",
    description: "Treino há anos e quero intensificar",
  },
] as const;

export function OnboardingForm() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingSchema),
    mode: "onTouched",
    defaultValues: {
      name: "",
      age: "",
      weightKg: "",
      heightCm: "",
      trainingDaysPerWeek: 3,
    },
  });

  const selectedGoal = watch("goal");
  const selectedExperience = watch("experienceLevel");
  const selectedDays = watch("trainingDaysPerWeek");
  const currentStep = steps[step];
  const progress = ((step + 1) / steps.length) * 100;

  async function goToNextStep(): Promise<void> {
    const isValid = await trigger([...currentStep.fields]);
    if (isValid) {
      setStep((current) => Math.min(current + 1, steps.length - 1));
    }
  }

  async function onSubmit(values: OnboardingFormValues): Promise<void> {
    setSaveError(null);
    const input: SaveProfileInput = {
      ...values,
      weightKg: values.weightKg.replace(",", "."),
    };
    const result = await saveProfile(input);

    if (!result.success) {
      setSaveError(result.error);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <section className="w-full max-w-2xl rounded-3xl border border-white/10 bg-card/80 p-5 shadow-2xl shadow-violet-950/20 backdrop-blur-xl sm:p-8">
      <header>
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-violet-300">
            Etapa {step + 1} de {steps.length}
          </span>
          <span className="text-muted-foreground">
            {Math.round(progress)}% completo
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-[width] duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </header>

      <div className="mt-8 flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
          <Dumbbell aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {currentStep.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {currentStep.description}
          </p>
        </div>
      </div>

      <form className="mt-8" onSubmit={handleSubmit(onSubmit)} noValidate>
        {saveError ? (
          <Alert variant="destructive" className="mb-5">
            <AlertDescription>{saveError}</AlertDescription>
          </Alert>
        ) : null}

        <div
          key={step}
          className="animate-in fade-in slide-in-from-right-2 duration-300"
        >
          {step === 0 ? (
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                id="name"
                label="Nome"
                error={errors.name?.message}
                className="sm:col-span-2"
              >
                <Input
                  id="name"
                  autoComplete="name"
                  placeholder="Como podemos chamar você?"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
              </FormField>
              <FormField
                id="age"
                label="Idade"
                error={errors.age?.message}
              >
                <Input
                  id="age"
                  type="text"
                  inputMode="numeric"
                  placeholder="Ex.: 28"
                  aria-invalid={Boolean(errors.age)}
                  {...register("age")}
                />
              </FormField>
              <FormField
                id="weightKg"
                label="Peso (kg)"
                error={errors.weightKg?.message}
              >
                <Input
                  id="weightKg"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex.: 72,5"
                  aria-invalid={Boolean(errors.weightKg)}
                  {...register("weightKg")}
                />
              </FormField>
              <FormField
                id="heightCm"
                label="Altura (cm)"
                error={errors.heightCm?.message}
              >
                <Input
                  id="heightCm"
                  type="text"
                  inputMode="numeric"
                  placeholder="Ex.: 175"
                  aria-invalid={Boolean(errors.heightCm)}
                  {...register("heightCm")}
                />
              </FormField>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-3">
              {goals.map((goal) => (
                <SelectionCard
                  key={goal.value}
                  emoji={goal.emoji}
                  title={goal.title}
                  description={goal.description}
                  selected={selectedGoal === goal.value}
                  onClick={() =>
                    setValue("goal", goal.value, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                />
              ))}
              {errors.goal ? (
                <p className="text-xs text-destructive">
                  {errors.goal.message}
                </p>
              ) : null}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-7">
              <div className="grid gap-3">
                {experienceLevels.map((level) => (
                  <SelectionCard
                    key={level.value}
                    emoji={level.emoji}
                    title={level.title}
                    description={level.description}
                    selected={selectedExperience === level.value}
                    onClick={() =>
                      setValue("experienceLevel", level.value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  />
                ))}
                {errors.experienceLevel ? (
                  <p className="text-xs text-destructive">
                    {errors.experienceLevel.message}
                  </p>
                ) : null}
              </div>

              <div>
                <Label>Quantos dias por semana você pode treinar?</Label>
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {[2, 3, 4, 5, 6].map((days) => (
                    <button
                      key={days}
                      type="button"
                      aria-label={`${days} dias por semana`}
                      aria-pressed={selectedDays === days}
                      onClick={() =>
                        setValue("trainingDaysPerWeek", days, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        "h-11 rounded-xl border text-sm font-medium transition-all duration-200",
                        selectedDays === days
                          ? "border-violet-400 bg-violet-500/15 text-violet-200 shadow-lg shadow-violet-950/20"
                          : "border-white/10 bg-white/[0.02] text-muted-foreground hover:-translate-y-0.5 hover:border-violet-400/40 hover:text-foreground",
                      )}
                    >
                      {days}
                    </button>
                  ))}
                </div>
                {errors.trainingDaysPerWeek ? (
                  <p className="mt-2 text-xs text-destructive">
                    {errors.trainingDaysPerWeek.message}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <footer className="mt-9 flex items-center justify-between gap-3 border-t border-white/10 pt-5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStep((current) => Math.max(current - 1, 0))}
            disabled={step === 0 || isSubmitting}
          >
            <ArrowLeft aria-hidden="true" />
            Voltar
          </Button>

          {step < steps.length - 1 ? (
            <Button
              type="button"
              onClick={goToNextStep}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500"
            >
              Próximo
              <ArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500"
            >
              {isSubmitting ? "Salvando..." : "Começar"}
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </footer>
      </form>
    </section>
  );
}

type FormFieldProps = {
  children: React.ReactNode;
  className?: string;
  error?: string;
  id: string;
  label: string;
};

function FormField({
  children,
  className,
  error,
  id,
  label,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

type SelectionCardProps = {
  description: string;
  emoji: string;
  onClick: () => void;
  selected: boolean;
  title: string;
};

function SelectionCard({
  description,
  emoji,
  onClick,
  selected,
  title,
}: SelectionCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-200",
        selected
          ? "border-violet-400 bg-violet-500/10 shadow-lg shadow-violet-950/20"
          : "border-white/10 bg-white/[0.02] hover:-translate-y-0.5 hover:border-violet-400/40 hover:bg-violet-500/[0.05]",
      )}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-2xl transition-transform duration-200 group-hover:scale-105">
        {emoji}
      </span>
      <span>
        <span className="block font-medium">{title}</span>
        <span className="mt-1 block text-sm text-muted-foreground">
          {description}
        </span>
      </span>
    </button>
  );
}
