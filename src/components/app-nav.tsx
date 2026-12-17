import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { CakeSlice, LogIn, LogOut } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { profileQuery } from "@/lib/queries";
import { Button } from "@/components/ui/button";

const TABS = [
  { to: "/create", label: "Я Заказчик" },
  { to: "/profile", label: "Я Кондитер" },
  { to: "/", label: "Лента заказов" },
] as const;

export function AppNav() {
  const { userId } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({ ...profileQuery(userId ?? ""), enabled: userId !== null });

  const signOut = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    void navigate({ to: "/" });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Link to="/" className="flex items-center gap-2 text-primary">
          <CakeSlice className="h-6 w-6" />
          <span className="font-display text-lg font-bold tracking-tight">CakeCraft</span>
        </Link>

        <nav className="ml-4 flex flex-1 items-center gap-1 overflow-x-auto">
          {TABS.map((tab) => {
            const active = location.pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        {userId ? (
          <div className="flex items-center gap-2">
            <span className="hidden max-w-32 truncate text-sm font-medium sm:block">
              {profile?.displayName || "Профиль"}
            </span>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              <LogOut className="h-4 w-4" />
              Выйти
            </Button>
          </div>
        ) : (
          <Button asChild size="sm">
            <Link to="/auth">
              <LogIn className="h-4 w-4" />
              Войти
            </Link>
          </Button>
        )}
      </div>
    </header>
  );
}
