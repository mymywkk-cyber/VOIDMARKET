import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sendOwnerTelegram } from "./telegram.server";

/** Tells the owner on Telegram that the signed-in caller has just logged in. */
export const notifySignIn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : context.userId;
    const when = new Date().toLocaleString("en-GB", { timeZone: "Asia/Baghdad" });
    const sent = await sendOwnerTelegram(`🔔 زبون سجّل دخول للمتجر\nالإيميل: ${email}\nالوقت: ${when}`);
    return { sent };
  });
