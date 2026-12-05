import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول · Sign in — الروضتين" },
      { name: "description", content: "سجّل الدخول لحفظ سلتك ومفضلتك." },
      { property: "og:title", content: "تسجيل الدخول — الروضتين" },
      { property: "og:description", content: "سجّل الدخول لحفظ سلتك ومفضلتك وإدارة طلباتك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { t } = useLang();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/" });
  }, [user, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success(t("تم إنشاء الحساب", "Account created"));
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/" });
    } catch (err: any) {
      toast.error(err.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  async function onSignOut() {
    await supabase.auth.signOut();
    toast(t("تم تسجيل الخروج", "Signed out"));
  }

  if (user) {
    return (
      <div className="container-page py-24 text-center">
        <h1 className="font-display text-3xl">{t("أهلاً بك", "Welcome")}, {user.email}</h1>
        <button onClick={onSignOut} className="mt-6 rounded-full border border-border px-6 py-3 text-sm">
          {t("تسجيل الخروج", "Sign out")}
        </button>
      </div>
    );
  }

  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12">
      <div className="w-full max-w-md rounded-3xl border border-border/60 bg-card/50 p-6 sm:p-8">
        <div className="text-xs uppercase tracking-widest text-gold">{t("حسابي", "Account")}</div>
        <h1 className="mt-2 font-display text-3xl">
          {mode === "signin" ? t("تسجيل الدخول", "Sign in") : t("إنشاء حساب", "Create account")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("سجّل الدخول لحفظ سلتك ومفضلتك عبر جميع الأجهزة.", "Sign in to sync your cart and wishlist across devices.")}
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">{t("البريد الإلكتروني", "Email")}</label>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-gold"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">{t("كلمة المرور", "Password")}</label>
            <input
              type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-gold"
            />
          </div>
          <button
            type="submit" disabled={busy}
            className="w-full rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground disabled:opacity-50"
          >
            {busy ? "..." : mode === "signin" ? t("تسجيل الدخول", "Sign in") : t("إنشاء حساب", "Create account")}
          </button>
        </form>
        <div className="mt-4 text-center text-sm text-muted-foreground">
          {mode === "signin" ? (
            <>
              {t("ليس لديك حساب؟", "No account?")}{" "}
              <button onClick={() => setMode("signup")} className="text-gold hover:underline">
                {t("سجّل الآن", "Sign up")}
              </button>
            </>
          ) : (
            <>
              {t("لديك حساب؟", "Have an account?")}{" "}
              <button onClick={() => setMode("signin")} className="text-gold hover:underline">
                {t("تسجيل الدخول", "Sign in")}
              </button>
            </>
          )}
        </div>
        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
            {t("العودة إلى المتجر", "Back to store")}
          </Link>
        </div>
      </div>
    </div>
  );
}
