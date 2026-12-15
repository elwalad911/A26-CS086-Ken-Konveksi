import { useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@dashboard/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@dashboard/components/ui/card";
import { getAuthSession, logoutDashboard } from "@dashboard/lib/auth";
import LoginPage from "@dashboard/pages/LoginPage";

function normalizePath(pathname) {
  const cleaned = pathname.replace(/\/+$/, "");
  return cleaned || "/dashboard";
}

export default function DashboardApp({ initialPath }) {
  const [path, setPath] = useState(() =>
    normalizePath(initialPath || window.location.pathname),
  );
  const [session, setSession] = useState(() => getAuthSession());

  useEffect(() => {
    const onPopState = () => {
      setPath(normalizePath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (nextPath, { replace = false } = {}) => {
    const target = normalizePath(nextPath);
    if (window.location.pathname !== target) {
      window.history[replace ? "replaceState" : "pushState"](null, "", target);
    }
    setPath(target);
  };

  useEffect(() => {
    if (!session && path !== "/dashboard/login") {
      navigate("/dashboard/login", { replace: true });
    } else if (session && path === "/dashboard/login") {
      navigate("/dashboard", { replace: true });
    }
  }, [session, path]);

  const handleLoginSuccess = (nextSession) => {
    setSession(nextSession);
    navigate("/dashboard", { replace: true });
  };

  const handleLogout = async () => {
    await logoutDashboard();
    setSession(null);
    navigate("/dashboard/login", { replace: true });
  };

  if (!session) {
    return <LoginPage onSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink bg-surface">
        <div className="mx-auto flex h-[72px] max-w-page items-center justify-between px-6 lg:px-12">
          <div className="flex items-center gap-4">
            <img
              src="/logo.svg"
              alt="KEN"
              width={40}
              height={40}
              className="h-10 w-10"
            />
            <div className="border-l border-rule pl-4">
              <p className="mono-label">Dashboard Admin</p>
              <p className="text-[12px] font-medium">
                {session.user?.email || "Admin Ken Konveksi"}
              </p>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut size={13} /> LogOut
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-page px-6 py-12 lg:px-12">
        <Card>
          <CardHeader>
            <CardTitle>Ini Login Test</CardTitle>
          </CardHeader>
        </Card>
      </main>
    </div>
  );
}
