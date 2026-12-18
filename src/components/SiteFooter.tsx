import { Link } from "@tanstack/react-router";
import { CATEGORIES } from "@/lib/products";
import { useLang } from "@/lib/i18n";
import { STORE } from "@/lib/store";
import { Logo } from "./SiteHeader";

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Logo />
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">{t("store.description")}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          {CATEGORIES.map((c) => (
            <Link
              key={c.id}
              to={c.id === "tiktok" ? "/tiktok" : "/products"}
              search={c.id === "tiktok" ? {} : { cat: c.id }}
              className="hover:text-foreground"
            >
              {t(`cat.${c.id}.name`)}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
