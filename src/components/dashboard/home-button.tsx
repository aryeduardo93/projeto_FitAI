"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

export function DashboardHomeButton() {
  const router = useRouter();

  function handleGoHome(): void {
    router.push("/");
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={handleGoHome}>
      <ArrowLeft aria-hidden="true" />
      Início
    </Button>
  );
}
