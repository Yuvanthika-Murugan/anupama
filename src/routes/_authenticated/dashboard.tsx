import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Users, FileText, Banknote, AlertCircle, IndianRupee,
  TrendingUp, Coins, Wallet,
} from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Anupama Finance" }] }),
  component: Dashboard,
});

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const [customers, loans, todayColl, todayLoans, gold] = await Promise.all([
        supabase.from("customers").select("*", { count: "exact", head: true }),
        supabase.from("loan_applications").select("status, loan_amount, outstanding, total_net_weight"),
        supabase.from("collections").select("amount").gte("collection_date", today),
        supabase.from("loan_applications").select("loan_amount").gte("loan_date", today).eq("status", "active"),
        supabase.from("gold_items").select("net_weight"),
      ]);
      const all = loans.data ?? [];
      return {
        customers: customers.count ?? 0,
        applications: all.length,
        active: all.filter((l) => l.status === "active").length,
        closed: all.filter((l) => l.status === "closed").length,
        overdue: all.filter((l) => l.status === "overdue").length,
        outstanding: all.reduce((s, l) => s + Number(l.outstanding || 0), 0),
        todayColl: (todayColl.data ?? []).reduce((s, c) => s + Number(c.amount || 0), 0),
        todayLoans: (todayLoans.data ?? []).reduce((s, l) => s + Number(l.loan_amount || 0), 0),
        goldWeight: (gold.data ?? []).reduce((s, g) => s + Number(g.net_weight || 0), 0),
      };
    },
  });

  const { data: chartData } = useQuery({
    queryKey: ["chart-data"],
    queryFn: async () => {
      const since = new Date();
      since.setMonth(since.getMonth() - 5);
      const [loans, colls] = await Promise.all([
        supabase.from("loan_applications").select("loan_date, loan_amount").gte("loan_date", since.toISOString()),
        supabase.from("collections").select("collection_date, amount").gte("collection_date", since.toISOString()),
      ]);
      const months: Record<string, { month: string; loans: number; collections: number }> = {};
      for (let i = 5; i >= 0; i--) {
        const d = new Date(); d.setMonth(d.getMonth() - i);
        const k = d.toLocaleString("en-IN", { month: "short" });
        months[k] = { month: k, loans: 0, collections: 0 };
      }
      (loans.data ?? []).forEach((l) => {
        const k = new Date(l.loan_date).toLocaleString("en-IN", { month: "short" });
        if (months[k]) months[k].loans += Number(l.loan_amount || 0);
      });
      (colls.data ?? []).forEach((c) => {
        const k = new Date(c.collection_date).toLocaleString("en-IN", { month: "short" });
        if (months[k]) months[k].collections += Number(c.amount || 0);
      });
      return Object.values(months);
    },
  });

  const cards = [
    { label: "Total Customers", value: stats?.customers ?? 0, icon: Users, tint: "text-blue-500", money: false },
    { label: "Active Loans", value: stats?.active ?? 0, icon: Banknote, tint: "text-success", money: false },
    { label: "Overdue", value: stats?.overdue ?? 0, icon: AlertCircle, tint: "text-destructive", money: false },
    { label: "Closed Loans", value: stats?.closed ?? 0, icon: FileText, tint: "text-muted-foreground", money: false },
    { label: "Today's Collection", value: stats?.todayColl ?? 0, icon: IndianRupee, tint: "text-gold", money: true },
    { label: "Today's Disbursed", value: stats?.todayLoans ?? 0, icon: TrendingUp, tint: "text-gold", money: true },
    { label: "Total Outstanding", value: stats?.outstanding ?? 0, icon: Wallet, tint: "text-primary", money: true },
    { label: "Gold Weight (g)", value: stats?.goldWeight ?? 0, icon: Coins, tint: "text-gold", money: false, suffix: " g" },
  ];

  return (
    <div className="space-y-5">
      <div className="hidden sm:block">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Overview of your gold loan operations</p>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="border shadow-card overflow-hidden">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground leading-tight">{c.label}</div>
                  <div className="text-lg sm:text-2xl font-bold mt-1.5 truncate">
                    {c.money ? formatINR(Number(c.value)) : Number(c.value).toLocaleString("en-IN")}
                    {c.suffix}
                  </div>
                </div>
                <div className={`h-9 w-9 sm:h-10 sm:w-10 rounded-lg bg-muted flex items-center justify-center shrink-0 ${c.tint}`}>
                  <c.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card className="shadow-card">
          <CardHeader className="pb-2"><CardTitle className="text-base sm:text-lg">Monthly Loan Disbursement</CardTitle></CardHeader>
          <CardContent className="h-[240px] sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%" minHeight={220}>
              <BarChart data={chartData ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" />
                <YAxis stroke="var(--muted-foreground)" />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Bar dataKey="loans" fill="var(--gold)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardHeader className="pb-2"><CardTitle className="text-base sm:text-lg">Monthly Collections</CardTitle></CardHeader>
          <CardContent className="h-[240px] sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%" minHeight={220}>
              <LineChart data={chartData ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" />
                <YAxis stroke="var(--muted-foreground)" />
                <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
                <Line type="monotone" dataKey="collections" stroke="var(--primary)" strokeWidth={3} dot={{ fill: "var(--gold)", r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
