import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Moon, Sun, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/OrderBits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTheme } from "@/lib/theme";
import { Confirm } from "@/components/ImportHistory";

export const Route = createFileRoute("/_app/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Gestão de Pedidos" },
      { name: "description", content: "Configurações da gestão de pedidos de compra." },
      { property: "og:title", content: "Configurações — Gestão de Pedidos" },
      { property: "og:description", content: "Configurações da gestão de pedidos de compra." },
    ],
  }),
  component: Configuracoes,
});

const BUYERS_LIST_KEY = "gp_custom_buyers";
const ANALYSTS_LIST_KEY = "gp_custom_analysts";
const DEFAULT_BUYER_OPTIONS = ["Comprador 1", "Comprador 2", "Comprador 3", "Francisco Chagas", "Analista de Compras"];
const DEFAULT_ANALYST_OPTIONS = ["Analista 1", "Analista 2", "Analista de Compras", "Coordenador"];

function readList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeList(key: string, list: string[]) {
  localStorage.setItem(key, JSON.stringify(list));
}

async function fetchBuyers() {
  const m = new Map<string, number>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("orders").select("comprador").not("comprador", "is", null).range(from, from + 999);
    if (error) throw error;
    (data ?? []).forEach((o) => o.comprador && m.set(o.comprador, (m.get(o.comprador) ?? 0) + 1));
    if (!data || data.length < 1000) break;
  }
  return [...m.entries()].map(([nome, itens]) => ({ nome, itens })).sort((a, b) => a.nome.localeCompare(b.nome));
}

function Configuracoes() {
  const qc = useQueryClient();
  const { theme, toggle } = useTheme();
  const { data = [], isLoading } = useQuery({ queryKey: ["orders", "buyers"], queryFn: fetchBuyers });

  const [buyerChoice, setBuyerChoice] = useState("");
  const [buyerCustom, setBuyerCustom] = useState("");
  const [analystChoice, setAnalystChoice] = useState("");
  const [analystCustom, setAnalystCustom] = useState("");
  const [customBuyers, setCustomBuyers] = useState<string[]>([]);
  const [customAnalysts, setCustomAnalysts] = useState<string[]>([]);

  useEffect(() => {
    setCustomBuyers(readList(BUYERS_LIST_KEY));
    setCustomAnalysts(readList(ANALYSTS_LIST_KEY));
  }, []);

  const buyerOptions = useMemo(() => {
    const set = new Set([...DEFAULT_BUYER_OPTIONS, ...customBuyers]);
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [customBuyers]);

  const analystOptions = useMemo(() => {
    const set = new Set([...DEFAULT_ANALYST_OPTIONS, ...customAnalysts]);
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [customAnalysts]);

  const remove = async (nome: string) => {
    if (!confirm(`Excluir o comprador "${nome}"? O nome será removido dos pedidos.`)) return;
    const { error } = await supabase.from("orders").update({ comprador: null }).eq("comprador", nome);
    if (error) { toast.error(error.message); return; }
    toast.success("Comprador excluído");
    qc.invalidateQueries({ queryKey: ["orders"] });
  };

  const addBuyer = () => {
    const name = (buyerCustom.trim() || buyerChoice).trim();
    if (!name) {
      toast.error("Selecione ou digite um nome para o comprador.");
      return;
    }
    if (data.some((b) => b.nome.toLowerCase() === name.toLowerCase()) || customBuyers.some((b) => b.toLowerCase() === name.toLowerCase())) {
      toast.error("Esse comprador já está na lista.");
      return;
    }
    const next = [...customBuyers, name];
    setCustomBuyers(next);
    writeList(BUYERS_LIST_KEY, next);
    setBuyerChoice("");
    setBuyerCustom("");
    toast.success(`Comprador "${name}" adicionado à lista disponível.`);
  };

  const addAnalyst = () => {
    const name = (analystCustom.trim() || analystChoice).trim();
    if (!name) {
      toast.error("Selecione ou digite um nome para o analista.");
      return;
    }
    if (customAnalysts.some((a) => a.toLowerCase() === name.toLowerCase())) {
      toast.error("Esse analista já está na lista.");
      return;
    }
    const next = [...customAnalysts, name];
    setCustomAnalysts(next);
    writeList(ANALYSTS_LIST_KEY, next);
    setAnalystChoice("");
    setAnalystCustom("");
    toast.success(`Analista "${name}" adicionado à lista disponível.`);
  };

  const removeCustomBuyer = (name: string) => {
    const next = customBuyers.filter((b) => b !== name);
    setCustomBuyers(next);
    writeList(BUYERS_LIST_KEY, next);
    toast.success("Comprador removido da lista disponível.");
  };

  const removeCustomAnalyst = (name: string) => {
    const next = customAnalysts.filter((a) => a !== name);
    setCustomAnalysts(next);
    writeList(ANALYSTS_LIST_KEY, next);
    toast.success("Analista removido da lista disponível.");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Configurações" subtitle="Preferências da interface e cadastros via lista disponível (compradores e analistas)." />
      <section className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 font-medium"><Sun className="h-4 w-4 text-primary" />Aparência da interface</div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-sm">Modo atual: <b>{theme === "dark" ? "Escuro" : "Claro"}</b></p>
            <p className="text-xs text-muted-foreground">Alterna entre o tema claro e o tema escuro em todo o sistema.</p>
          </div>
          <Button variant="outline" onClick={toggle} aria-label="Alternar modo claro/escuro">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === "dark" ? "Mudar para modo claro" : "Mudar para modo escuro"}
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border p-4 font-medium"><UserPlus className="h-4 w-4 text-primary" />Cadastrar (lista disponível)</div>
        <div className="grid gap-6 p-4 md:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm font-medium">Comprador</p>
            <div className="space-y-2">
              <Label htmlFor="buyer-select">Escolher da lista</Label>
              <Select value={buyerChoice} onValueChange={setBuyerChoice}>
                <SelectTrigger id="buyer-select"><SelectValue placeholder="Selecione um comprador" /></SelectTrigger>
                <SelectContent>
                  {buyerOptions.map((name) => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="buyer-custom">Ou digitar nome</Label>
              <Input id="buyer-custom" value={buyerCustom} onChange={(e) => setBuyerCustom(e.target.value)} placeholder="Nome do comprador" />
            </div>
            <Button type="button" onClick={addBuyer}><UserPlus className="h-4 w-4" />Adicionar comprador</Button>
            {customBuyers.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Adicionados manualmente:</p>
                <ul className="space-y-1">
                  {customBuyers.map((name) => (
                    <li key={name} className="flex items-center justify-between gap-2 text-sm">
                      <span>{name}</span>
                      <Button variant="ghost" size="sm" onClick={() => removeCustomBuyer(name)} aria-label={`Remover ${name}`}>Remover</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium">Analista</p>
            <div className="space-y-2">
              <Label htmlFor="analyst-select">Escolher da lista</Label>
              <Select value={analystChoice} onValueChange={setAnalystChoice}>
                <SelectTrigger id="analyst-select"><SelectValue placeholder="Selecione um analista" /></SelectTrigger>
                <SelectContent>
                  {analystOptions.map((name) => (
                    <SelectItem key={name} value={name}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="analyst-custom">Ou digitar nome</Label>
              <Input id="analyst-custom" value={analystCustom} onChange={(e) => setAnalystCustom(e.target.value)} placeholder="Nome do analista" />
            </div>
            <Button type="button" onClick={addAnalyst}><UserPlus className="h-4 w-4" />Adicionar analista</Button>
            {customAnalysts.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Adicionados manualmente:</p>
                <ul className="space-y-1">
                  {customAnalysts.map((name) => (
                    <li key={name} className="flex items-center justify-between gap-2 text-sm">
                      <span>{name}</span>
                      <Button variant="ghost" size="sm" onClick={() => removeCustomAnalyst(name)} aria-label={`Remover ${name}`}>Remover</Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border p-4 font-medium"><Users className="h-4 w-4 text-primary" />Compradores cadastrados ({data.length})</div>
        {isLoading ? <p className="p-4 text-sm text-muted-foreground">Carregando…</p> : data.length === 0 ? <p className="p-4 text-sm text-muted-foreground">Nenhum comprador cadastrado.</p> : (
          <ul className="divide-y divide-border">
            {data.map((b) => (
              <li key={b.nome} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span>{b.nome} <span className="text-muted-foreground">· {b.itens} itens</span></span>
                <Confirm title={`Excluir o comprador "${b.nome}"?`} desc="O nome será removido de todos os pedidos." okLabel="Excluir" onOk={() => remove(b.nome)}>
                  <Button variant="ghost" size="sm" aria-label={`Excluir ${b.nome}`}><Trash2 className="h-4 w-4 text-destructive" />Excluir</Button>
                </Confirm>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
