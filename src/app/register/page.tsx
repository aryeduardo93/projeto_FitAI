import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      title="Crie sua conta"
      description="Comece agora a construir uma rotina de treinos feita para você."
    >
      <RegisterForm />
    </AuthShell>
  );
}
