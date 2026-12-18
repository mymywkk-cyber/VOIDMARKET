import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Browser session state. `loading` is true until the stored session has been read. */
export function useSession() {
  const [state, setState] = useState<{ loading: boolean; signedIn: boolean }>({
    loading: true,
    signedIn: false,
  });

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setState({ loading: false, signedIn: !!data.session });
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setState({ loading: false, signedIn: !!session });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  return state;
}
