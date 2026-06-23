import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Check, X, Eye, Download, Camera, AlertCircle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import logoUrl from "@/assets/anupama-logo.jpeg";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/_authenticated/applications")({
  head: () => ({ meta: [{ title: "Loan Applications — Anupama Finance" }] }),
  component: AppsPage,
});

// ─── Types ────────────────────────────────────────────────────────────────────

type CustomerRow = Database["public"]["Tables"]["customers"]["Row"];
type GoldItemRow = Database["public"]["Tables"]["gold_items"]["Row"];
type AppRow = Database["public"]["Tables"]["loan_applications"]["Row"] & {
  customers: CustomerRow | null;
};

interface GoldItemForm {
  localId: string;
  ornament_type: string;
  description: string;
  quantity: number;
  gross_weight: number;
  net_weight: number;
  purity: string;
  photo: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const statusColor: Record<string, string> = {
  pending:  "bg-warning/20 text-warning-foreground border-warning/40",
  active:   "bg-success/20 text-success border-success/40",
  approved: "bg-success/20 text-success border-success/40",
  closed:   "bg-muted text-muted-foreground",
  rejected: "bg-destructive/20 text-destructive border-destructive/40",
  overdue:  "bg-destructive/20 text-destructive border-destructive/40",
};

const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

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

async function urlToBase64(url: string): Promise<string> {
  const resp = await fetch(url);
  const blob = await resp.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

// ─── Sanction Letter (professional print document) ────────────────────────────

async function printSanctionLetter(app: AppRow, goldItems: GoldItemRow[]) {
  const customer = app.customers;
  if (!customer) { toast.error("Customer data missing"); return; }
  if (!customer.photo_url) {
    toast.error("Customer photo is required to generate the document. Please upload the customer photo first.");
    return;
  }

  const missingPhoto = goldItems.find((g) => !(g.photos as string[] | null)?.[0]);
  if (missingPhoto) {
    toast.error(`Photo is required for every gold item. Item "${missingPhoto.ornament_type}" has no photo.`);
    return;
  }

  let logoB64 = "";
  try { logoB64 = await urlToBase64(logoUrl); } catch { /* graceful */ }

  const w = window.open("", "_blank");
  if (!w) { toast.error("Allow pop-ups to download the document"); return; }

  const loanDate     = fmtDate(app.loan_date);
  const maturityDate = app.maturity_date ? fmtDate(app.maturity_date) : "—";
  const today        = fmtDate(new Date().toISOString().slice(0, 10));
  const address      = [customer.address, customer.city, customer.district, customer.state, customer.pincode]
    .filter(Boolean).join(", ") || "—";

  const goldRowsHtml = goldItems.map((item, i) => {
    const photos = item.photos as string[] | null;
    return `
    <tr>
      <td class="center">${i + 1}</td>
      <td>
        <strong>${item.ornament_type}</strong>
        ${item.description ? `<div style="font-size:8pt;color:#666;margin-top:2px">${item.description}</div>` : ""}
      </td>
      <td class="center">${item.quantity}</td>
      <td class="center"><strong>${item.gross_weight}g</strong></td>
      <td class="center">${item.net_weight}g</td>
      <td class="center">${item.purity ? `${item.purity} KT` : "—"}</td>
      <td class="center">
        ${photos?.[0]
          ? `<img src="${photos[0]}" style="width:64px;height:64px;object-fit:cover;border:1.5px solid #c9952a;border-radius:4px;" />`
          : '<span style="color:#aaa;font-size:8pt;">—</span>'}
      </td>
    </tr>`;
  }).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Sanction Letter — ${app.loan_no ?? app.application_no}</title>
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    font-family: 'Times New Roman', Georgia, serif;
    font-size: 11pt;
    color: #111;
    background: #ddd;
  }
  .page {
    background: #fff;
    width: 210mm;
    min-height: 297mm;
    margin: 8mm auto;
    padding: 10mm 14mm 14mm;
    border: 3px solid #8b6914;
    outline: 5px double #c9952a;
    outline-offset: -7px;
    position: relative;
  }

  /* ── Top bar ── */
  .topbar {
    background: linear-gradient(135deg, #7c5a00, #b8860b, #7c5a00);
    color: #fffbe6;
    font-size: 8pt;
    letter-spacing: 2px;
    text-align: center;
    padding: 3px 0;
    margin-bottom: 10px;
    text-transform: uppercase;
  }

  /* ── Header ── */
  .header {
    display: flex;
    align-items: center;
    gap: 14px;
    padding-bottom: 10px;
    border-bottom: 2.5px solid #8b6914;
    margin-bottom: 10px;
  }
  .logo-wrap {
    width: 72px;
    height: 72px;
    border: 2px solid #c9952a;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    background: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .logo-wrap img { width: 100%; height: 100%; object-fit: cover; }
  .header-text { flex: 1; }
  .co-name {
    font-size: 22pt;
    font-weight: 900;
    color: #7c5a00;
    letter-spacing: 3px;
    line-height: 1;
  }
  .co-tagline {
    font-size: 9pt;
    color: #666;
    letter-spacing: 1px;
    margin-top: 3px;
  }
  .doc-title-wrap { text-align: right; }
  .doc-title {
    display: inline-block;
    border: 2px solid #8b6914;
    color: #7c5a00;
    font-size: 11pt;
    font-weight: bold;
    letter-spacing: 2px;
    padding: 4px 16px;
    text-transform: uppercase;
    background: #fffbf0;
  }
  .doc-ref {
    font-size: 9pt;
    color: #555;
    margin-top: 5px;
  }
  .doc-ref strong { color: #222; }

  /* ── Status ribbon ── */
  .ribbon {
    position: absolute;
    top: 14mm;
    right: -2px;
    background: #065f46;
    color: #fff;
    font-size: 8pt;
    font-weight: bold;
    letter-spacing: 1px;
    padding: 3px 14px 3px 10px;
    text-transform: uppercase;
  }
  .ribbon.pending { background: #b45309; }
  .ribbon.rejected { background: #991b1b; }

  /* ── Section ── */
  .section { margin: 9px 0; }
  .sec-head {
    display: flex;
    align-items: center;
    gap: 6px;
    background: linear-gradient(90deg, #8b6914 0%, #c9952a 60%, #fffbf0 100%);
    color: #fff;
    font-size: 9.5pt;
    font-weight: bold;
    letter-spacing: 1px;
    text-transform: uppercase;
    padding: 4px 10px;
    margin-bottom: 6px;
  }

  /* ── Customer ── */
  .cust-wrap { display: flex; gap: 14px; align-items: flex-start; }
  .photo-frame {
    flex-shrink: 0;
    width: 100px;
    border: 2px solid #8b6914;
    text-align: center;
    background: #f9f5eb;
    box-shadow: 2px 2px 6px rgba(0,0,0,0.15);
  }
  .photo-frame img { width: 100%; height: 120px; object-fit: cover; display: block; }
  .photo-label {
    background: #8b6914;
    color: #fff;
    font-size: 7pt;
    letter-spacing: 1px;
    padding: 2px;
    text-align: center;
    font-weight: bold;
  }

  /* ── Tables ── */
  table { width: 100%; border-collapse: collapse; }
  td, th {
    border: 1px solid #d4b483;
    padding: 4px 8px;
    font-size: 10pt;
    vertical-align: middle;
  }
  th {
    background: #fef9ec;
    color: #5c3d00;
    font-weight: bold;
    white-space: nowrap;
    width: 22%;
  }
  tr:nth-child(even) td { background: #fffcf5; }
  .center { text-align: center; }

  /* Loan amount highlight */
  .amount-box {
    background: linear-gradient(135deg, #fef3c7, #fde68a);
    border: 2px solid #d97706;
    border-radius: 4px;
    padding: 8px 14px;
    text-align: center;
    margin-bottom: 6px;
  }
  .amount-label { font-size: 8.5pt; color: #7c5a00; letter-spacing: 1px; text-transform: uppercase; }
  .amount-value { font-size: 20pt; font-weight: 900; color: #7c5a00; line-height: 1.1; }
  .amount-words { font-size: 8.5pt; color: #555; font-style: italic; margin-top: 2px; }

  /* ── Gold items ── */
  .gold-table th { text-align: center; width: auto; }
  .gold-table td { text-align: center; }
  .gold-table td:nth-child(2) { text-align: left; }

  /* ── Declaration ── */
  .declaration {
    background: #fffbf0;
    border: 1px solid #d4b483;
    border-left: 4px solid #8b6914;
    padding: 8px 12px;
    font-size: 9.5pt;
    line-height: 1.7;
    margin: 9px 0;
  }

  /* ── Signatures ── */
  .sig-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    margin-top: 32px;
  }
  .sig-box { text-align: center; width: 42%; }
  .sig-space { height: 48px; border-bottom: 1.5px solid #333; margin-bottom: 5px; }
  .sig-name { font-size: 9.5pt; font-weight: bold; }
  .sig-title { font-size: 8.5pt; color: #666; margin-top: 2px; }

  /* ── Footer ── */
  .doc-footer {
    border-top: 1px dashed #ccc;
    margin-top: 14px;
    padding-top: 5px;
    font-size: 7.5pt;
    color: #aaa;
    text-align: center;
  }

  /* ── Print tip (hidden on print) ── */
  .print-tip {
    background: #1e3a5f;
    color: #fff;
    text-align: center;
    padding: 10px;
    font-family: Arial, sans-serif;
    font-size: 11pt;
    position: sticky;
    top: 0;
    z-index: 99;
  }
  .print-tip button {
    background: #f59e0b;
    color: #000;
    border: none;
    padding: 5px 18px;
    border-radius: 4px;
    font-weight: bold;
    cursor: pointer;
    margin-left: 12px;
    font-size: 11pt;
  }
  @media print {
    .print-tip { display: none; }
    body { background: white; }
    .page { margin: 0; width: auto; border: none; outline: none; padding: 8mm 10mm; }
    @page { size: A4 portrait; margin: 8mm; }
  }
</style>
</head>
<body>

<div class="print-tip">
  📄 &nbsp;Press <strong>Ctrl + P</strong> (Windows) / <strong>Cmd + P</strong> (Mac) to save as PDF
  <button onclick="window.print()">🖨️ Print / Save PDF</button>
</div>

<div class="page">

  <div class="topbar">Anupama Finance — Official Gold Loan Document — Confidential</div>

  <!-- Status ribbon -->
  <div class="ribbon ${["active","approved"].includes(app.status) ? "" : app.status}">${String(app.status).toUpperCase()}</div>

  <!-- Header -->
  <div class="header">
    <div class="logo-wrap">
      ${logoB64 ? `<img src="${logoB64}" alt="Logo" />` : ""}
    </div>
    <div class="header-text">
      <div class="co-name">ANUPAMA FINANCE</div>
      <div class="co-tagline">Registered Gold Loan Company &nbsp;·&nbsp; Trusted &amp; Reliable</div>
    </div>
    <div class="doc-title-wrap">
      <div class="doc-title">Gold Loan Sanction Letter</div>
      <div class="doc-ref">
        Loan No: <strong>${String(app.loan_no ?? "PENDING")}</strong><br>
        App No: <strong>${String(app.application_no)}</strong><br>
        Date: <strong>${loanDate}</strong>
      </div>
    </div>
  </div>

  <!-- Loan amount highlight -->
  <div class="amount-box">
    <div class="amount-label">Sanctioned Loan Amount</div>
    <div class="amount-value">${formatINR(Number(app.loan_amount))}</div>
    <div class="amount-words">at ${String(app.interest_rate)}% per annum · Maturity: ${maturityDate}</div>
  </div>

  <!-- Customer section -->
  <div class="section">
    <div class="sec-head">👤 &nbsp;Customer Details</div>
    <div class="cust-wrap">
      <div class="photo-frame">
        <img src="${customer.photo_url}" alt="Customer Photo" />
        <div class="photo-label">Customer Photo</div>
      </div>
      <table>
        <tr>
          <th>Customer Code</th>
          <td>${String(customer.customer_code)}</td>
          <th>Full Name</th>
          <td><strong>${String(customer.full_name)}</strong></td>
        </tr>
        <tr>
          <th>Mobile No.</th>
          <td>${String(customer.mobile)}</td>
          <th>Alt. Mobile</th>
          <td>${String(customer.alt_mobile ?? "—")}</td>
        </tr>
        <tr>
          <th>Aadhaar No.</th>
          <td>${String(customer.aadhaar ?? "—")}</td>
          <th>PAN No.</th>
          <td>${String(customer.pan ?? "—")}</td>
        </tr>
        <tr>
          <th>Gender</th>
          <td>${String(customer.gender ?? "—")}</td>
          <th>Date of Birth</th>
          <td>${customer.date_of_birth ? fmtDate(customer.date_of_birth) : "—"}</td>
        </tr>
        <tr>
          <th>Address</th>
          <td colspan="3">${address}</td>
        </tr>
      </table>
    </div>
  </div>

  <!-- Loan details -->
  <div class="section">
    <div class="sec-head">💰 &nbsp;Loan Details</div>
    <table>
      <tr>
        <th>Loan Amount</th>
        <td><strong>${formatINR(Number(app.loan_amount))}</strong></td>
        <th>Interest Rate</th>
        <td>${String(app.interest_rate)}% per annum</td>
      </tr>
      <tr>
        <th>Processing Fee</th>
        <td>${formatINR(Number(app.processing_fee))}</td>
        <th>Appraiser Fee</th>
        <td>${formatINR(Number(app.appraiser_fee))}</td>
      </tr>
      <tr>
        <th>Loan Date</th>
        <td>${loanDate}</td>
        <th>Maturity Date</th>
        <td><strong>${maturityDate}</strong></td>
      </tr>
      <tr>
        <th>Tenure</th>
        <td>${String(app.tenure_months)} months (${String(app.emi_type ?? "—")} payment)</td>
        <th>Outstanding</th>
        <td><strong>${formatINR(Number(app.outstanding ?? app.loan_amount))}</strong></td>
      </tr>
      <tr>
        <th>Total Gross Weight</th>
        <td>${String(app.total_gross_weight ?? 0)} g</td>
        <th>Total Net Weight</th>
        <td>${String(app.total_net_weight ?? 0)} g</td>
      </tr>
      ${app.loan_no ? `<tr><th>Loan No.</th><td colspan="3"><strong>${app.loan_no}</strong></td></tr>` : ""}
    </table>
  </div>

  <!-- Gold items -->
  ${goldItems.length > 0 ? `
  <div class="section">
    <div class="sec-head">💍 &nbsp;Gold Items Pledged</div>
    <table class="gold-table">
      <thead>
        <tr style="background:#fef3c7">
          <th style="width:30px">#</th>
          <th style="text-align:left">Ornament Type</th>
          <th style="width:36px">Qty</th>
          <th style="width:72px">Gross Wt</th>
          <th style="width:72px">Net Wt</th>
          <th style="width:65px">Purity</th>
          <th style="width:82px">Photo</th>
        </tr>
      </thead>
      <tbody>
        ${goldRowsHtml}
      </tbody>
    </table>
  </div>
  ` : ""}

  <!-- Declaration -->
  <div class="declaration">
    <strong>Declaration &amp; Agreement:</strong>&nbsp;
    I, <strong>${String(customer.full_name)}</strong>, hereby declare that the above-mentioned gold ornaments are my personal property and have been pledged voluntarily as security for the gold loan of <strong>${formatINR(Number(app.loan_amount))}</strong> sanctioned by Anupama Finance. I agree to repay the principal and applicable interest as per the agreed schedule. The pledged ornaments will be returned to me only upon full repayment of the outstanding dues. In case of default, Anupama Finance reserves the right to auction the pledged items as per applicable law.
  </div>

  <!-- Signatures -->
  <div class="sig-row">
    <div class="sig-box">
      <div class="sig-space"></div>
      <div class="sig-name">Customer Signature / Thumb Impression</div>
      <div class="sig-title">(${String(customer.full_name)})</div>
    </div>
    <div class="sig-box">
      <div class="sig-space"></div>
      <div class="sig-name">Authorised Signatory</div>
      <div class="sig-title">ANUPAMA FINANCE</div>
      <div class="sig-title">Stamp &amp; Seal</div>
    </div>
  </div>

  <!-- Footer -->
  <div class="doc-footer">
    This is a system-generated document of Anupama Finance &nbsp;|&nbsp;
    Generated on: ${today} &nbsp;|&nbsp;
    Loan No: ${String(app.loan_no ?? app.application_no)}
  </div>

</div><!-- .page -->

<script>
  window.onload = function() { setTimeout(function(){ window.print(); }, 700); };
</script>
</body>
</html>`;

  w.document.write(html);
  w.document.close();
}

// ─── Component ────────────────────────────────────────────────────────────────

function AppsPage() {
  const qc = useQueryClient();
  const { user, isAdmin } = useAuth();

  const [open, setOpen]         = useState(false);
  const [viewApp, setViewApp]   = useState<AppRow | null>(null);
  const [customerId, setCustomerId] = useState<string>("");
  const [goldItems, setGoldItems]   = useState<GoldItemForm[]>([]);

  // ── Queries ───────────────────────────────────────────────────────────────

  const { data: customers } = useQuery({
    queryKey: ["customers-min"],
    queryFn: async () => {
      const { data } = await supabase
        .from("customers")
        .select("id, full_name, customer_code, mobile, photo_url")
        .order("full_name")
        .limit(500);
      return data ?? [];
    },
  });

  const { data: apps, isLoading } = useQuery({
    queryKey: ["applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("loan_applications")
        .select("*, customers(*)")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as AppRow[];
    },
  });

  const { data: viewGoldItems } = useQuery({
    queryKey: ["gold-items", viewApp?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("gold_items")
        .select("*")
        .eq("application_id", viewApp!.id)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as GoldItemRow[];
    },
    enabled: !!viewApp,
  });

  // ── Mutations ─────────────────────────────────────────────────────────────

  const totalGross = goldItems.reduce((s, i) => s + i.gross_weight, 0);
  const totalNet   = goldItems.reduce((s, i) => s + i.net_weight, 0);

  const create = useMutation({
    mutationFn: async (form: Record<string, string>) => {
      const tenure  = Number(form.tenure_months) || 12;
      const maturity = new Date(form.loan_date);
      maturity.setMonth(maturity.getMonth() + tenure);

      const { data, error } = await supabase
        .from("loan_applications")
        .insert({
          customer_id: customerId,
          loan_amount: Number(form.loan_amount),
          interest_rate: Number(form.interest_rate),
          processing_fee: Number(form.processing_fee) || 0,
          appraiser_fee: Number(form.appraiser_fee) || 0,
          loan_date: form.loan_date,
          tenure_months: tenure,
          maturity_date: maturity.toISOString().slice(0, 10),
          emi_type: form.emi_type,
          total_gross_weight: totalGross,
          total_net_weight: totalNet,
          outstanding: Number(form.loan_amount),
          status: "pending",
          created_by: user?.id,
        })
        .select("id")
        .single();
      if (error) throw error;

      const { error: giErr } = await supabase.from("gold_items").insert(
        goldItems.map((item) => ({
          application_id: data.id,
          ornament_type: item.ornament_type,
          description: item.description || null,
          quantity: item.quantity,
          gross_weight: item.gross_weight,
          net_weight: item.net_weight,
          purity: item.purity ? Number(item.purity) : null,
          photos: item.photo ? [item.photo] : [],
        })),
      );
      if (giErr) throw giErr;
    },
    onSuccess: () => {
      toast.success("Application created");
      qc.invalidateQueries({ queryKey: ["applications"] });
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("approve_loan", { _application_id: id });
      if (error) throw error;
      return data as string;
    },
    onSuccess: (loanNo) => {
      toast.success(`Approved — Loan No: ${loanNo}`);
      qc.invalidateQueries({ queryKey: ["applications"] });
      setViewApp((prev) => prev ? { ...prev, status: "active", loan_no: loanNo } : null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const reject = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("loan_applications").update({ status: "rejected" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Application rejected");
      qc.invalidateQueries({ queryKey: ["applications"] });
      setViewApp((prev) => prev ? { ...prev, status: "rejected" } : null);
    },
  });

  // ── Gold item helpers ─────────────────────────────────────────────────────

  function addGoldItem() {
    setGoldItems((prev) => [
      ...prev,
      { localId: crypto.randomUUID(), ornament_type: "", description: "", quantity: 1, gross_weight: 0, net_weight: 0, purity: "", photo: "" },
    ]);
  }

  function removeGoldItem(id: string) {
    setGoldItems((prev) => prev.filter((i) => i.localId !== id));
  }

  function updateGoldItem(id: string, field: keyof GoldItemForm, value: string | number) {
    setGoldItems((prev) => prev.map((i) => i.localId === id ? { ...i, [field]: value } : i));
  }

  async function handleGoldItemPhoto(id: string, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      updateGoldItem(id, "photo", compressed);
    } catch {
      toast.error("Failed to process image");
    }
  }

  // ── Form helpers ──────────────────────────────────────────────────────────

  function resetForm() {
    setOpen(false);
    setCustomerId("");
    setGoldItems([]);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!customerId) { toast.error("Select a customer"); return; }

    // Validate customer has photo
    const selectedCustomer = customers?.find((c) => c.id === customerId);
    if (!selectedCustomer?.photo_url) {
      toast.error("The selected customer has no photo. Please add the customer photo before creating an application.");
      return;
    }

    // Require at least one gold item
    if (goldItems.length === 0) {
      toast.error("Add at least one gold item");
      return;
    }

    // Validate each gold item
    for (let i = 0; i < goldItems.length; i++) {
      const item = goldItems[i];
      const n = i + 1;
      if (!item.ornament_type.trim())          { toast.error(`Item ${n}: Ornament type is required`); return; }
      if (!item.gross_weight || item.gross_weight <= 0) { toast.error(`Item ${n}: Gross weight is required`); return; }
      if (!item.net_weight   || item.net_weight <= 0)   { toast.error(`Item ${n}: Net weight is required`); return; }
      if (!item.photo)                         { toast.error(`Item ${n}: Jewel photo is required`); return; }
    }

    const fd = new FormData(e.currentTarget);
    create.mutate(Object.fromEntries(fd) as Record<string, string>);
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const selectedCustomer = customers?.find((c) => c.id === customerId);

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4">
        <div className="hidden sm:block">
          <h1 className="text-3xl font-bold">Loan Applications</h1>
          <p className="text-muted-foreground mt-1">Create, review and approve applications</p>
        </div>

        {/* ── New Application Dialog ── */}
        <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); else setOpen(true); }}>
          <DialogTrigger asChild>
            <Button className="gradient-gold text-gold-foreground font-semibold">
              <Plus className="h-4 w-4 mr-1" /> New Application
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>New Loan Application</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-2">

              {/* Customer */}
              <div className="space-y-2">
                <Label>Customer <span className="text-destructive">*</span></Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger><SelectValue placeholder="Select customer" /></SelectTrigger>
                  <SelectContent>
                    {(customers ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        <span className="flex items-center gap-2">
                          {c.photo_url
                            ? <img src={c.photo_url} className="w-5 h-5 rounded-full object-cover inline" />
                            : <span className="w-5 h-5 rounded-full bg-muted border inline-flex items-center justify-center"><AlertCircle className="h-3 w-3 text-warning" /></span>}
                          {c.full_name} — {c.mobile} ({c.customer_code})
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedCustomer && !selectedCustomer.photo_url && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> This customer has no photo — required to create an application
                  </p>
                )}
              </div>

              {/* Loan fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Loan Amount <span className="text-destructive">*</span></Label>
                  <Input name="loan_amount" type="number" step="0.01" required />
                </div>
                <div className="space-y-2">
                  <Label>Interest % <span className="text-destructive">*</span></Label>
                  <Input name="interest_rate" type="number" step="0.01" defaultValue="12" required />
                </div>
                <div className="space-y-2">
                  <Label>Tenure (months) <span className="text-destructive">*</span></Label>
                  <Input name="tenure_months" type="number" defaultValue="12" required />
                </div>
                <div className="space-y-2">
                  <Label>Processing Fee</Label>
                  <Input name="processing_fee" type="number" step="0.01" defaultValue="0" />
                </div>
                <div className="space-y-2">
                  <Label>Appraiser Fee</Label>
                  <Input name="appraiser_fee" type="number" step="0.01" defaultValue="0" />
                </div>
                <div className="space-y-2">
                  <Label>Loan Date <span className="text-destructive">*</span></Label>
                  <Input name="loan_date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} required />
                </div>
                <div className="space-y-2">
                  <Label>Payment Type <span className="text-destructive">*</span></Label>
                  <Select name="emi_type" defaultValue="monthly">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="bullet">Bullet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* hidden computed weight fields */}
                <input type="hidden" name="gross_weight" value={totalGross} />
                <input type="hidden" name="net_weight" value={totalNet} />
              </div>

              {/* Weights summary (read-only) */}
              {goldItems.length > 0 && (
                <div className="grid grid-cols-2 gap-4 p-3 bg-muted/40 rounded-lg text-sm">
                  <div><span className="text-muted-foreground">Total Gross Weight: </span><strong>{totalGross.toFixed(3)} g</strong></div>
                  <div><span className="text-muted-foreground">Total Net Weight: </span><strong>{totalNet.toFixed(3)} g</strong></div>
                </div>
              )}

              {/* Gold Items Section */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-semibold">
                      Gold Items <span className="text-destructive">*</span>
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">At least one item with photo is required</p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addGoldItem}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Item
                  </Button>
                </div>

                {goldItems.length === 0 && (
                  <div className="border-2 border-dashed border-destructive/30 rounded-lg p-4 text-center text-sm text-muted-foreground">
                    <Camera className="h-6 w-6 mx-auto mb-1 opacity-40" />
                    No gold items added — click "Add Item" above
                  </div>
                )}

                {goldItems.map((item, idx) => (
                  <div key={item.localId} className="border rounded-lg p-3 space-y-3 bg-muted/20">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">Item {idx + 1}</span>
                      <Button type="button" size="icon" variant="ghost" className="h-6 w-6" onClick={() => removeGoldItem(item.localId)}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs">Ornament Type <span className="text-destructive">*</span></Label>
                        <Input
                          value={item.ornament_type}
                          onChange={(e) => updateGoldItem(item.localId, "ornament_type", e.target.value)}
                          placeholder="Ring, Chain, Bangle, Coin…"
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Quantity <span className="text-destructive">*</span></Label>
                        <Input
                          type="number" min="1"
                          value={item.quantity}
                          onChange={(e) => updateGoldItem(item.localId, "quantity", Number(e.target.value))}
                          className="h-8"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Gross Weight (g) <span className="text-destructive">*</span></Label>
                        <Input
                          type="number" step="0.001"
                          value={item.gross_weight || ""}
                          onChange={(e) => updateGoldItem(item.localId, "gross_weight", Number(e.target.value))}
                          className="h-8"
                          placeholder="0.000"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Net Weight (g) <span className="text-destructive">*</span></Label>
                        <Input
                          type="number" step="0.001"
                          value={item.net_weight || ""}
                          onChange={(e) => updateGoldItem(item.localId, "net_weight", Number(e.target.value))}
                          className="h-8"
                          placeholder="0.000"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Purity (KT)</Label>
                        <Input
                          type="number" step="0.1"
                          value={item.purity}
                          onChange={(e) => updateGoldItem(item.localId, "purity", e.target.value)}
                          placeholder="22, 18…"
                          className="h-8"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Description</Label>
                      <Input
                        value={item.description}
                        onChange={(e) => updateGoldItem(item.localId, "description", e.target.value)}
                        placeholder="Optional notes"
                        className="h-8"
                      />
                    </div>

                    {/* Photo upload */}
                    <div className="space-y-1">
                      <Label className="text-xs">Jewel Photo <span className="text-destructive">*</span></Label>
                      <div className="flex items-center gap-3">
                        <label className={`flex items-center gap-1.5 cursor-pointer border rounded px-3 py-1.5 text-xs font-medium transition-colors ${item.photo ? "border-success text-success hover:bg-success/10" : "border-destructive text-destructive hover:bg-destructive/10"}`}>
                          <Camera className="h-3.5 w-3.5" />
                          {item.photo ? "Change Photo" : "Upload Photo *"}
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handleGoldItemPhoto(item.localId, e)} />
                        </label>
                        {item.photo ? (
                          <img src={item.photo} alt="jewel" className="h-14 w-14 object-cover rounded border-2 border-success" />
                        ) : (
                          <div className="h-14 w-14 bg-destructive/10 rounded border-2 border-dashed border-destructive/30 flex items-center justify-center">
                            <Camera className="h-5 w-5 text-destructive/40" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <DialogFooter>
                <Button type="submit" disabled={create.isPending} className="gradient-gold text-gold-foreground">
                  {create.isPending ? "Creating…" : "Create Application"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* ── View / Detail Dialog ── */}
      <Dialog open={!!viewApp} onOpenChange={(o) => { if (!o) setViewApp(null); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {viewApp && (() => {
            const customer = viewApp.customers;
            const canDownload = ["active", "approved"].includes(viewApp.status);
            return (
              <>
                <DialogHeader>
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <DialogTitle>Application Details</DialogTitle>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="font-mono text-sm text-muted-foreground">{viewApp.application_no}</span>
                        <Badge variant="outline" className={statusColor[viewApp.status] ?? ""}>{viewApp.status}</Badge>
                        {viewApp.loan_no && <span className="font-mono text-sm font-semibold text-success">{viewApp.loan_no}</span>}
                      </div>
                    </div>
                    {canDownload && (
                      <Button
                        className="gradient-gold text-gold-foreground"
                        size="sm"
                        onClick={() => printSanctionLetter(viewApp, viewGoldItems ?? []).catch((e: Error) => toast.error(e.message))}
                      >
                        <Download className="h-4 w-4 mr-1" /> Download Sanction Letter
                      </Button>
                    )}
                  </div>
                </DialogHeader>

                {/* Customer */}
                <div className="border rounded-lg p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Customer</h3>
                  <div className="flex gap-4 items-start">
                    {customer?.photo_url ? (
                      <img src={customer.photo_url} alt="Customer" className="w-20 h-24 object-cover rounded border-2 border-primary/30 flex-shrink-0 shadow" />
                    ) : (
                      <div className="w-20 h-24 bg-destructive/10 rounded border-2 border-dashed border-destructive/30 flex flex-col items-center justify-center gap-1 text-xs text-destructive flex-shrink-0">
                        <AlertCircle className="h-5 w-5" />
                        <span className="text-center leading-tight">No Photo</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm flex-1">
                      <div><span className="text-muted-foreground">Name: </span><strong>{customer?.full_name}</strong></div>
                      <div><span className="text-muted-foreground">Code: </span>{customer?.customer_code}</div>
                      <div><span className="text-muted-foreground">Mobile: </span>{customer?.mobile}</div>
                      <div><span className="text-muted-foreground">Alt: </span>{customer?.alt_mobile ?? "—"}</div>
                      <div><span className="text-muted-foreground">Aadhaar: </span>{customer?.aadhaar ?? "—"}</div>
                      <div><span className="text-muted-foreground">PAN: </span>{customer?.pan ?? "—"}</div>
                      <div className="sm:col-span-2">
                        <span className="text-muted-foreground">Address: </span>
                        {[customer?.address, customer?.city, customer?.district, customer?.state].filter(Boolean).join(", ") || "—"}
                      </div>
                    </div>
                  </div>
                  {canDownload && !customer?.photo_url && (
                    <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                      <AlertCircle className="h-3.5 w-3.5" /> Customer photo is required to download the sanction letter
                    </p>
                  )}
                </div>

                {/* Loan Details */}
                <div className="border rounded-lg p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Loan Details</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1.5 text-sm">
                    <div><span className="text-muted-foreground">Amount: </span><strong className="text-lg">{formatINR(Number(viewApp.loan_amount))}</strong></div>
                    <div><span className="text-muted-foreground">Interest: </span>{viewApp.interest_rate}% p.a.</div>
                    <div><span className="text-muted-foreground">Tenure: </span>{viewApp.tenure_months} months</div>
                    <div><span className="text-muted-foreground">Processing Fee: </span>{formatINR(Number(viewApp.processing_fee))}</div>
                    <div><span className="text-muted-foreground">Appraiser Fee: </span>{formatINR(Number(viewApp.appraiser_fee))}</div>
                    <div><span className="text-muted-foreground">Payment: </span>{viewApp.emi_type ?? "—"}</div>
                    <div><span className="text-muted-foreground">Loan Date: </span>{fmtDate(viewApp.loan_date)}</div>
                    <div><span className="text-muted-foreground">Maturity: </span>{viewApp.maturity_date ? fmtDate(viewApp.maturity_date) : "—"}</div>
                    <div><span className="text-muted-foreground">Outstanding: </span><strong>{formatINR(Number(viewApp.outstanding ?? viewApp.loan_amount))}</strong></div>
                    <div><span className="text-muted-foreground">Gross Wt: </span>{viewApp.total_gross_weight ?? 0}g</div>
                    <div><span className="text-muted-foreground">Net Wt: </span>{viewApp.total_net_weight ?? 0}g</div>
                  </div>
                </div>

                {/* Gold Items */}
                {(viewGoldItems?.length ?? 0) > 0 && (
                  <div className="border rounded-lg p-4 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Gold Items Pledged</h3>
                    <div className="space-y-2">
                      {viewGoldItems?.map((item, idx) => {
                        const photos = item.photos as string[] | null;
                        return (
                          <div key={item.id} className="flex gap-3 items-start border rounded-lg p-3 bg-muted/20">
                            {photos?.[0] ? (
                              <img src={photos[0]} alt="jewel" className="w-16 h-16 object-cover rounded border-2 border-primary/30 flex-shrink-0 shadow-sm" />
                            ) : (
                              <div className="w-16 h-16 bg-muted rounded border-2 border-dashed flex items-center justify-center flex-shrink-0">
                                <Camera className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            <div className="text-sm flex-1">
                              <div className="font-semibold">{idx + 1}. {item.ornament_type}</div>
                              {item.description && <div className="text-muted-foreground text-xs mt-0.5">{item.description}</div>}
                              <div className="flex flex-wrap gap-4 mt-1.5 text-xs">
                                <span className="text-muted-foreground">Qty: <strong className="text-foreground">{item.quantity}</strong></span>
                                <span className="text-muted-foreground">Gross: <strong className="text-foreground">{item.gross_weight}g</strong></span>
                                <span className="text-muted-foreground">Net: <strong className="text-foreground">{item.net_weight}g</strong></span>
                                {item.purity && <span className="text-muted-foreground">Purity: <strong className="text-foreground">{item.purity}KT</strong></span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Admin Actions */}
                {isAdmin && viewApp.status === "pending" && (
                  <div className="flex gap-2 justify-end border-t pt-3">
                    <Button variant="outline" onClick={() => reject.mutate(viewApp.id)} disabled={reject.isPending}>
                      <X className="h-4 w-4 mr-1 text-destructive" /> Reject
                    </Button>
                    <Button className="gradient-gold text-gold-foreground" onClick={() => approve.mutate(viewApp.id)} disabled={approve.isPending}>
                      <Check className="h-4 w-4 mr-1" /> Approve
                    </Button>
                  </div>
                )}
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ── Applications Table / Cards ── */}
      <Card className="shadow-card">
        <CardContent className="p-0">
          {/* Desktop table */}
          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>App No</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="hidden md:table-cell">Interest</TableHead>
                  <TableHead className="hidden lg:table-cell">Loan Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Loan No</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground">Loading…</TableCell></TableRow>
                )}
                {!isLoading && (apps?.length ?? 0) === 0 && (
                  <TableRow><TableCell colSpan={8} className="text-center py-12 text-muted-foreground">No applications yet.</TableCell></TableRow>
                )}
                {apps?.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-mono text-xs">{a.application_no}</TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {a.customers?.photo_url
                          ? <img src={a.customers.photo_url} className="w-7 h-7 rounded-full object-cover border flex-shrink-0" alt="" />
                          : <div className="w-7 h-7 rounded-full bg-muted border flex-shrink-0" />}
                        <div>
                          {a.customers?.full_name}
                          <div className="text-xs text-muted-foreground">{a.customers?.mobile}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-semibold">{formatINR(Number(a.loan_amount))}</TableCell>
                    <TableCell className="hidden md:table-cell">{a.interest_rate}%</TableCell>
                    <TableCell className="hidden lg:table-cell">{fmtDate(a.loan_date)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColor[a.status] ?? ""}>{a.status}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{a.loan_no ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" title="View details" onClick={() => setViewApp(a)}>
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        {isAdmin && a.status === "pending" && (
                          <>
                            <Button size="sm" variant="outline" title="Approve" onClick={() => approve.mutate(a.id)} disabled={approve.isPending}>
                              <Check className="h-3.5 w-3.5 text-success" />
                            </Button>
                            <Button size="sm" variant="outline" title="Reject" onClick={() => reject.mutate(a.id)} disabled={reject.isPending}>
                              <X className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </>
                        )}
                        {["active", "approved"].includes(a.status) && (
                          <Button
                            size="sm" variant="ghost" title="Download document"
                            onClick={() => printSanctionLetter(a, []).catch((err: Error) => toast.error(err.message))}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile card list */}
          <div className="sm:hidden">
            {isLoading && <div className="py-12 text-center text-muted-foreground text-sm">Loading…</div>}
            {!isLoading && (apps?.length ?? 0) === 0 && (
              <div className="py-12 text-center text-muted-foreground text-sm">No applications yet.</div>
            )}
            <div className="divide-y">
              {apps?.map((a) => (
                <div key={a.id} className="flex items-start gap-3 px-4 py-3">
                  {a.customers?.photo_url
                    ? <img src={a.customers.photo_url} className="w-11 h-11 rounded-full object-cover border shrink-0 mt-0.5" alt="" />
                    : <div className="w-11 h-11 rounded-full bg-muted border shrink-0 mt-0.5" />}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm truncate">{a.customers?.full_name}</span>
                      <Badge variant="outline" className={`${statusColor[a.status] ?? ""} shrink-0 text-[10px]`}>{a.status}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-mono">{a.application_no}</span>
                      <span className="font-bold text-foreground text-sm">{formatINR(Number(a.loan_amount))}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        className="text-xs font-medium py-1 px-2.5 rounded-md border border-border hover:bg-muted transition-colors"
                        onClick={() => setViewApp(a)}
                      >
                        View
                      </button>
                      {isAdmin && a.status === "pending" && (
                        <>
                          <button
                            className="text-xs font-medium py-1 px-2.5 rounded-md border border-success/40 text-success hover:bg-success/10 transition-colors"
                            onClick={() => approve.mutate(a.id)}
                            disabled={approve.isPending}
                          >
                            Approve
                          </button>
                          <button
                            className="text-xs font-medium py-1 px-2.5 rounded-md border border-destructive/40 text-destructive hover:bg-destructive/10 transition-colors"
                            onClick={() => reject.mutate(a.id)}
                            disabled={reject.isPending}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {["active", "approved"].includes(a.status) && (
                        <button
                          className="text-xs font-medium py-1 px-2.5 rounded-md border border-border hover:bg-muted transition-colors flex items-center gap-1"
                          onClick={() => printSanctionLetter(a, []).catch((err: Error) => toast.error(err.message))}
                        >
                          <Download className="h-3 w-3" /> Letter
                        </button>
                      )}
                    </div>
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
