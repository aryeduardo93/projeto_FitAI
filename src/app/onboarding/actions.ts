"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
  age: z.coerce.number().int().min(13).max(120),
  weightKg: z.coerce.number().positive().max(500),
  heightCm: z.coerce.number().int().min(80).max(250),
  goal: z.enum(["lose_weight", "gain_muscle", "conditioning"]),
  experienceLevel: z.enum(["beginner", "intermediate", "advanced"]),
  trainingDaysPerWeek: z.number().int().min(2).max(6),
});

export type SaveProfileInput = z.input<typeof profileSchema>;

export type SaveProfileResult =
  | { success: true }
  | { success: false; error: string };

export async function saveProfile(
  input: SaveProfileInput,
): Promise<SaveProfileResult> {
  const parsed = profileSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: "Revise os dados informados antes de continuar.",
    };
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  if (!userId) {
    return {
      success: false,
      error: "Sua sessão expirou. Entre novamente para continuar.",
    };
  }

  const { data: existingProfile, error: lookupError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  if (lookupError) {
    return {
      success: false,
      error: "Não foi possível verificar seu perfil. Tente novamente.",
    };
  }

  if (existingProfile) {
    return { success: true };
  }

  const {
    name,
    age,
    weightKg,
    heightCm,
    goal,
    experienceLevel,
    trainingDaysPerWeek,
  } = parsed.data;

  const { error } = await supabase.from("profiles").insert({
    id: userId,
    name,
    age,
    weight_kg: weightKg,
    height_cm: heightCm,
    goal,
    experience_level: experienceLevel,
    training_days_per_week: trainingDaysPerWeek,
  });

  if (error) {
    return {
      success: false,
      error: "Não foi possível salvar seu perfil. Tente novamente.",
    };
  }

  return { success: true };
}
