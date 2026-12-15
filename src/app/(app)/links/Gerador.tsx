"use client";

import { useState } from "react";
import { FINALIDADE } from "@/lib/formato";
import { criarClienteNavegador } from "@/lib/supabase/browser";

export type InfoOferta = {
  codigo: string;
  oferta_nome: string | null;
  finalidade: string;
  produto: string;
  produto_tipo: string;
} | null;
export type LinkOficial = { id: number; nome: string; url: string; ativo: boolean; ordem: number; oferta: InfoOferta };
export type Vendedor = { id: string; nome: string; sck: string };

const COR: Record<string, string> = {
  nova_compra: "bg-emerald-100 text-emerald-800",
  renovacao: "bg-sky-100 text-sky-800",
  ingresso: "bg-violet-100 text-violet-800",
  a_classificar: "bg-red-100 text-red-800",
};

/** Acrescenta o SCK do vendedor ao link de checkout. */
function comSck(url: string, sck: string) {
  const u = new URL(url);
  u.searchParams.delete("src");
  u.searchParams.set("sck", sck);
  return u.toString();
}

function Selo({ info }: { info: InfoOferta }) {
  if (!info) return <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-600">oferta não encontrada</span>;
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR[info.finalidade] ?? "bg-stone-200 text-stone-700"}`}>
      {FINALIDADE[info.finalidade] ?? info.finalidade}
    </span>
  );
}

function BotaoCopiar({ texto }: { texto: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(texto);
        setOk(true);
        setTimeout(() => setOk(false), 2000);
      }}
      className="shrink-0 rounded-lg bg-green-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-900"
    >
      {ok ? "Copiado ✓" : "Copiar link"}
    </button>
  );
}

export function Gerador({ vendedores, links }: { vendedores: Vendedor[]; links: LinkOficial[] }) {
  const [sck, setSck] = useState(vendedores.length === 1 ? vendedores[0].sck : "");
  const [colado, setColado] = useState("");
  const [avulso, setAvulso] = useState<{ url: string; info: InfoOferta; oferta: string | null } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [analisando, setAnalisando] = useState(false);
  const ativos = links.filter((l) => l.ativo);

  async function analisar() {
    setErro(null);
    setAvulso(null);
    if (!colado.trim()) return;
    setAnalisando(true);
    const { data, error } = await criarClienteNavegador().schema("gerenciador").rpc("link_analisar", { p_url: colado });
    setAnalisando(false);
    if (error) setErro(error.message);
    else setAvulso(data as { url: string; info: InfoOferta; oferta: string | null });
  }

  if (vendedores.length === 0) {
    return (
      <p className="mt-4 rounded-xl border border-dashed border-black/15 p-6 text-center text-sm text-black/60">
        Seu usuário não está ligado a um vendedor com código SCK. Fale com o administrador.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-6">
      {vendedores.length > 1 ? (
        <label className="block max-w-sm">
          <span className="block text-sm font-medium text-black/70">Vendedor</span>
          <select
            value={sck}
            onChange={(e) => setSck(e.target.value)}
            className="mt-1 w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm"
          >
            <option value="">Escolher vendedor…</option>
            {vendedores.map((v) => (
              <option key={v.id} value={v.sck}>
                {v.nome} ({v.sck})
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="text-sm text-black/60">
          Seu código: <span className="font-mono font-medium text-black">{sck}</span>
        </p>
      )}

      <section>
        <h2 className="text-lg font-semibold">Links oficiais</h2>
        {ativos.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-black/15 p-4 text-sm text-black/50">
            Nenhum link oficial cadastrado ainda. Use o link avulso abaixo.
          </p>
        ) : (
          <div className="mt-2 grid gap-2">
            {ativos.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-black/10 bg-white p-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {l.nome} <Selo info={l.oferta} />
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs text-black/50">
                    {sck ? comSck(l.url, sck) : l.url}
                  </p>
                </div>
                {sck ? <BotaoCopiar texto={comSck(l.url, sck)} /> : <span className="text-xs text-black/40">escolha o vendedor</span>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-semibold">Link avulso</h2>
        <p className="mt-1 text-sm text-black/60">Cole um link de checkout da Hotmart. O sistema mostra qual oferta é e acrescenta o código.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            value={colado}
            onChange={(e) => setColado(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && analisar()}
            placeholder="https://pay.hotmart.com/...?off=..."
            className="min-w-0 flex-1 rounded-lg border border-black/15 bg-white px-2.5 py-1.5 font-mono text-sm"
          />
          <button
            type="button"
            onClick={analisar}
            disabled={analisando}
            className="rounded-lg border border-green-800 px-3 py-1.5 text-sm font-medium text-green-900 hover:bg-green-50 disabled:opacity-50"
          >
            {analisando ? "Lendo…" : "Gerar"}
          </button>
        </div>
        {erro && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">{erro}</p>}
        {avulso && (
          <div className="mt-3 rounded-xl border border-black/10 bg-white p-3">
            {avulso.info ? (
              <p className="text-sm">
                {avulso.info.produto} · oferta <span className="font-mono">{avulso.info.codigo}</span>
                {avulso.info.oferta_nome ? ` (${avulso.info.oferta_nome})` : ""} <Selo info={avulso.info} />
              </p>
            ) : (
              <p className="text-sm text-amber-800">
                {avulso.oferta
                  ? `A oferta ${avulso.oferta} ainda não aparece no sistema (aparece depois da primeira venda). Confira se o link está certo.`
                  : "O link não tem oferta (?off=…). Confira se é o link certo."}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="min-w-0 flex-1 truncate font-mono text-xs text-black/60">{sck ? comSck(avulso.url, sck) : avulso.url}</p>
              {sck ? <BotaoCopiar texto={comSck(avulso.url, sck)} /> : <span className="text-xs text-black/40">escolha o vendedor</span>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
