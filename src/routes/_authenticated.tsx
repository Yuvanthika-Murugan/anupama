import { createFileRoute, Outlet, Navigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, FileText, Banknote, IndianRupee,
  BookOpen, BarChart3, ShieldCheck, Moon, Sun,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { MobileBottomNav } from "@/components/mobile-nav";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import anupamaLogo from "@/assets/anupama-logo.jpeg";

const PAGE_MAP: Record<string, { title: string; icon: LucideIcon }> = {
  "/dashboard":    { title: "Dashboard",      icon: LayoutDashboard },
  "/customers":    { title: "Customers",       icon: Users },
  "/applications": { title: "Applications",    icon: FileText },
  "/loans":        { title: "Active Loans",    icon: Banknote },
  "/collections":  { title: "Collections",     icon: IndianRupee },
  "/daybook":      { title: "Day Book",        icon: BookOpen },
  "/reports":      { title: "Reports",         icon: BarChart3 },
  "/users":        { title: "Users & Audit",   icon: ShieldCheck },
};

export const Route = createFileRoute("/_authenticated")({ component: Layout });

function Layout() {
  const { user, loading, isAdmin } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleDark() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
  }

  const page = Object.entries(PAGE_MAP).find(([k]) => path.startsWith(k))?.[1]
    ?? { title: "Anupama Finance", icon: LayoutDashboard };
  const PageIcon = page.icon;

  const displayName: string =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split("@")[0] ||
    "User";
  const avatarInitial = displayName[0]?.toUpperCase() ?? "U";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" />;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">

          {/* ── Header ── */}
          <header className="h-[60px] flex items-center gap-3 px-4 sm:px-5 sticky top-0 z-10 relative
            bg-card/80 backdrop-blur-md
            after:absolute after:inset-x-0 after:bottom-0 after:h-px
            after:bg-gradient-to-r after:from-transparent after:via-gold/50 after:to-transparent
            before:absolute before:inset-x-0 before:bottom-0 before:h-[1px] before:bg-border/60">

            {/* Left — desktop sidebar trigger */}
            <div className="hidden sm:flex items-center gap-3">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
              <div className="w-px h-5 bg-border" />
            </div>

            {/* Left — mobile: logo + brand */}
            <div className="flex items-center gap-2.5 sm:hidden">
              <div className="relative shrink-0">
                <img
                  src={anupamaLogo}
                  alt="Anupama Finance"
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-gold/50"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-success border-2 border-card" />
              </div>
              <div className="leading-none">
                <div className="font-bold text-[13px] tracking-tight text-foreground">Anupama Finance</div>
                <div className="text-[10px] text-gold font-medium tracking-widest uppercase leading-none mt-0.5">Gold Loans</div>
              </div>
            </div>

            {/* Desktop — page title with icon */}
            <div className="hidden sm:flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center">
                <PageIcon className="h-4 w-4 text-primary" />
              </div>
              <span className="font-semibold text-[15px] tracking-tight">{page.title}</span>
            </div>

            <div className="flex-1" />

            {/* Right controls */}
            <div className="flex items-center gap-1 sm:gap-2">

              {/* Dark mode toggle — desktop only */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleDark}
                className="hidden sm:flex h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted/60"
                title={dark ? "Switch to light mode" : "Switch to dark mode"}
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>

              {/* Divider */}
              <div className="hidden sm:block w-px h-5 bg-border mx-1" />

              {/* User chip */}
              <div className="flex items-center gap-2.5 pl-0 sm:pl-1">
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-primary-foreground font-bold text-sm ring-2 ring-primary/20 shadow-sm">
                    {avatarInitial}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-success border-2 border-card" />
                </div>
                {/* Name + role — desktop only */}
                <div className="hidden sm:block leading-none">
                  <div className="text-[13px] font-semibold tracking-tight truncate max-w-[140px]">{displayName}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className={`inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-full leading-none
                      ${isAdmin
                        ? "bg-gold/15 text-gold border border-gold/30"
                        : "bg-muted text-muted-foreground border border-border"
                      }`}>
                      {isAdmin ? "Admin" : "Staff"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
            <div className="pb-20 sm:pb-0">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      <MobileBottomNav />
    </SidebarProvider>
  );
}
