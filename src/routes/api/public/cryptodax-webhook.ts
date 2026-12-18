import { createFileRoute } from "@tanstack/react-router";
import { verifyCryptoDaxSignature } from "@/lib/cryptodax-signature";
import { confirmInvoice } from "@/lib/orders.server";

// CryptoDAX calls this when an invoice changes. The body only tells us which invoice to look at:
// the order's status always comes from asking CryptoDAX about that invoice, so a forged call
// can do nothing but trigger that lookup. When a webhook secret is configured, the signature is
// checked as well.
export const Route = createFileRoute("/api/public/cryptodax-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        if (rawBody.length > 20_000) return new Response("Payload too large", { status: 413 });

        const secret = process.env["CRYPTODAX_WEBHOOK_SECRET"] ?? "";
        if (secret) {
          const valid = await verifyCryptoDaxSignature(secret, rawBody, request.headers.get("x-webhook-signature"));
          if (!valid) return new Response("Invalid signature", { status: 401 });
        }

        let invoiceId: unknown;
        try {
          const parsed: unknown = JSON.parse(rawBody);
          if (!parsed || typeof parsed !== "object") return new Response("Invalid payload", { status: 400 });
          invoiceId = (parsed as Record<string, unknown>)["invoice_id"];
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }
        if (typeof invoiceId !== "string" || !/^[A-Za-z0-9]{1,64}$/.test(invoiceId)) {
          return new Response("Missing invoice id", { status: 400 });
        }

        await confirmInvoice(invoiceId);
        return new Response("ok", { status: 200 });
      },
    },
  },
});
