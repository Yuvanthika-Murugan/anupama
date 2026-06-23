import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Coins, ShieldCheck, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import anupamaLogo from "@/assets/anupama-logo.jpeg";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "Sign in — Anupama Finance" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, signIn, signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate({ to: "/dashboard" });
  }, [user, navigate]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) toast.error(error);
    else { toast.success("Welcome back"); navigate({ to: "/dashboard" }); }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await signUp(email, password, fullName);
    setBusy(false);
    if (error) toast.error(error);
    else { toast.success("Account created"); navigate({ to: "/dashboard" }); }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="gradient-navy hidden lg:flex flex-col justify-between p-12 text-sidebar-foreground relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,oklch(0.82_0.15_85_/_0.22),transparent_34%),radial-gradient(circle_at_0%_100%,oklch(0.58_0.23_29_/_0.22),transparent_32%)]" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <img
              src={anupamaLogo}
              alt="Anupama Finance"
              className="h-14 w-14 rounded-full object-cover shadow-gold ring-2 ring-gold/70"
            />
            <div>
              <div className="text-xl font-bold">Anupama Finance</div>
              <div className="text-xs uppercase tracking-widest text-gold">Gold Loan Management</div>
            </div>
          </div>
        </div>
        <div className="relative space-y-8">
          <h1 className="text-4xl font-bold leading-tight">
            Run your gold loan business with precision.
          </h1>
          <p className="text-sidebar-foreground/70 max-w-md">
            Customers, applications, active loans, collections, and daybook — all in one secure place.
          </p>
          <div className="grid gap-4 max-w-md">
            {[
              { icon: ShieldCheck, title: "Bank-grade security", desc: "Role-based access, audit trail, encrypted storage." },
              { icon: TrendingUp, title: "Full loan lifecycle", desc: "From application to closure with live status." },
              { icon: Coins, title: "Built for gold", desc: "Track ornaments, weight, purity and photos." },
            ].map((f) => (
              <div key={f.title} className="flex gap-4">
                <div className="h-10 w-10 rounded-lg bg-sidebar-accent flex items-center justify-center shrink-0">
                  <f.icon className="h-5 w-5 text-gold" />
                </div>
                <div>
                  <div className="font-semibold">{f.title}</div>
                  <div className="text-sm text-sidebar-foreground/60">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-sidebar-foreground/40">© {new Date().getFullYear()} Anupama Finance</div>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-3">
            <img src={anupamaLogo} alt="Anupama Finance" className="h-11 w-11 rounded-full object-cover shadow-gold" />
            <div className="font-bold">Anupama Finance</div>
          </div>
          <div>
            <h2 className="text-3xl font-bold">Sign in to your panel</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              The first account to register becomes the Super Admin.
            </p>
          </div>

          <Tabs defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>
            <TabsContent value="signin">
              <form onSubmit={handleSignIn} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@anupama.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" disabled={busy} className="w-full gradient-gold text-gold-foreground hover:opacity-90 font-semibold">
                  {busy ? "Signing in..." : "Sign in"}
                </Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="full">Full name</Label>
                  <Input id="full" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email2">Email</Label>
                  <Input id="email2" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pw2">Password</Label>
                  <Input id="pw2" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <Button type="submit" disabled={busy} className="w-full gradient-gold text-gold-foreground hover:opacity-90 font-semibold">
                  {busy ? "Creating..." : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
