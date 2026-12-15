import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import {
  FINALIDADE,
  FORMA_PAGAMENTO,
  STATUS_VENDA,
  formatarData,
  formatarDocumento,
  formatarMoeda,
} from "@/lib/formato";

type Filtros = {
  busca?: string;
  /** situações escolhidas separadas por vírgula; vazio = todas */
  status?: string;
  /** "1" quando o formulário já foi enviado (sem ele vale o padrão aprovada+completa) */
  f?: string;
  produto?: string;
  vendedora?: string;
  finalidade?: string;
  de?: string;
  ate?: string;
  pagina?: string;
};

type Venda = {
  transacao: string;
  transacao_hotmart: string | null;
  tipo_venda: "unica" | "recorrente";
  data: string | null;
  status: string;
  produto: string | null;
  oferta: string | null;
  finalidade: string;
  vendedora: string | null;
  sck: string | null;
  fonte: string;
  forma_pagamento: string | null;
  parcelas_total: number | null;
  parcelas_pagas: number | null;
  parcelas_atrasadas: number | null;
  receita: number | null;
  cupom: string | null;
  dados_completos: boolean;
  cliente: { nome: string | null; email: string | null; documento: string | null; telefone: string | null };
};

type Resultado = { total: number; receita_total: number; pagina: number; limite: number; itens: Venda[] };
type Opcoes = {
  produtos: { id: number; nome: string }[] | null;
  vendedoras: { id: string; nome: string; status: string }[] | null;
};

const LIMITE = 50;
const STATUS_PADRAO = "aprovada,completa";

/** Situações escolhidas: vêm repetidas (?status=a&status=b) ou juntas (?status=a,b). */
function situacoes(v: string | string[] | undefined, enviado: boolean) {
  const lista = (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(",")).filter((x) => x in STATUS_VENDA);
  if (!enviado && lista.length === 0) return STATUS_PADRAO;
  return lista.join(",") || undefined;
}

function texto(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() !== "" ? s.trim() : undefined;
}

export default function PaginaVendas({ searchParams }: PageProps<"/vendas">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
      <h1 className="text-2xl font-semibold">Vendas</h1>
      <Suspense fallback={<p className="mt-6 text-sm text-black/60">Carregando vendas…</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/vendas">["searchParams"] }) {
  const sp = await searchParams;
  const f: Filtros = {
    busca: texto(sp.busca),
    status: situacoes(sp.status, texto(sp.f) === "1"),
    f: "1",
    produto: texto(sp.produto),
    vendedora: texto(sp.vendedora),
    finalidade: texto(sp.finalidade),
    de: texto(sp.de),
    ate: texto(sp.ate),
    pagina: texto(sp.pagina),
  };
  const pagina = Math.max(1, Number(f.pagina) || 1);

  const supabase = await criarClienteServidor();
  const api = supabase.schema("gerenciador");
  const [lista, opcoes] = await Promise.all([
    api.rpc("vendas_listar", {
      p_busca: f.busca ?? null,
      p_status: f.status ?? null,
      p_produto: f.produto ? Number(f.produto) : null,
      p_vendedora: f.vendedora ?? null,
      p_finalidade: f.finalidade ?? null,
      p_de: f.de ?? null,
      p_ate: f.ate ?? null,
      p_limite: LIMITE,
      p_pagina: pagina,
    }),
    api.rpc("vendas_opcoes"),
  ]);

  if (lista.error) {
    return <p className="mt-6 text-red-700">Não foi possível carregar as vendas: {lista.error.message}</p>;
  }
  const r = lista.data as Resultado;
  const o = (opcoes.data ?? { produtos: [], vendedoras: [] }) as Opcoes;
  const totalPaginas = Math.max(1, Math.ceil(r.total / LIMITE));

  return (
    <>
      <FormFiltros f={f} o={o} />

      <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-black/70">
        <span>
          <strong className="text-black">{r.total.toLocaleString("pt-BR")}</strong> vendas
        </span>
        <span>
          Receita das aprovadas: <strong className="text-black">{formatarMoeda(r.receita_total)}</strong>
        </span>
        {f.busca && /^[\d.\-/\s]+$/.test(f.busca) && f.busca.replace(/\D/g, "").length >= 11 && (
          <span className="text-xs text-black/50">Busca por documento registrada na auditoria.</span>
        )}
      </div>

      <div className="mt-3 overflow-x-auto rounded-xl border border-black/10 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-black/50">
            <tr>
              <th className="px-3 py-2 font-medium">Data</th>
              <th className="px-3 py-2 font-medium">Cliente</th>
              <th className="px-3 py-2 font-medium">Produto</th>
              <th className="px-3 py-2 font-medium">Vendedor</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Pagamento</th>
              <th className="px-3 py-2 text-right font-medium">Receita</th>
            </tr>
          </thead>
          <tbody>
            {r.itens.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-black/50">
                  Nenhuma venda encontrada com esses filtros.
                </td>
              </tr>
            )}
            {r.itens.map((v) => (
              <LinhaVenda key={v.transacao} v={v} />
            ))}
          </tbody>
        </table>
      </div>

      <Paginacao f={f} pagina={pagina} totalPaginas={totalPaginas} />
    </>
  );
}

function LinhaVenda({ v }: { v: Venda }) {
  const st = STATUS_VENDA[v.status] ?? { rotulo: v.status, cor: "bg-stone-200 text-stone-700" };
  const doc = v.dados_completos ? formatarDocumento(v.cliente.documento) : v.cliente.documento;
  return (
    <tr className="border-b border-black/5 align-top last:border-0 hover:bg-black/[0.02]">
      <td className="whitespace-nowrap px-3 py-2">
        <div>{formatarData(v.data)}</div>
        <Link href={`/vendas/${encodeURIComponent(v.transacao)}`} className="font-mono text-xs text-black/40 hover:underline">
          {v.transacao_hotmart ?? v.transacao}
        </Link>
      </td>
      <td className="px-3 py-2">
        <Link href={`/vendas/${encodeURIComponent(v.transacao)}`} className="font-medium text-marca-texto hover:underline">
          {v.cliente.nome ?? "—"}
        </Link>
        <div className="text-xs text-black/50">
          {[v.cliente.email, doc, v.cliente.telefone].filter(Boolean).join(" · ")}
        </div>
      </td>
      <td className="px-3 py-2">
        <div>{v.produto ?? "—"}</div>
        <div className="text-xs text-black/50">
          {[FINALIDADE[v.finalidade] ?? v.finalidade, v.oferta, v.cupom && `cupom ${v.cupom}`]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </td>
      <td className="px-3 py-2">
        <div>{v.vendedora ?? <span className="text-black/40">—</span>}</div>
        {v.sck && <div className="text-xs text-black/40">{v.sck}</div>}
      </td>
      <td className="px-3 py-2">
        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.cor}`}>{st.rotulo}</span>
        {v.fonte !== "webhook" && (
          <div className="mt-1 text-xs text-black/40">
            {v.fonte === "plataforma_antiga" ? "plataforma antiga" : "histórico planilha"}
          </div>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-2">
        <div>{v.forma_pagamento ? (FORMA_PAGAMENTO[v.forma_pagamento] ?? v.forma_pagamento) : "—"}</div>
        <div className="text-xs text-black/50">
          {v.tipo_venda === "recorrente"
            ? `${v.parcelas_pagas ?? 0}/${v.parcelas_total ?? "?"} parcelas pagas`
            : v.parcelas_total && v.parcelas_total > 1
              ? `${v.parcelas_total}x no cartão`
              : null}
        </div>
        {!!v.parcelas_atrasadas && (
          <div className="text-xs font-medium text-red-700">{v.parcelas_atrasadas} em atraso</div>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatarMoeda(v.receita)}</td>
    </tr>
  );
}

function FormFiltros({ f, o }: { f: Filtros; o: Opcoes }) {
  const campo = "rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm";
  return (
    <form method="get" className="mt-4 grid gap-2 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <input
        name="busca"
        defaultValue={f.busca}
        placeholder="Nome, e-mail, CPF/CNPJ ou transação"
        className={`${campo} sm:col-span-2`}
      />
      <input type="hidden" name="f" value="1" />
      <EscolhaSituacao escolhidas={f.status ? f.status.split(",") : []} campo={campo} />
      <select name="finalidade" defaultValue={f.finalidade ?? ""} className={campo}>
        <option value="">Todas as finalidades</option>
        {Object.entries(FINALIDADE).map(([k, r]) => (
          <option key={k} value={k}>
            {r}
          </option>
        ))}
      </select>
      <select name="produto" defaultValue={f.produto ?? ""} className={campo}>
        <option value="">Todos os produtos</option>
        {(o.produtos ?? []).map((p) => (
          <option key={p.id} value={p.id}>
            {p.nome}
          </option>
        ))}
      </select>
      <select name="vendedora" defaultValue={f.vendedora ?? ""} className={campo}>
        <option value="">Todos os vendedores</option>
        {(o.vendedoras ?? []).map((v) => (
          <option key={v.id} value={v.id}>
            {v.nome}
            {v.status === "desligada" ? " (ex-equipe)" : v.status === "legado" ? " (legado)" : ""}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-sm text-black/60">
        De
        <input type="date" name="de" defaultValue={f.de} className={`${campo} flex-1`} />
      </label>
      <label className="flex items-center gap-2 text-sm text-black/60">
        Até
        <input type="date" name="ate" defaultValue={f.ate} className={`${campo} flex-1`} />
      </label>
      <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
        <button className="rounded-lg bg-marca px-4 py-1.5 text-sm font-medium text-branco hover:bg-marca-forte">
          Filtrar
        </button>
        <Link href="/vendas" className="rounded-lg px-3 py-1.5 text-sm text-black/60 hover:bg-black/5">
          Limpar
        </Link>
      </div>
    </form>
  );
}

function EscolhaSituacao({ escolhidas, campo }: { escolhidas: string[]; campo: string }) {
  const resumo =
    escolhidas.length === 0
      ? "Todas as situações"
      : escolhidas.map((k) => STATUS_VENDA[k]?.rotulo ?? k).join(", ");
  return (
    <details className="group relative">
      <summary className={`${campo} flex cursor-pointer list-none items-center justify-between gap-2`}>
        <span className="truncate">
          <span className="text-black/50">Situação: </span>
          {resumo}
        </span>
        <span className="text-black/40 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="absolute z-20 mt-1 w-full min-w-56 rounded-lg border border-black/15 bg-white p-2 shadow-lg">
        {Object.entries(STATUS_VENDA).map(([k, s]) => (
          <label key={k} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-black/5">
            <input type="checkbox" name="status" value={k} defaultChecked={escolhidas.includes(k)} className="accent-[var(--color-marca)]" />
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.cor}`}>{s.rotulo}</span>
          </label>
        ))}
        <p className="px-2 pt-1 text-xs text-black/40">Nenhuma marcada = todas.</p>
      </div>
    </details>
  );
}

function Paginacao({ f, pagina, totalPaginas }: { f: Filtros; pagina: number; totalPaginas: number }) {
  if (totalPaginas <= 1) return null;
  const link = (p: number) => {
    const q = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => v && k !== "pagina" && q.set(k, v));
    q.set("pagina", String(p));
    return `/vendas?${q.toString()}`;
  };
  const botao = "rounded-lg border border-black/15 bg-white px-3 py-1.5";
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      {pagina > 1 ? (
        <Link href={link(pagina - 1)} className={botao}>
          ← Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="text-black/60">
        Página {pagina} de {totalPaginas.toLocaleString("pt-BR")}
      </span>
      {pagina < totalPaginas ? (
        <Link href={link(pagina + 1)} className={botao}>
          Próxima →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
