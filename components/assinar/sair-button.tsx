"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/components/i18n/i18n-provider";

export function SairButton() {
  const t = useT().auth.comum;
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={isSigningOut}
      className="mt-8 text-sm font-medium text-neutral-400 hover:text-navy disabled:opacity-60"
    >
      {isSigningOut ? t.saindo : t.sair}
    </button>
  );
}
