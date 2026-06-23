import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Reports — Anupama Finance" }] }),
  component: ReportsPage,
});

const formatINR = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function ReportsPage() {
  const { data: stats } = useQuery({
    queryKey: ["report-summary"],
    queryFn: async () => {
      const [loans, colls, dayb] = await Promise.all([
        supabase.from("loan_applications").select("status, loan_amount, outstanding"),
        supabase.from("collections").select("amount, type"),
        supabase.from("daybook_entries").select("amount, type"),
      ]);
      const l = loans.data ?? [];
      return {
        totalDisbursed: l.reduce((s, x) => s + Number(x.loan_amount || 0), 0),
        outstanding: l.reduce((s, x) => s + Number(x.outstanding || 0), 0),
        interestCollected: (colls.data ?? []).filter((c) => c.type === "interest").reduce((s, c) => s + Number(c.amount || 0), 0),
        income: (dayb.data ?? []).filter((d) => d.type === "income").reduce((s, d) => s + Number(d.amount || 0), 0),
        expense: (dayb.data ?? []).filter((d) => d.type === "expense").reduce((s, d) => s + Number(d.amount || 0), 0),
      };
    },
  });

  async function exportLoans() {
    const { data } = await supabase.from("loan_applications").select("*, customers(full_name, mobile)");
    downloadCsv("loans.csv", (data ?? []).map((l) => ({
      application_no: l.application_no, loan_no: l.loan_no, customer: l.customers?.full_name,
      mobile: l.customers?.mobile, amount: l.loan_amount, outstanding: l.outstanding,
      interest: l.interest_rate, status: l.status, loan_date: l.loan_date, maturity: l.maturity_date,
    })));
  }
  async function exportCustomers() {
    const { data } = await supabase.from("customers").select("*");
    downloadCsv("customers.csv", data ?? []);
  }
  async function exportCollections() {
    const { data } = await supabase.from("collections").select("*, loan_applications(loan_no, customers(full_name))");
    downloadCsv("collections.csv", (data ?? []).map((c) => ({
      receipt_no: c.receipt_no, date: c.collection_date, loan_no: c.loan_applications?.loan_no,
      customer: c.loan_applications?.customers?.full_name, type: c.type, amount: c.amount,
    })));
  }
  async function exportDaybook() {
    const { data } = await supabase.from("daybook_entries").select("*");
    downloadCsv("daybook.csv", data ?? []);
  }

  const reports = [
    { name: "Loan Report", desc: "All loan applications and active loans", export: exportLoans },
    { name: "Customer Report", desc: "Complete customer master list", export: exportCustomers },
    { name: "Collection Report", desc: "Payment receipts with breakdown", export: exportCollections },
    { name: "Day Book Report", desc: "Daily income and expense entries", export: exportDaybook },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Reports</h1>
        <p className="text-muted-foreground mt-1">Summary and exportable reports</p>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Total Disbursed", v: stats?.totalDisbursed ?? 0 },
          { label: "Outstanding", v: stats?.outstanding ?? 0 },
          { label: "Interest Collected", v: stats?.interestCollected ?? 0 },
          { label: "Total Income", v: stats?.income ?? 0 },
          { label: "Total Expense", v: stats?.expense ?? 0 },
        ].map((s) => (
          <Card key={s.label} className="shadow-card">
            <CardContent className="p-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
              <div className="text-xl font-bold mt-1">{formatINR(Number(s.v))}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {reports.map((r) => (
          <Card key={r.name} className="shadow-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-gold/15 flex items-center justify-center">
                  <FileText className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <CardTitle className="text-base">{r.name}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">{r.desc}</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={r.export}>
                <Download className="h-4 w-4 mr-1" /> CSV
              </Button>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
