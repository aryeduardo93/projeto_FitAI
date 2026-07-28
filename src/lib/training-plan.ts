import { z } from "zod";

export const profileForPlanSchema = z.object({
  name: z.string().trim().min(2).max(120),
  age: z.coerce.number().int().min(13).max(120),
  weightKg: z.coerce.number().positive().max(500),
  heightCm: z.coerce.number().int().min(80).max(250),
  goal: z.enum(["lose_weight", "gain_muscle", "conditioning"]),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
  trainingDaysPerWeek: z.coerce.number().int().min(2).max(6),
});

export type ProfileForPlan = z.infer<typeof profileForPlanSchema>;

export const exerciseSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.enum(["warmup", "exercise"]),
  sets: z.string().trim().min(1).max(40),
  repetitions: z.string().trim().min(1).max(60),
  rest: z.string().trim().min(1).max(60),
  executionTip: z.string().trim().min(8).max(300),
});

export const workoutSchema = z
  .object({
    dayOfWeek: z.enum([
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
      "sunday",
    ]),
    title: z.string().trim().min(2).max(120),
    dailyTip: z.string().trim().min(8).max(300),
    exercises: z.array(exerciseSchema).min(5).max(7),
  })
  .refine(
    (workout) => workout.exercises[0]?.category === "warmup",
    "O primeiro exercício precisa ser o aquecimento.",
  );

export const trainingPlanSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(600),
  durationDays: z.literal(30),
  workouts: z.array(workoutSchema).min(2).max(6),
});

export type TrainingPlan = z.infer<typeof trainingPlanSchema>;
export type Workout = z.infer<typeof workoutSchema>;
export type Exercise = z.infer<typeof exerciseSchema>;

export const workoutsSchema = z.array(workoutSchema).min(1).max(7);

export const trainingPlanJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "description", "durationDays", "workouts"],
  properties: {
    title: { type: "string", minLength: 2, maxLength: 160 },
    description: { type: "string", minLength: 10, maxLength: 600 },
    durationDays: { type: "integer", const: 30 },
    workouts: {
      type: "array",
      minItems: 2,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["dayOfWeek", "title", "dailyTip", "exercises"],
        properties: {
          dayOfWeek: {
            type: "string",
            enum: [
              "monday",
              "tuesday",
              "wednesday",
              "thursday",
              "friday",
              "saturday",
              "sunday",
            ],
          },
          title: { type: "string", minLength: 2, maxLength: 120 },
          dailyTip: { type: "string", minLength: 8, maxLength: 300 },
          exercises: {
            type: "array",
            minItems: 5,
            maxItems: 7,
            items: {
              type: "object",
              additionalProperties: false,
              required: [
                "name",
                "category",
                "sets",
                "repetitions",
                "rest",
                "executionTip",
              ],
              properties: {
                name: { type: "string", minLength: 2, maxLength: 120 },
                category: {
                  type: "string",
                  enum: ["warmup", "exercise"],
                },
                sets: { type: "string", minLength: 1, maxLength: 40 },
                repetitions: {
                  type: "string",
                  minLength: 1,
                  maxLength: 60,
                },
                rest: { type: "string", minLength: 1, maxLength: 60 },
                executionTip: {
                  type: "string",
                  minLength: 8,
                  maxLength: 300,
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

export const goalLabels: Record<ProfileForPlan["goal"], string> = {
  lose_weight: "Emagrecer",
  gain_muscle: "Ganhar massa",
  conditioning: "Condicionamento",
};

export const experienceLabels: Record<
  ProfileForPlan["experienceLevel"],
  string
> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};
