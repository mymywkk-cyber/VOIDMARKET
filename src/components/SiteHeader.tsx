import { Link } from "@tanstack/react-router";
import { Check, Globe, ShoppingCart } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { STORE } from "@/lib/store";
import { useCart } from "@/lib/cart";
import { LANGS, useLang } from "@/lib/i18n";
import { useSession } from "@/lib/use-session";
import { supabase } from "@/integrations/supabase/client";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <img src="/favicon.png" alt="" width={32} height={32} className="size-8 shrink-0" />
      <span className={`font-display text-lg font-bold ${compact ? "hidden sm:inline" : ""}`}>{STORE.name}</span>
    </span>
  );
}

const navLink =
  "rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-primary-glow sm:px-2.5";

export function SiteHeader() {
  const { count } = useCart();
  const session = useSession();
  const { t, lang, setLang } = useLang();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-1 px-3 sm:px-4">
        <Link to="/" aria-label={STORE.name} className="shrink-0">
          <Logo compact />
        </Link>
        <nav className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          <Link to="/" className={`${navLink} hidden md:inline-block`} activeOptions={{ exact: true }}>
            {t("nav.home")}
          </Link>
          <Link to="/products" className={navLink}>
            {t("nav.products")}
          </Link>
          <Link to="/tiktok" className={navLink}>
            {t("nav.tiktok")}
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label={t("nav.langAria")}
              className={`${navLink} inline-flex items-center gap-1 uppercase`}
            >
              <Globe className="size-4" />
              <span className="text-xs font-semibold">{lang}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {LANGS.map((l) => (
                <DropdownMenuItem key={l.id} lang={l.id} onSelect={() => setLang(l.id)}>
                  <span className="flex-1">{l.label}</span>
                  {l.id === lang ? <Check className="size-4 text-primary-glow" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {session.loading ? null : session.signedIn ? (
            <button type="button" className={navLink} onClick={() => void supabase.auth.signOut()}>
              {t("nav.logout")}
            </button>
          ) : (
            <Link to="/auth" className={navLink}>
              {t("nav.login")}
            </Link>
          )}
          <Link
            to="/cart"
            aria-label={t("nav.cart", { n: count })}
            className="relative ms-1 grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <ShoppingCart className="size-[18px]" />
            {count > 0 ? (
              <span className="absolute -start-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                {count}
              </span>
            ) : null}
          </Link>
        </nav>
      </div>
    </header>
  );
}
