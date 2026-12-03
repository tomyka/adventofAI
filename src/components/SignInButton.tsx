"use client";
import { supabaseBrowser } from "@/lib/supabase/client";

export function SignInButton() {
  const go = () =>
    supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback`, queryParams: { prompt: "select_account" } },
    });
  return (
    <button className="btn fill" type="button" onClick={go}>
      Prisijungti su Google
    </button>
  );
}
