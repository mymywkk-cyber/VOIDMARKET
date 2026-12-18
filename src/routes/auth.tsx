import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { STORE } from "@/lib/store";
import { useLang, type TKey } from "@/lib/i18n";

const title = `Log in | ${STORE.name}`;

/** Only same-site paths: blocks open redirects like //evil.com. */
function safePath(value: unknown): string | undefined {
  return typeof value === "string" && /^\/(?!\/)/.test(value) ? value : undefined;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safePath(search["redirect"]);
    return redirect ? { redirect } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: "Log in or create an account to complete your purchase." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: "Log in or create an account to complete your purchase." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const HEADINGS: Record<Mode, TKey> = {
  signin: "auth.title",
  signup: "auth.signup",
  forgot: "auth.forgot",
};

function AuthPage() {
  const navigate = useNavigate();
  const { t } = useLang();
  const { redirect } = Route.useSearch();

  // Admins land on /admin after signing in; everyone else goes back where they came from.
  async function goAfterLogin() {
    let dest = redirect ?? "/";
    if (!redirect) {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { data: isAdmin } = await supabase.rpc("has_role", {
          _user_id: userData.user.id,
          _role: "admin",
        });
        if (isAdmin) dest = "/admin";
      }
    }
    void navigate({ to: dest as "/", replace: true });
  }
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void goAfterLogin();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function switchMode(next: Mode) {
    setMode(next);
    setError("");
    setNotice("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
          setError(
            err.message.toLowerCase().includes("confirm")
              ? t("auth.errConfirm")
              : t("auth.errBad"),
          );
          return;
        }
        await goAfterLogin();
      } else if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}${redirect ?? "/"}` },
        });
        if (err) {
          setError(t("auth.errSignup"));
          return;
        }
        if (data.session) await goAfterLogin();
        else setNotice(t("auth.noticeSignup"));
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) {
          setError(t("auth.errReset"));
          return;
        }
        setNotice(t("auth.noticeReset"));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-bold">{t(HEADINGS[mode])}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("auth.intro")}</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-2">
          <Label htmlFor="email">{t("auth.email")}</Label>
          <Input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {mode !== "forgot" ? (
          <div className="space-y-2">
            <Label htmlFor="password">{t("auth.password")}</Label>
            <Input
              id="password"
              type="password"
              dir="ltr"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="text-sm text-whatsapp">
            {notice}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "signin" ? t("auth.btnSignin") : mode === "signup" ? t("auth.btnSignup") : t("auth.btnForgot")}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {mode !== "signin" ? (
          <button type="button" className="text-primary hover:underline" onClick={() => switchMode("signin")}>
            {t("auth.haveAccount")}
          </button>
        ) : null}
        {mode !== "signup" ? (
          <button type="button" className="text-primary hover:underline" onClick={() => switchMode("signup")}>
            {t("auth.newAccount")}
          </button>
        ) : null}
        {mode !== "forgot" ? (
          <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => switchMode("forgot")}>
            {t("auth.forgotLink")}
          </button>
        ) : null}
      </div>
    </div>
  );
}
