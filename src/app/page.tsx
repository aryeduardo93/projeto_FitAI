import { Activity, BrainCircuit, ChartNoAxesCombined } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

const highlights = [
  {
    icon: BrainCircuit,
    title: "Treinos inteligentes",
    description: "Planos que evoluem junto com sua rotina e seus objetivos.",
  },
  {
    icon: Activity,
    title: "Progresso claro",
    description: "Acompanhe consistência, carga e recuperação em um só lugar.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Decisões melhores",
    description: "Transforme seus dados em próximos passos simples e práticos.",
  },
] as const;

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden px-5 py-8 sm:px-8 lg:px-12">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-[radial-gradient(circle_at_top,rgba(124,58,237,0.18),transparent_60%)]" />
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between">
          <span className="text-lg font-semibold tracking-tight">
            fit<span className="text-violet-400">AI</span>
          </span>
          <Link
            href="/login"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Entrar
          </Link>
        </header>

        <section className="flex min-h-[68vh] flex-col items-center justify-center py-20 text-center">
          <span className="mb-5 rounded-full border border-violet-400/20 bg-violet-400/5 px-3 py-1 text-xs font-medium text-violet-300">
            Sua evolução, potencializada
          </span>
          <h1 className="max-w-4xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
            Treine com um plano que{" "}
            <span className="bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
              entende você
            </span>
          </h1>
          <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg">
            O fitAI combina seus objetivos, sua rotina e seu progresso para
            tornar cada treino mais simples, consistente e eficiente.
          </p>
          <Link
            href="/register"
            className={buttonVariants({
              className:
                "mt-8 bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500",
            })}
          >
            Começar agora
          </Link>
        </section>

        <section className="grid gap-4 pb-10 md:grid-cols-3">
          {highlights.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-2xl border border-white/10 bg-card/60 p-6 shadow-2xl shadow-black/10 backdrop-blur"
            >
              <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h2 className="font-medium">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {description}
              </p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
