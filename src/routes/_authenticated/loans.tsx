import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/loans")({
  head: () => ({ meta: [{ title: "Active Loans — Anupama Finance" }] }),
  component: LoansPage,
});

const formatINR = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

const statusColor: Record<string, string> = {
  active: "bg-success/20 text-success border-success/40",
  closed: "bg-muted text-muted-foreground",
  overdue: "bg-destructive/20 text-destructive border-destructive/40",
  due: "bg-warning/20 text-warning-foreground border-warning/40",
};

function LoansPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("active");

  const { data: loans, isLoading } = useQuery({
    queryKey: ["loans", search, status],
    queryFn: async () => {
      let q = supabase
        .from("loan_applications")
        .select("*, customers(full_name, mobile, customer_code)")
        .not("loan_no", "is", null)
        .order("approved_at", { ascending: false });
      if (status !== "all") q = q.eq("status", status as "active" | "due" | "overdue" | "closed");
      const { data, error } = await q.limit(200);
      if (error) throw error;
      const filtered = !search ? data : data?.filter((l) =>
        l.loan_no?.toLowerCase().includes(search.toLowerCase()) ||
        l.customers?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        l.customers?.mobile?.includes(search)
      );
      return filtered ?? [];
    },
  });

  return (
    <div className="space-y-6">
      <div className="hidden sm:block">
        <h1 className="text-3xl font-bold">Active Loans</h1>
        <p className="text-muted-foreground mt-1">All approved loans with current status</p>
      </div>

      <Card className="shadow-card">
        <CardContent className="p-0">
          <div className="p-4 border-b flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-0">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search loan no, name, mobile..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-36 shrink-0"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="due">Due</SelectItem>
                <SelectItem value="overdue">Overdue</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Loan No</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="hidden md:table-cell">Outstanding</TableHead>
                  <TableHead className="hidden lg:table-cell">Gold (g)</TableHead>
                  <TableHead className="hidden lg:table-cell">Maturity</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">Loading...</TableCell></TableRow>}
                {!isLoading && (loans?.length ?? 0) === 0 && (
                  <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">No loans found.</TableCell></TableRow>
                )}
                {loans?.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="font-mono text-xs font-semibold text-gold">{l.loan_no}</TableCell>
                    <TableCell className="font-medium">{l.customers?.full_name}<div className="text-xs text-muted-foreground">{l.customers?.mobile}</div></TableCell>
                    <TableCell className="font-semibold">{formatINR(Number(l.loan_amount))}</TableCell>
                    <TableCell className="hidden md:table-cell">{formatINR(Number(l.outstanding))}</TableCell>
                    <TableCell className="hidden lg:table-cell">{Number(l.total_net_weight).toFixed(2)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{l.maturity_date ? new Date(l.maturity_date).toLocaleDateString("en-IN") : "—"}</TableCell>
                    <TableCell><Badge variant="outline" className={statusColor[l.status] ?? ""}>{l.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile card list */}
          <div className="sm:hidden">
            {isLoading && <div className="py-12 text-center text-muted-foreground text-sm">Loading...</div>}
            {!isLoading && (loans?.length ?? 0) === 0 && (
              <div className="py-12 text-center text-muted-foreground text-sm">No loans found.</div>
            )}
            <div className="divide-y">
              {loans?.map((l) => (
                <div key={l.id} className="px-4 py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-gold">{l.loan_no}</span>
                    <Badge variant="outline" className={statusColor[l.status] ?? ""}>{l.status}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">{l.customers?.full_name}</div>
                      <div className="text-xs text-muted-foreground">{l.customers?.mobile}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-sm">{formatINR(Number(l.loan_amount))}</div>
                      <div className="text-xs text-muted-foreground">out: {formatINR(Number(l.outstanding))}</div>
                    </div>
                  </div>
                  {l.maturity_date && (
                    <div className="text-xs text-muted-foreground">
                      Maturity: {new Date(l.maturity_date).toLocaleDateString("en-IN")}
                      {l.total_net_weight ? ` · Gold: ${Number(l.total_net_weight).toFixed(2)}g` : ""}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
