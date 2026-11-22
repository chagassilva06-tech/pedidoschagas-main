import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff, PackageCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar — Gestão de Pedidos" },
      { name: "description", content: "Acesse o painel de gestão de pedidos de compra." },
      { property: "og:title", content: "Entrar — Gestão de Pedidos" },
      { property: "og:description", content: "Acesse o painel de gestão de pedidos de compra." },
    ],
  }),
  component: Login,
});

function Login() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyGoogle, setBusyGoogle] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        nav({ to: "/dashboard" });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Conta criada. Confirme seu e-mail para entrar.");
        setMode("in");
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error("Informe seu e-mail para recuperar a senha.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) throw error;
      toast.success("Enviamos um link de recuperação para o seu e-mail.");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    setBusyGoogle(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });
      if (error) throw error;
    } catch (err) {
      toast.error((err as Error).message);
      setBusyGoogle(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background px-4 py-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.35)] ring-1 ring-border/60 sm:p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md">
            <PackageCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Gestão de Pedidos</h1>
            <p className="text-xs text-muted-foreground">{mode === "in" ? "Entre com sua conta" : "Criar conta"}</p>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-3.5" autoComplete="on">
          <div className="space-y-1.5">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw">Senha</Label>
            <div className="relative">
              <Input
                id="pw"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "in" ? "current-password" : "new-password"}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {mode === "in" && (
            <div className="flex justify-end">
              <button
                type="button"
                className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                onClick={forgotPassword}
                disabled={busy}
              >
                Esqueci minha senha
              </button>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={busy || busyGoogle}>
            {mode === "in" ? "Entrar" : "Criar conta"}
          </Button>
        </form>
        {mode === "in" && (
          <>
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">ou</span>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full disabled:opacity-100"
              onClick={signInWithGoogle}
              disabled={busy || busyGoogle}
            >
              {busyGoogle ? "Abrindo Google…" : "Acessar com Google"}
            </Button>
          </>
        )}
        <button
          className="mt-3 w-full text-center text-sm text-muted-foreground hover:text-primary"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          type="button"
        >
          {mode === "in" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
        </button>
      </div>
      <p className="mt-6 text-xs text-muted-foreground">Desenvolvido por Francisco Chagas</p>
    </div>
  );
}
