import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, Users, FileText, Banknote, IndianRupee,
  BookOpen, BarChart3, ShieldCheck, LogOut, Moon, Sun,
} from "lucide-react";
import { useEffect, useState } from "react";

import anupamaLogo from "@/assets/anupama-logo.jpeg";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Customers", url: "/customers", icon: Users },
  { title: "Applications", url: "/applications", icon: FileText },
  { title: "Active Loans", url: "/loans", icon: Banknote },
  { title: "Collections", url: "/collections", icon: IndianRupee },
  { title: "Day Book", url: "/daybook", icon: BookOpen },
  { title: "Reports", url: "/reports", icon: BarChart3 },
];

const adminItems = [
  { title: "Users & Audit", url: "/users", icon: ShieldCheck },
];

export function AppSidebar() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { signOut, isAdmin, user } = useAuth();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setDark(isDark);
  }, []);

  function toggleDark() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    setDark(next);
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-3 p-2">
          <img
            src={anupamaLogo}
            alt="Anupama Finance"
            className="h-10 w-10 rounded-full object-cover shadow-gold ring-2 ring-gold/60 shrink-0"
          />
          <div className="group-data-[collapsible=icon]:hidden">
            <div className="font-bold text-sidebar-foreground leading-tight">Anupama</div>
            <div className="text-[10px] uppercase tracking-widest text-gold">Finance</div>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={path.startsWith(item.url)}>
                    <Link to={item.url}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isAdmin && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={path.startsWith(item.url)}>
                      <Link to={item.url}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="p-2 space-y-2">
          <div className="flex items-center gap-2 text-xs group-data-[collapsible=icon]:hidden">
            <div className="h-8 w-8 rounded-full bg-sidebar-accent flex items-center justify-center text-gold font-semibold text-xs">
              {user?.email?.[0]?.toUpperCase() ?? "U"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sidebar-foreground font-medium">{user?.email}</div>
              <div className="text-sidebar-foreground/60">{isAdmin ? "Admin" : "Staff"}</div>
            </div>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={toggleDark} className="text-sidebar-foreground hover:bg-sidebar-accent flex-1">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={async () => { await signOut(); navigate({ to: "/auth" }); }} className="text-sidebar-foreground hover:bg-sidebar-accent flex-1">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
