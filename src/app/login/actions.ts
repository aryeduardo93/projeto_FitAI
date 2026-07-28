"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

type LoginResult =
  | { success: true }
  | { success: false; error: string };

export async function loginWithPassword(
  input: z.infer<typeof loginSchema>,
): Promise<LoginResult> {
  const parsedInput = loginSchema.safeParse(input);

  if (!parsedInput.success) {
    return {
      success: false,
      error: "Preencha um e-mail e uma senha válidos.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsedInput.data);

  if (error) {
    const invalidCredentialsCodes = new Set([
      "email_not_confirmed",
      "invalid_credentials",
      "user_not_found",
    ]);

    return {
      success: false,
      error: invalidCredentialsCodes.has(error.code ?? "")
        ? "E-mail ou senha inválidos. Tente novamente."
        : "Não foi possível conectar ao serviço de autenticação. Tente novamente em instantes.",
    };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
