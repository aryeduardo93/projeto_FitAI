import { ArrowLeft, Dumbbell } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AuthShellProps = {
  children: ReactNode;
  description: string;
  title: string;
};

export function AuthShell({
  children,
  description,
  title,
}: AuthShellProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-10">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,rgba(124,58,237,0.16),transparent_42%)]" />
      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "absolute left-4 top-4 text-muted-foreground hover:text-foreground sm:left-6 sm:top-6",
        )}
      >
        <ArrowLeft aria-hidden="true" />
        Voltar ao início
      </Link>
      <div className="w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-300">
            <Dumbbell aria-hidden="true" className="size-5" />
          </span>
          <span className="text-2xl font-semibold tracking-tight">
            Fit<span className="text-violet-400">AI</span>
          </span>
        </div>

        <div className="rounded-2xl border border-white/10 bg-card/80 p-6 shadow-2xl shadow-violet-950/20 backdrop-blur-xl sm:p-8">
          <div className="mb-7 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
