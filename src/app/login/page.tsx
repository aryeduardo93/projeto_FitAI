import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;

  return (
    <AuthShell
      title="Bem-vindo de volta"
      description="Entre para continuar sua evolução com o FitAI."
    >
      <LoginForm confirmationError={error === "confirmation"} />
    </AuthShell>
  );
}
