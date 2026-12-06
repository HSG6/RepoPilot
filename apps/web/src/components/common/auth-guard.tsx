import { Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuthStore } from "@/stores/auth";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const { t } = useTranslation();
  if (!user) {
    return (
      <Card className="mx-auto mt-16 max-w-lg p-8 text-center">
        <h1 className="text-xl font-semibold">{t("errors.unauthorized")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("auth.loginDescription")}</p>
        <Button className="mt-6" asChild>
          <a href="/login">{t("auth.loginCta")}</a>
        </Button>
      </Card>
    );
  }
  return <>{children}</>;
}

export function GuestRoute({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
