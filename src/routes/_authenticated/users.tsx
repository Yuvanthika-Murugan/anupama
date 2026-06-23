import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, User } from "lucide-react";

import anupamaLogo from "@/assets/anupama-logo.jpeg";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/users")({
  head: () => ({ meta: [{ title: "Users & Audit — Anupama Finance" }] }),
  component: UsersPage,
});

function UsersPage() {
  const { isAdmin } = useAuth();

  const { data: profiles } = useQuery({
    queryKey: ["profiles"],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const { data: roles } = useQuery({
    queryKey: ["all-roles"],
    queryFn: async () => {
      const { data } = await supabase.from("user_roles").select("user_id, role");
      return data ?? [];
    },
  });

  const { data: audits } = useQuery({
    queryKey: ["audits"],
    queryFn: async () => {
      const { data } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(100);
      return data ?? [];
    },
    enabled: isAdmin,
  });

  const rolesByUser = (roles ?? []).reduce<Record<string, string[]>>((acc, r) => {
    (acc[r.user_id] = acc[r.user_id] ?? []).push(r.role);
    return acc;
  }, {});

  if (!isAdmin) {
    return (
      <Card className="shadow-card">
        <CardContent className="p-12 text-center text-muted-foreground">
          <ShieldCheck className="h-12 w-12 mx-auto mb-4 opacity-30" />
          Admin access required.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Users & Audit</h1>
        <p className="text-muted-foreground mt-1">System users and activity log</p>
      </div>

      <Card className="shadow-card branded-table-card overflow-hidden">
        <CardHeader className="branded-table-header">
          <div className="flex items-center gap-3">
            <img src={anupamaLogo} alt="Anupama Finance" className="h-11 w-11 rounded-full object-cover ring-2 ring-gold/70" />
            <div>
              <div className="text-xs uppercase tracking-widest text-gold">Anupama Admin</div>
              <CardTitle className="flex items-center gap-2 text-sidebar-foreground">
                <User className="h-4 w-4 text-gold" /> System Users
              </CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="branded-table">
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Roles</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles?.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.full_name}</TableCell>
                  <TableCell>{p.email}</TableCell>
                  <TableCell>
                    {(rolesByUser[p.id] ?? []).map((r) => (
                      <Badge key={r} variant="outline" className="mr-1 capitalize bg-gold/15 text-gold border-gold/40">{r}</Badge>
                    ))}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{new Date(p.created_at).toLocaleDateString("en-IN")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="shadow-card branded-table-card overflow-hidden">
        <CardHeader className="branded-table-header">
          <div className="flex items-center gap-3">
            <img src={anupamaLogo} alt="Anupama Finance" className="h-11 w-11 rounded-full object-cover ring-2 ring-gold/70" />
            <div>
              <div className="text-xs uppercase tracking-widest text-gold">Anupama Admin</div>
              <CardTitle className="text-sidebar-foreground">Recent Audit Trail</CardTitle>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table className="branded-table">
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(audits?.length ?? 0) === 0 && (
                <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">No audit entries yet.</TableCell></TableRow>
              )}
              {audits?.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="text-sm">{new Date(a.created_at).toLocaleString("en-IN")}</TableCell>
                  <TableCell><Badge variant="outline">{a.action}</Badge></TableCell>
                  <TableCell>{a.entity ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{a.entity_id ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
