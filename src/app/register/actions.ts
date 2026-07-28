"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const registerSchema = z
  .object({
    email: z.email(),
    password: z.string().min(6),
    passwordConfirmation: z.string().min(6),
  })
  .refine((values) => values.password === values.passwordConfirmation, {
    path: ["passwordConfirmation"],
  });

type RegisterResult =
  | { success: true; confirmationRequired: true }
  | { success: false; error: string };

export async function registerWithPassword(
  input: z.infer<typeof registerSchema>,
): Promise<RegisterResult> {
  const parsedInput = registerSchema.safeParse(input);

  if (!parsedInput.success) {
    return {
      success: false,
      error: "Confira o e-mail, a senha e a confirmação da senha.",
    };
  }

  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsedInput.data.email,
    password: parsedInput.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/onboarding`,
    },
  });

  if (error) {
    const knownErrors: Record<string, string> = {
      email_address_invalid: "Informe um endereço de e-mail válido.",
      email_exists: "Já existe uma conta com este e-mail.",
      over_email_send_rate_limit:
        "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.",
      over_request_rate_limit:
        "Muitas tentativas de cadastro. Aguarde alguns minutos e tente novamente.",
      signup_disabled: "O cadastro de novos usuários está temporariamente desabilitado.",
      user_already_exists: "Já existe uma conta com este e-mail.",
      weak_password: "Escolha uma senha mais forte.",
    };

    return {
      success: false,
      error:
        knownErrors[error.code ?? ""] ??
        `Não foi possível criar sua conta (${error.code ?? "erro desconhecido"}).`,
    };
  }

  if (!data.session) {
    return { success: true, confirmationRequired: true };
  }

  revalidatePath("/", "layout");
  redirect("/onboarding");
}
