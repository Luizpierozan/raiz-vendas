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
  limite?: string;
};

type Venda = {
  tipo: "venda" | "parcela";
  parcela_numero: number | null;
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

type Resultado = {
  total: number;
  total_parcelas: number;
  receita_total: number;
  receita_parcelas: number;
  pagina: number;
  limite: number;
  itens: Venda[];
};
type Opcoes = {
  produtos: { id: number; nome: string }[] | null;
  vendedoras: { id: string; nome: string; status: string }[] | null;
};

const LIMITES = [25, 50, 100];
const STATUS_PADRAO = "aprovada,completa";
/** Finalidades do filtro: as das vendas + os pagamentos de parcela (2ª em diante). */
const FINALIDADES: Record<string, string> = { ...FINALIDADE, parcela: "Pagamento de parcela" };

/** Escolhas múltiplas: vêm repetidas (?x=a&x=b) ou juntas (?x=a,b); `validas` descarta valores estranhos. */
function escolhas(v: string | string[] | undefined, validas?: (x: string) => boolean) {
  const l = (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
  const ok = validas ? l.filter(validas) : l;
  return ok.length ? ok.join(",") : undefined;
}

/** Situações: sem o formulário ter sido enviado, abre com aprovadas e completas. */
function situacoes(v: string | string[] | undefined, enviado: boolean) {
  const l = escolhas(v, (x) => x in STATUS_VENDA);
  return !enviado && !l ? STATUS_PADRAO : l;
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
    produto: escolhas(sp.produto, (x) => /^\d+$/.test(x)),
    vendedora: escolhas(sp.vendedora, (x) => /^[0-9a-f-]{36}$/i.test(x)),
    finalidade: escolhas(sp.finalidade, (x) => x in FINALIDADES),
    de: texto(sp.de),
    ate: texto(sp.ate),
    pagina: texto(sp.pagina),
    limite: LIMITES.includes(Number(texto(sp.limite))) ? texto(sp.limite) : undefined,
  };
  const pagina = Math.max(1, Number(f.pagina) || 1);
  const limite = Number(f.limite) || 50;

  const supabase = await criarClienteServidor();
  const api = supabase.schema("gerenciador");
  const [lista, opcoes] = await Promise.all([
    api.rpc("vendas_listar", {
      p_busca: f.busca ?? null,
      p_status: f.status ?? null,
      p_produto: f.produto ?? null,
      p_vendedora: f.vendedora ?? null,
      p_finalidade: f.finalidade ?? null,
      p_de: f.de ?? null,
      p_ate: f.ate ?? null,
      p_limite: limite,
      p_pagina: pagina,
    }),
    api.rpc("vendas_opcoes"),
  ]);

  if (lista.error) {
    return <p className="mt-6 text-red-700">Não foi possível carregar as vendas: {lista.error.message}</p>;
  }
  const r = lista.data as Resultado;
  const o = (opcoes.data ?? { produtos: [], vendedoras: [] }) as Opcoes;
  const totalPaginas = Math.max(1, Math.ceil(r.total / limite));
  const vendas = r.total - r.total_parcelas;

  return (
    <>
      <FormFiltros f={f} o={o} />

      <div className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-black/70">
        <span>
          <strong className="text-black">{vendas.toLocaleString("pt-BR")}</strong> vendas
          {r.total_parcelas > 0 && (
            <>
              {" · "}
              <strong className="text-black">{r.total_parcelas.toLocaleString("pt-BR")}</strong> pagamentos de parcela
            </>
          )}
        </span>
        <span>
          {r.total_parcelas > 0 ? "Receita (aprovadas + parcelas)" : "Receita das aprovadas"}:{" "}
          <strong className="text-black">{formatarMoeda(r.receita_total)}</strong>
          {r.total_parcelas > 0 && vendas > 0 && (
            <span className="text-xs text-black/50"> · parcelas {formatarMoeda(r.receita_parcelas)}</span>
          )}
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
              <LinhaVenda key={`${v.transacao}-${v.parcela_numero ?? 0}`} v={v} />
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
        {v.tipo === "parcela" ? (
          <span className="inline-block rounded-full bg-sky-100 px-2 py-0.5 text-xs font-medium text-sky-800">
            Parcela {v.parcela_numero}/{v.parcelas_total ?? "?"} paga
          </span>
        ) : (
          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.cor}`}>{st.rotulo}</span>
        )}
        {v.fonte !== "webhook" && (
          <div className="mt-1 text-xs text-black/40">
            {v.fonte === "plataforma_antiga" ? "plataforma antiga" : "histórico planilha"}
          </div>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-2">
        <div>{v.forma_pagamento ? (FORMA_PAGAMENTO[v.forma_pagamento] ?? v.forma_pagamento) : "—"}</div>
        <div className="text-xs text-black/50">
          {v.tipo === "parcela"
            ? "pagamento de parcela"
            : v.tipo_venda === "recorrente"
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
  const sep = (v?: string) => (v ? v.split(",") : []);
  return (
    <form method="get" className="mt-4 grid gap-2 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="f" value="1" />
      <input
        name="busca"
        defaultValue={f.busca}
        placeholder="Nome, e-mail, CPF/CNPJ ou transação"
        className={`${campo} sm:col-span-2`}
      />
      <EscolhaMultipla
        nome="status"
        rotulo="Situação"
        vazio="Todas as situações"
        escolhidas={sep(f.status)}
        campo={campo}
        opcoes={Object.entries(STATUS_VENDA).map(([k, s]) => ({ valor: k, rotulo: s.rotulo, cor: s.cor }))}
        nota="Vale para as vendas; parcela listada é sempre paga."
      />
      <EscolhaMultipla
        nome="finalidade"
        rotulo="Finalidade"
        vazio="Todas as finalidades"
        escolhidas={sep(f.finalidade)}
        campo={campo}
        opcoes={Object.entries(FINALIDADES).map(([k, r]) => ({ valor: k, rotulo: r }))}
        nota="“Pagamento de parcela” mostra as parcelas pagas da 2ª em diante, pela data do pagamento."
      />
      <EscolhaMultipla
        nome="produto"
        rotulo="Produto"
        vazio="Todos os produtos"
        escolhidas={sep(f.produto)}
        campo={campo}
        opcoes={(o.produtos ?? []).map((p) => ({ valor: String(p.id), rotulo: p.nome }))}
      />
      <EscolhaMultipla
        nome="vendedora"
        rotulo="Vendedor"
        vazio="Todos os vendedores"
        escolhidas={sep(f.vendedora)}
        campo={campo}
        opcoes={(o.vendedoras ?? []).map((v) => ({
          valor: v.id,
          rotulo: v.nome + (v.status === "desligada" ? " (ex-equipe)" : v.status === "legado" ? " (legado)" : ""),
        }))}
      />
      <label className="flex items-center gap-2 text-sm text-black/60">
        De
        <input type="date" name="de" defaultValue={f.de} className={`${campo} flex-1`} />
      </label>
      <label className="flex items-center gap-2 text-sm text-black/60">
        Até
        <input type="date" name="ate" defaultValue={f.ate} className={`${campo} flex-1`} />
      </label>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
        <button className="rounded-lg bg-marca px-4 py-1.5 text-sm font-medium text-branco hover:bg-marca-forte">
          Filtrar
        </button>
        <Link href="/vendas" className="rounded-lg px-3 py-1.5 text-sm text-black/60 hover:bg-black/5">
          Limpar
        </Link>
        <label className="ml-auto flex items-center gap-2 text-sm text-black/60">
          Mostrar
          <select name="limite" defaultValue={f.limite ?? "50"} className={campo}>
            {LIMITES.map((n) => (
              <option key={n} value={n}>
                {n} por página
              </option>
            ))}
          </select>
        </label>
      </div>
    </form>
  );
}

type Opcao = { valor: string; rotulo: string; cor?: string };

/** Lista suspensa com caixas de marcar; nenhuma marcada = todas. Envia ?nome=a&nome=b. */
function EscolhaMultipla({
  nome,
  rotulo,
  vazio,
  escolhidas,
  opcoes,
  campo,
  nota,
}: {
  nome: string;
  rotulo: string;
  vazio: string;
  escolhidas: string[];
  opcoes: Opcao[];
  campo: string;
  nota?: string;
}) {
  const nomes = opcoes.filter((o) => escolhidas.includes(o.valor)).map((o) => o.rotulo);
  const resumo = nomes.length === 0 ? vazio : nomes.length <= 2 ? nomes.join(", ") : `${nomes.length} escolhidos`;
  return (
    <details className="group relative">
      <summary className={`${campo} flex cursor-pointer list-none items-center justify-between gap-2`}>
        <span className="truncate">
          <span className="text-black/50">{rotulo}: </span>
          {resumo}
        </span>
        <span className="text-black/40 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="absolute z-20 mt-1 max-h-80 w-full min-w-64 overflow-y-auto rounded-lg border border-black/15 bg-white p-2 shadow-lg">
        {opcoes.map((o) => (
          <label key={o.valor} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-black/5">
            <input
              type="checkbox"
              name={nome}
              value={o.valor}
              defaultChecked={escolhidas.includes(o.valor)}
              className="accent-[var(--color-marca)]"
            />
            {o.cor ? <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${o.cor}`}>{o.rotulo}</span> : o.rotulo}
          </label>
        ))}
        <p className="px-2 pt-1 text-xs text-black/40">Nenhum marcado = todos.{nota ? ` ${nota}` : ""}</p>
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
