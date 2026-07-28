import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import { Chat } from "./chat";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();

  if (!claimsData?.claims.sub) {
    redirect("/login?next=/dashboard/chat");
  }

  return <Chat />;
}
