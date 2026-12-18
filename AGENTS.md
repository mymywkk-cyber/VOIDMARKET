<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Project rules
- Products live in the Cloud `products` table, read through `productsQueryOptions()` (`src/lib/products-query.ts`) and written only by admin server functions in `src/lib/products.functions.ts`; categories stay in `src/lib/products.ts` and store settings in `src/lib/store.ts`. Why: the owner edits the catalog from /admin.
- Admin access comes from `user_roles` via `has_role`; allowed admin emails are rows in `admin_emails`, granted on confirmed signup. Why: only the owner manages the catalog.
- Product pictures are CDN assets picked by category and `art_variant` in `src/lib/product-images.ts`; `ProductArt` draws the product's label and value over the picture. Why: products have no per-row image, and the owner already picks a style in /admin.
- Visitor texts: English and Arabic in `src/lib/i18n.tsx`, other languages in `src/lib/i18n-extra.ts`, falling back to English; adding a language means `LANGS`, a dictionary there and the pre-paint script in `__root.tsx`. Why: English is the default and missing keys must never show blank.
- The 3D look is CSS only (`Tilt3D`, and the `*-3d` classes in `src/styles.css`), with motion off under prefers-reduced-motion. Why: it must stay light on phones; no WebGL.
- Checkout: `startCheckout` prices the cart from the `products` table, stores an `orders` row and creates a CryptoDAX invoice; an order becomes paid only in `confirmOrder` (`src/lib/orders.server.ts`), which looks the invoice up at CryptoDAX and applies `invoiceVerdict` (`src/lib/invoice-check.ts`). The order page and the webhook both call it. Why: the browser and the webhook body are never trusted for amounts or status.
- Money is US dollars with cents: `products.price_usd` and `orders.amount_usd`; the old `price`/`total`/`contact` columns are deprecated and unused. Why: the owner sells in USD only.
- CryptoDAX needs only the `CRYPTODAX_API_KEY` secret (a plain secret, not a gateway connector); `CRYPTODAX_WEBHOOK_SECRET` is optional and, when set, the webhook signature is checked too. Preview hosts mark orders as sandbox. Why: the owner's merchant dashboard shows no webhook secret.
- CryptoDAX refuses invoices under 10 USD and requires callback/return URLs on the merchant website domain saved in its dashboard; `MIN_ORDER_USD` in `src/lib/store.ts` guards the first. Why: both were returned by the live API.
- Delivery: cards and TikTok accounts are one-time lines in `product_codes`; a product with a row in `product_files` (private `product-files` bucket, admin-only RLS) is a download every buyer gets and needs no stock. `unitsMissing` (`src/lib/delivery-schema.ts`) decides what is still owed, and only `getPublicOrder` signs download links, for paid orders. Why: files must never be reachable without a confirmed payment.
- Owner notices go through `sendOwnerTelegram` (`src/lib/telegram.server.ts`): the Telegram connector gateway plus the `TELEGRAM_CHAT_ID` secret, never throwing. `SignInNotifier` in `__root.tsx` fires `notifySignIn` once per `last_sign_in_at`. Why: a failed notice must not block the customer, and every sign-in path must be covered in one place.
