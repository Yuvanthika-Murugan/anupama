import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, Banknote, IndianRupee, MoreHorizontal,
  FileText, BookOpen, BarChart3, ShieldCheck, LogOut, Moon, Sun,
} from "lucide-react";
import { useState, useEffect } from "react";

import anupamaLogo from "@/assets/anupama-logo.jpeg";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

const mainNav = [
  { title: "Home", url: "/dashboard", icon: LayoutDashboard },
  { title: "Customers", url: "/customers", icon: Users },
  { title: "Loans", url: "/loans", icon: Banknote },
  { title: "Collect", url: "/collections", icon: IndianRupee },
];

const moreNav = [
  { title: "Applications", url: "/applications", icon: FileText },
  { title: "Day Book", url: "/daybook", icon: BookOpen },
  { title: "Reports", url: "/reports", icon: BarChart3 },
];

const adminNav = [{ title: "Users & Audit", url: "/users", icon: ShieldCheck }];

export function MobileBottomNav() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { signOut, isAdmin, user } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleDark() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
  }

  const extraItems = [...moreNav, ...(isAdmin ? adminNav : [])];
  const isInMore = extraItems.some((n) => path.startsWith(n.url));

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-card/95 backdrop-blur-md border-t border-border"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-stretch h-[58px]">
          {mainNav.map((item) => {
            const active = path.startsWith(item.url);
            return (
              <Link
                key={item.url}
                to={item.url}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div className={`flex items-center justify-center w-9 h-6 rounded-xl transition-all ${active ? "bg-primary/10" : ""}`}>
                  <item.icon className={`h-[21px] w-[21px] transition-transform ${active ? "scale-110" : ""}`} />
                </div>
                <span className="text-[10px] font-medium leading-none">{item.title}</span>
              </Link>
            );
          })}

          <button
            onClick={() => setMoreOpen(true)}
            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
              isInMore ? "text-primary" : "text-muted-foreground"
            }`}
          >
            <div className={`flex items-center justify-center w-9 h-6 rounded-xl transition-all ${isInMore ? "bg-primary/10" : ""}`}>
              <MoreHorizontal className={`h-[21px] w-[21px] transition-transform ${isInMore ? "scale-110" : ""}`} />
            </div>
            <span className="text-[10px] font-medium leading-none">More</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 1.25rem)" }}>
          <SheetHeader className="pb-1">
            <div className="flex items-center gap-3">
              <img src={anupamaLogo} alt="Anupama Finance" className="h-10 w-10 rounded-full object-cover ring-2 ring-gold/60 shrink-0" />
              <div className="min-w-0">
                <SheetTitle className="text-left text-base leading-tight">Anupama Finance</SheetTitle>
                <p className="text-xs text-muted-foreground truncate">{user?.email} · {isAdmin ? "Admin" : "Staff"}</p>
              </div>
            </div>
          </SheetHeader>

          <div className="grid grid-cols-3 gap-3 mt-5">
            {extraItems.map((item) => {
              const active = path.startsWith(item.url);
              return (
                <Link
                  key={item.url}
                  to={item.url}
                  onClick={() => setMoreOpen(false)}
                  className={`flex flex-col items-center gap-2 py-4 px-2 rounded-2xl border transition-all ${
                    active
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-muted/40 border-transparent hover:bg-muted text-foreground"
                  }`}
                >
                  <item.icon className="h-6 w-6" />
                  <span className="text-xs font-medium text-center leading-tight">{item.title}</span>
                </Link>
              );
            })}
          </div>

          <div className="flex gap-2 mt-5 pt-4 border-t">
            <Button variant="outline" className="flex-1 gap-2" onClick={toggleDark}>
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {dark ? "Light Mode" : "Dark Mode"}
            </Button>
            <Button
              variant="outline"
              className="flex-1 gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
              onClick={async () => {
                await signOut();
                navigate({ to: "/auth" });
                setMoreOpen(false);
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
