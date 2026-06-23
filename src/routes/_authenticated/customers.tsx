import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, User as UserIcon, Camera } from "lucide-react";
import { useState, useRef } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/customers")({
  head: () => ({ meta: [{ title: "Customers — Anupama Finance" }] }),
  component: CustomersPage,
});

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX = 600;
        let { width, height } = img;
        if (width > MAX) { height = Math.round(height * MAX / width); width = MAX; }
        if (height > MAX) { width = Math.round(width * MAX / height); height = MAX; }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = e.target!.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function CustomersPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  const { data: customers, isLoading } = useQuery({
    queryKey: ["customers", search],
    queryFn: async () => {
      let q = supabase.from("customers").select("*").order("created_at", { ascending: false });
      if (search) q = q.or(`full_name.ilike.%${search}%,mobile.ilike.%${search}%,customer_code.ilike.%${search}%`);
      const { data, error } = await q.limit(200);
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async (form: Record<string, string>) => {
      const { error } = await supabase.from("customers").insert({
        full_name: form.full_name,
        father_husband_name: form.father_husband_name || null,
        mobile: form.mobile,
        alt_mobile: form.alt_mobile || null,
        aadhaar: form.aadhaar || null,
        pan: form.pan || null,
        address: form.address || null,
        city: form.city || null,
        district: form.district || null,
        state: form.state || null,
        pincode: form.pincode || null,
        photo_url: photoUrl || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Customer added");
      qc.invalidateQueries({ queryKey: ["customers"] });
      setOpen(false);
      setPhotoUrl("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setPhotoUrl(compressed);
    } catch {
      toast.error("Failed to process image");
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!photoUrl) {
      toast.error("Customer photo is required");
      photoInputRef.current?.click();
      return;
    }
    const fd = new FormData(e.currentTarget);
    create.mutate(Object.fromEntries(fd) as Record<string, string>);
  }

  function handleOpenChange(o: boolean) {
    setOpen(o);
    if (!o) setPhotoUrl("");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="hidden sm:block">
          <h1 className="text-3xl font-bold">Customers</h1>
          <p className="text-muted-foreground mt-1">Manage customer master records</p>
        </div>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button className="gradient-gold text-gold-foreground font-semibold">
              <Plus className="h-4 w-4 mr-1" /> Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Customer</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">
              {/* Photo Upload */}
              <div className="flex items-center gap-4">
                <div
                  className={`w-24 h-28 rounded border-2 border-dashed flex items-center justify-center cursor-pointer transition-colors overflow-hidden flex-shrink-0 ${photoUrl ? "border-success bg-transparent" : "border-destructive/50 bg-destructive/5 hover:border-destructive"}`}
                  onClick={() => photoInputRef.current?.click()}
                >
                  {photoUrl ? (
                    <img src={photoUrl} alt="Customer" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-destructive">
                      <Camera className="h-6 w-6" />
                      <span className="text-xs text-center font-medium">Photo *<br/>Required</span>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Customer Photo <span className="text-destructive">*</span></p>
                  <p className="text-xs text-muted-foreground">Required — used in loan sanction letters</p>
                  <Button type="button" size="sm" variant={photoUrl ? "outline" : "destructive"} onClick={() => photoInputRef.current?.click()}>
                    <Camera className="h-3.5 w-3.5 mr-1" /> {photoUrl ? "Change Photo" : "Upload Photo *"}
                  </Button>
                  {photoUrl && (
                    <Button type="button" size="sm" variant="ghost" className="text-destructive ml-1" onClick={() => { setPhotoUrl(""); if (photoInputRef.current) photoInputRef.current.value = ""; }}>
                      Remove
                    </Button>
                  )}
                  <input ref={photoInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoChange} />
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  ["full_name", "Full Name *", true],
                  ["father_husband_name", "Father / Husband Name"],
                  ["mobile", "Mobile *", true],
                  ["alt_mobile", "Alternate Mobile"],
                  ["aadhaar", "Aadhaar Number"],
                  ["pan", "PAN Number"],
                  ["city", "City"],
                  ["district", "District"],
                  ["state", "State"],
                  ["pincode", "Pincode"],
                ].map(([name, label, req]) => (
                  <div key={name as string} className="space-y-2">
                    <Label htmlFor={name as string}>{label as string}</Label>
                    <Input id={name as string} name={name as string} required={!!req} />
                  </div>
                ))}
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" name="address" />
                </div>
              </div>

              <DialogFooter>
                <Button type="submit" disabled={create.isPending} className="gradient-gold text-gold-foreground">
                  {create.isPending ? "Saving..." : "Save Customer"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="shadow-card">
        <CardContent className="p-0">
          <div className="p-4 border-b">
            <div className="relative max-w-sm">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search name, mobile, code..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>

          {/* Desktop table */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">Photo</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead className="hidden md:table-cell">City</TableHead>
                  <TableHead className="hidden lg:table-cell">Aadhaar</TableHead>
                  <TableHead className="hidden sm:table-cell">Added</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow><TableCell colSpan={7} className="text-center py-12 text-muted-foreground">Loading...</TableCell></TableRow>
                )}
                {!isLoading && (customers?.length ?? 0) === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      <UserIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
                      No customers yet. Click "Add Customer" to begin.
                    </TableCell>
                  </TableRow>
                )}
                {customers?.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      {c.photo_url ? (
                        <img src={c.photo_url} alt={c.full_name} className="w-9 h-9 rounded-full object-cover border" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-muted border flex items-center justify-center">
                          <UserIcon className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{c.customer_code}</TableCell>
                    <TableCell className="font-medium">{c.full_name}</TableCell>
                    <TableCell>{c.mobile}</TableCell>
                    <TableCell className="hidden md:table-cell">{c.city ?? "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell">{c.aadhaar ?? "—"}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                      {new Date(c.created_at).toLocaleDateString("en-IN")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile card list */}
          <div className="sm:hidden">
            {isLoading && (
              <div className="py-12 text-center text-muted-foreground text-sm">Loading...</div>
            )}
            {!isLoading && (customers?.length ?? 0) === 0 && (
              <div className="py-12 text-center text-muted-foreground">
                <UserIcon className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No customers yet.</p>
              </div>
            )}
            <div className="divide-y">
              {customers?.map((c) => (
                <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                  {c.photo_url ? (
                    <img src={c.photo_url} alt={c.full_name} className="w-11 h-11 rounded-full object-cover border shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-muted border flex items-center justify-center shrink-0">
                      <UserIcon className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{c.full_name}</div>
                    <div className="text-sm text-muted-foreground">{c.mobile}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs text-gold font-semibold">{c.customer_code}</div>
                    {c.city && <div className="text-xs text-muted-foreground mt-0.5">{c.city}</div>}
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
