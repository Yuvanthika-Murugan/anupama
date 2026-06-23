import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, ArrowDownCircle, ArrowUpCircle, Wallet } from "lucide-react";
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

export const Route = createFileRoute("/_authenticated/daybook")({
  head: () => ({ meta: [{ title: "Day Book — Anupama Finance" }] }),
  component: DaybookPage,
});

const formatINR = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

function DaybookPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"income" | "expense">("income");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data: entries, isLoading } = useQuery({
    queryKey: ["daybook", date],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("daybook_entries")
        .select("*")
        .eq("entry_date", date)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const totals = (entries ?? []).reduce(
    (acc, e) => {
      if (e.type === "income") acc.income += Number(e.amount);
      else acc.expense += Number(e.amount);
      return acc;
    },
    { income: 0, expense: 0 },
  );

  const create = useMutation({
    mutationFn: async (form: Record<string, string>) => {
      const { error } = await supabase.from("daybook_entries").insert({
        entry_date: date,
        type,
        category: form.category,
        amount: Number(form.amount),
        description: form.description || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Entry recorded");
      qc.invalidateQueries({ queryKey: ["daybook"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    create.mutate(Object.fromEntries(fd) as Record<string, string>);
  }

  const incomeCats = ["Loan Processing Fee", "Interest Collection", "Appraiser Fee", "Penalty", "Other Income"];
  const expenseCats = ["Staff Salary", "Rent", "Electricity", "Travel", "Office Expense", "Miscellaneous"];

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Day Book</h1>
          <p className="text-muted-foreground mt-1">Daily income and expense ledger</p>
        </div>
        <div className="flex gap-2 items-end">
          <div className="space-y-1">
            <Label className="text-xs">Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-gold text-gold-foreground font-semibold">
                <Plus className="h-4 w-4 mr-1" /> Add Entry
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Day Book Entry</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label>Type *</Label>
                  <Select value={type} onValueChange={(v) => setType(v as "income" | "expense")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Category *</Label>
                  <Select name="category" defaultValue={type === "income" ? incomeCats[0] : expenseCats[0]} key={type}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(type === "income" ? incomeCats : expenseCats).map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Amount *</Label><Input name="amount" type="number" step="0.01" required /></div>
                <div className="space-y-2"><Label>Description</Label><Input name="description" /></div>
                <DialogFooter>
                  <Button type="submit" disabled={create.isPending} className="gradient-gold text-gold-foreground">
                    {create.isPending ? "Saving..." : "Save Entry"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card className="shadow-card border-success/30">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Total Income</div>
              <div className="text-2xl font-bold mt-1 text-success">{formatINR(totals.income)}</div>
            </div>
            <ArrowDownCircle className="h-8 w-8 text-success" />
          </CardContent>
        </Card>
        <Card className="shadow-card border-destructive/30">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Total Expense</div>
              <div className="text-2xl font-bold mt-1 text-destructive">{formatINR(totals.expense)}</div>
            </div>
            <ArrowUpCircle className="h-8 w-8 text-destructive" />
          </CardContent>
        </Card>
        <Card className="shadow-card gradient-navy text-sidebar-foreground">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-gold">Closing Balance</div>
              <div className="text-2xl font-bold mt-1">{formatINR(totals.income - totals.expense)}</div>
            </div>
            <Wallet className="h-8 w-8 text-gold" />
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">Loading...</TableCell></TableRow>}
              {!isLoading && (entries?.length ?? 0) === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No entries for this date.</TableCell></TableRow>
              )}
              {entries?.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Badge variant="outline" className={e.type === "income" ? "bg-success/20 text-success border-success/40" : "bg-destructive/20 text-destructive border-destructive/40"}>
                      {e.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">{e.category}</TableCell>
                  <TableCell className="text-muted-foreground">{e.description ?? "—"}</TableCell>
                  <TableCell className="text-right font-semibold">{formatINR(Number(e.amount))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
