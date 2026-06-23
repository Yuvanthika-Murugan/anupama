import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/collections")({
  head: () => ({ meta: [{ title: "Collections — Anupama Finance" }] }),
  component: CollectionsPage,
});

const formatINR = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

function CollectionsPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loanId, setLoanId] = useState("");
  const [type, setType] = useState("interest");

  const { data: activeLoans } = useQuery({
    queryKey: ["active-loans-min"],
    queryFn: async () => {
      const { data } = await supabase
        .from("loan_applications")
        .select("id, loan_no, outstanding, customers(full_name)")
        .not("loan_no", "is", null)
        .in("status", ["active", "due", "overdue"])
        .order("loan_no");
      return data ?? [];
    },
  });

  const { data: collections, isLoading } = useQuery({
    queryKey: ["collections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("collections")
        .select("*, loan_applications(loan_no, customers(full_name, mobile))")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async (form: Record<string, string>) => {
      const amount = Number(form.amount);
      const { error: e1 } = await supabase.from("collections").insert({
        loan_id: loanId,
        amount,
        type: type as "interest" | "principal" | "closure" | "penalty",
        collection_date: form.collection_date,
        remarks: form.remarks || null,
        collected_by: user?.id,
      });
      if (e1) throw e1;

      // Update loan outstanding
      if (type !== "interest") {
        const loan = activeLoans?.find((l) => l.id === loanId);
        const newOut = Math.max(0, Number(loan?.outstanding ?? 0) - amount);
        await supabase
          .from("loan_applications")
          .update({
            outstanding: newOut,
            ...(type === "closure" || newOut === 0
              ? { status: "closed", closed_at: new Date().toISOString() }
              : {}),
          })
          .eq("id", loanId);
      }
      // Auto daybook income
      await supabase.from("daybook_entries").insert({
        entry_date: form.collection_date,
        type: "income",
        category: type === "interest" ? "Interest Collection" : "Loan Repayment",
        amount,
        description: `Collection from loan ${activeLoans?.find((l) => l.id === loanId)?.loan_no}`,
        created_by: user?.id,
      });
    },
    onSuccess: () => {
      toast.success("Payment recorded");
      qc.invalidateQueries({ queryKey: ["collections"] });
      qc.invalidateQueries({ queryKey: ["loans"] });
      qc.invalidateQueries({ queryKey: ["daybook"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setOpen(false);
      setLoanId("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!loanId) { toast.error("Select a loan"); return; }
    const fd = new FormData(e.currentTarget);
    create.mutate(Object.fromEntries(fd) as Record<string, string>);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="hidden sm:block">
          <h1 className="text-3xl font-bold">Collections</h1>
          <p className="text-muted-foreground mt-1">Record interest, principal, and closure payments</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-gold text-gold-foreground font-semibold">
              <Plus className="h-4 w-4 mr-1" /> Record Payment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>New Collection</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label>Loan *</Label>
                <Select value={loanId} onValueChange={setLoanId}>
                  <SelectTrigger><SelectValue placeholder="Select loan" /></SelectTrigger>
                  <SelectContent>
                    {(activeLoans ?? []).map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        {l.loan_no} — {l.customers?.full_name} ({formatINR(Number(l.outstanding))})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Type *</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="interest">Interest</SelectItem>
                      <SelectItem value="principal">Principal</SelectItem>
                      <SelectItem value="closure">Full Closure</SelectItem>
                      <SelectItem value="penalty">Penalty</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Amount *</Label><Input name="amount" type="number" step="0.01" required /></div>
                <div className="space-y-2 col-span-2"><Label>Date *</Label><Input name="collection_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required /></div>
                <div className="space-y-2 col-span-2"><Label>Remarks</Label><Input name="remarks" /></div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={create.isPending} className="gradient-gold text-gold-foreground">
                  {create.isPending ? "Saving..." : "Save & Generate Receipt"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-card">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Receipt</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Loan No</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">Loading...</TableCell></TableRow>}
                {!isLoading && (collections?.length ?? 0) === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No collections yet.</TableCell></TableRow>
                )}
                {collections?.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-mono text-xs font-semibold">{c.receipt_no}</TableCell>
                    <TableCell>{new Date(c.collection_date).toLocaleDateString("en-IN")}</TableCell>
                    <TableCell className="font-mono text-xs text-gold">{c.loan_applications?.loan_no}</TableCell>
                    <TableCell>{c.loan_applications?.customers?.full_name}</TableCell>
                    <TableCell><Badge variant="outline" className="capitalize">{c.type}</Badge></TableCell>
                    <TableCell className="text-right font-semibold">{formatINR(Number(c.amount))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile card list */}
          <div className="sm:hidden">
            {isLoading && <div className="py-12 text-center text-muted-foreground text-sm">Loading...</div>}
            {!isLoading && (collections?.length ?? 0) === 0 && (
              <div className="py-12 text-center text-muted-foreground text-sm">No collections yet.</div>
            )}
            <div className="divide-y">
              {collections?.map((c) => (
                <div key={c.id} className="px-4 py-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold">{c.receipt_no}</span>
                    <Badge variant="outline" className="capitalize">{c.type}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{c.loan_applications?.customers?.full_name}</span>
                    <span className="font-bold text-sm">{formatINR(Number(c.amount))}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono text-gold">{c.loan_applications?.loan_no}</span>
                    <span>{new Date(c.collection_date).toLocaleDateString("en-IN")}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
