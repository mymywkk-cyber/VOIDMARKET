import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { notifySignIn } from "@/lib/notify.functions";

const SEEN_KEY = "voidmarket-signin-seen";

/**
 * Tells the owner once per sign-in, whichever way the customer signed in (password, email
 * confirmation link, password reset). A page reload keeps the same sign-in time, so it stays quiet.
 */
export function SignInNotifier() {
  const notify = useServerFn(notifySignIn);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const stamp = session?.user.last_sign_in_at;
      if (!session || !stamp) return;
      const mark = `${session.user.id}:${stamp}`;
      if (window.localStorage.getItem(SEEN_KEY) === mark) return;
      window.localStorage.setItem(SEEN_KEY, mark);
      // Deferred: calling the backend inside the auth callback can deadlock the auth client.
      setTimeout(() => {
        notify().catch((e: unknown) => console.error("sign-in notice failed", e));
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [notify]);

  return null;
}
