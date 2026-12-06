import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Github, LockKeyhole, ShieldCheck } from "lucide-react";
import { RepoPilotLogo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { githubLoginUrl } from "@/lib/api";
import { useSeo } from "@/hooks/use-seo";
import { useAuthStore } from "@/stores/auth";

export function LoginPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const error = params.get("error");
  useSeo(t("auth.loginTitle"), t("auth.loginDescription"), "/login");
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-background px-4 py-16">
      <div className="grid-fade absolute inset-0" />
      <div className="absolute left-1/2 top-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/8 blur-3xl" />
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-5xl">
        <div className="mb-8 text-center"><Link to="/" className="inline-flex"><RepoPilotLogo /></Link></div>
        <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-soft md:grid-cols-[1.05fr_.95fr]">
          <div className="p-7 sm:p-10">
            <Badge variant="success" className="mb-6">GitHub OAuth</Badge>
            <h1 className="text-3xl font-bold tracking-[-0.04em]">{t("auth.loginTitle")}</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{t("auth.loginDescription")}</p>
            {error && <div role="alert" className="mt-5 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">{error}</div>}
            <Button size="lg" className="mt-7 w-full" asChild><a href={githubLoginUrl()}><Github />{t("auth.loginCta")}<ArrowRight /></a></Button>
            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">{t("auth.loginNotice")}</p>
            <div className="mt-8 border-t border-border pt-6">
              <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 text-primary" /><div><p className="text-sm font-semibold">{t("auth.scopeTitle")}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{t("auth.scopeDescription")}</p></div></div>
            </div>
          </div>
          <div className="relative overflow-hidden bg-[#17231D] p-7 text-white sm:p-10">
            <div className="absolute -end-20 -top-20 size-64 rounded-full bg-primary/25 blur-3xl" />
            <div className="relative">
              <LockKeyhole className="size-8 text-[#9ED4BD]" />
              <h2 className="mt-6 text-2xl font-semibold tracking-tight">Your token stays server-side.</h2>
              <p className="mt-3 text-sm leading-6 text-white/65">OAuth tokens are encrypted before persistence and never included in the browser bundle. Signed HTTP-only sessions protect authenticated routes.</p>
              <ul className="mt-8 space-y-4">
                {["Least-privilege scopes by default", "Encrypted token persistence", "CSRF validation on write operations", "Disconnect and token revocation"].map((item) => <li key={item} className="flex items-center gap-3 text-sm text-white/80"><CheckCircle2 className="size-4 text-[#9ED4BD]" />{item}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </motion.div>
    </main>
  );
}

export function AuthCallbackPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);
  useSeo(t("auth.callbackTitle"), t("auth.callbackDescription"), "/auth/callback");
  useEffect(() => {
    const timer = window.setTimeout(() => navigate("/dashboard", { replace: true }), 1200);
    return () => window.clearTimeout(timer);
  }, [navigate, setUser]);
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 text-center">
      <div><RepoPilotLogo className="justify-center" /><div className="mx-auto mt-8 size-9 animate-spin rounded-full border-2 border-primary/20 border-t-primary" /><h1 className="mt-6 text-xl font-semibold">{t("auth.callbackTitle")}</h1><p className="mt-2 text-sm text-muted-foreground">{t("auth.callbackDescription")}</p></div>
    </main>
  );
}
