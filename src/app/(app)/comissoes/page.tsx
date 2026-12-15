import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Fechamento } from "./Fechamento";
import {
  FINALIDADE,
  LANCAMENTO,
  STATUS_COMISSAO,
  formatarCompetencia,
  formatarData,
  formatarMoeda,
} from "@/lib/formato";

type Totais = {
  a_pagar: number;
  pago: number;
  em_revisao: number;
  suspenso: number;
  cancelado: number;
  estornos: number;
  lancamentos: number;
};
type LinhaVendedora = Omit<Totais, "suspenso" | "lancamentos"> & {
  id: string;
  nome: string;
  status: string;
  vendas: number;
};
type Resumo = {
  competencia: string;
  papel: "admin" | "gestor" | "vendedora";
  competencias: { competencia: string; total: number | null }[];
  totais: Totais;
  vendedoras: LinhaVendedora[];
  fechamento: { status: string; fechado_em: string | null; pago_em: string | null } | null;
};
type Lancamento = {
  id: number;
  transacao: string;
  transacao_hotmart: string | null;
  lancamento: "comissao" | "estorno" | "correcao_comissao" | "correcao_estorno";
  aprovado_em: string | null;
  venda_status: string;
  finalidade: string;
  produto: string | null;
  oferta: string | null;
  cupom: string | null;
  ingressos: number | null;
  vendedora: string | null;
  regra: string | null;
  calculo: string | null;
  regra_valor: number | null;
  politica: string | null;
  base_calculo: number | null;
  valor: number;
  status: string;
  motivo: string | null;
  receita: number | null;
  cliente: string | null;
  cliente_email: string | null;
};
type Lista = { total: number; soma: number; pagina: number; limite: number; itens: Lancamento[] };

type Filtros = { competencia?: string; vendedora?: string; status?: string; pagina?: string };

const AVISO: Record<string, string> = { fechado: "Mês fechado.", reaberto: "Mês reaberto.", pago: "Pagamento registrado." };

const LIMITE = 100;

function texto(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() !== "" ? s.trim() : undefined;
}

function link(f: Filtros, mudar: Partial<Filtros>) {
  const q = new URLSearchParams();
  Object.entries({ ...f, pagina: undefined, ...mudar }).forEach(([k, v]) => v && q.set(k, v));
  const s = q.toString();
  return s ? `/comissoes?${s}` : "/comissoes";
}

export default function PaginaComissoes({ searchParams }: PageProps<"/comissoes">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando comissões…</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/comissoes">["searchParams"] }) {
  const sp = await searchParams;
  const f: Filtros = {
    competencia: texto(sp.competencia),
    vendedora: texto(sp.vendedora),
    status: texto(sp.status),
    pagina: texto(sp.pagina),
  };
  const pagina = Math.max(1, Number(f.pagina) || 1);
  const api = (await criarClienteServidor()).schema("gerenciador");

  const resumo = await api.rpc("comissoes_resumo", { p_competencia: f.competencia ?? null });
  if (resumo.error) {
    return <p className="text-red-700">Não foi possível carregar as comissões: {resumo.error.message}</p>;
  }
  const r = resumo.data as Resumo;
  f.competencia = r.competencia;

  const lista = await api.rpc("comissoes_listar", {
    p_competencia: r.competencia,
    p_vendedora: f.vendedora ?? null,
    p_status: f.status ?? null,
    p_limite: LIMITE,
    p_pagina: pagina,
  });
  if (lista.error) {
    return <p className="text-red-700">Não foi possível carregar os lançamentos: {lista.error.message}</p>;
  }
  const l = lista.data as Lista;
  const vendedoraSel = r.vendedoras.find((v) => v.id === f.vendedora);
  const ehVendedora = r.papel === "vendedora";
  const aviso = texto(sp.aviso);
  const erro = texto(sp.erro);
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{ehVendedora ? "Minhas comissões" : "Comissões"}</h1>
          <p className="mt-1 text-sm text-black/60">
            Competência <strong className="text-black">{formatarCompetencia(r.competencia)}</strong>
            {" · "}
            <SituacaoFechamento r={r} />
          </p>
        </div>
        <form method="get" className="flex flex-wrap items-center gap-2">
          <select
            name="competencia"
            defaultValue={r.competencia}
            className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm"
          >
            {r.competencias.map((c) => (
              <option key={c.competencia} value={c.competencia}>
                {formatarCompetencia(c.competencia)} — {formatarMoeda(c.total ?? 0)}
              </option>
            ))}
          </select>
          <button className="rounded-lg bg-green-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-900">
            Ver mês
          </button>
        </form>
      </div>

      {aviso && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{AVISO[aviso] ?? aviso}</p>}
      {erro && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Não foi possível: {erro}</p>}
      <Fechamento competencia={r.competencia} hoje={hoje} />

      {vendedoraSel && (
        <p className="mt-4 text-sm text-black/60">
          Mostrando só <strong className="text-black">{vendedoraSel.nome}</strong> ·{" "}
          <Link href={link(f, { vendedora: undefined })} className="hover:underline">
            ver a equipe toda
          </Link>
        </p>
      )}
      <Cartoes t={vendedoraSel ? { ...vendedoraSel, suspenso: 0, lancamentos: 0 } : r.totais} f={f} />

      {!ehVendedora && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Por vendedor</h2>
          <div className="mt-2 overflow-x-auto rounded-xl border border-black/10 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-black/50">
                <tr>
                  <th className="px-3 py-2 font-medium">Vendedor</th>
                  <th className="px-3 py-2 text-right font-medium">Vendas</th>
                  <th className="px-3 py-2 text-right font-medium">A pagar</th>
                  <th className="px-3 py-2 text-right font-medium">Pago</th>
                  <th className="px-3 py-2 text-right font-medium">Estornos</th>
                  <th className="px-3 py-2 text-right font-medium">Cancelado</th>
                  <th className="px-3 py-2 text-right font-medium">Em revisão</th>
                </tr>
              </thead>
              <tbody>
                {r.vendedoras.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-6 text-center text-black/50">
                      Nenhuma comissão nesta competência.
                    </td>
                  </tr>
                )}
                {r.vendedoras.map((v) => (
                  <tr
                    key={v.id}
                    className={`border-b border-black/5 last:border-0 hover:bg-black/[0.02] ${v.id === f.vendedora ? "bg-green-50" : ""}`}
                  >
                    <td className="px-3 py-2">
                      <Link
                        href={link(f, { vendedora: v.id === f.vendedora ? undefined : v.id })}
                        className="font-medium hover:underline"
                      >
                        {v.nome}
                      </Link>
                      {v.status === "desligada" && <span className="ml-1 text-xs text-black/40">(ex-equipe)</span>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{v.vendas}</td>
                    <td className="px-3 py-2 text-right font-medium tabular-nums">{formatarMoeda(v.a_pagar)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatarMoeda(v.pago)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-orange-800">
                      {v.estornos ? formatarMoeda(v.estornos) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-black/50">
                      {v.cancelado ? formatarMoeda(v.cancelado) : "—"}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{v.em_revisao || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">
            Lançamentos{vendedoraSel ? ` — ${vendedoraSel.nome}` : ""}
            {f.status ? ` — ${f.status === "a_pagar" ? "a pagar" : (STATUS_COMISSAO[f.status]?.rotulo ?? f.status)}` : ""}
          </h2>
          <div className="flex items-baseline gap-4 text-sm text-black/60">
            <span>
              {l.total} lançamentos · soma sem canceladas <strong className="text-black">{formatarMoeda(l.soma)}</strong>
            </span>
            {(f.vendedora || f.status) && (
              <Link href={link(f, { vendedora: undefined, status: undefined })} className="hover:underline">
                Limpar filtro
              </Link>
            )}
          </div>
        </div>
        <div className="mt-2 overflow-x-auto rounded-xl border border-black/10 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-black/50">
              <tr>
                <th className="px-3 py-2 font-medium">Venda</th>
                <th className="px-3 py-2 font-medium">Cliente</th>
                <th className="px-3 py-2 font-medium">Produto</th>
                {!ehVendedora && <th className="px-3 py-2 font-medium">Vendedor</th>}
                <th className="px-3 py-2 font-medium">Regra</th>
                <th className="px-3 py-2 font-medium">Situação</th>
                <th className="px-3 py-2 text-right font-medium">Comissão</th>
              </tr>
            </thead>
            <tbody>
              {l.itens.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-black/50">
                    Nenhum lançamento com esse filtro.
                  </td>
                </tr>
              )}
              {l.itens.map((c) => (
                <LinhaLancamento key={c.id} c={c} mostrarVendedora={!ehVendedora} />
              ))}
            </tbody>
          </table>
        </div>
        <Paginacao f={f} pagina={pagina} totalPaginas={Math.max(1, Math.ceil(l.total / LIMITE))} />
      </section>
    </>
  );
}

function SituacaoFechamento({ r }: { r: Resumo }) {
  if (r.competencia < "2026-12-01") return <span>paga fora do sistema (antes de dez/2026)</span>;
  if (!r.fechamento || r.fechamento.status === "aberto") return <span>em aberto — fecha no início do mês seguinte, pagamento de 1 a 7</span>;
  if (r.fechamento.pago_em) return <span>paga em {formatarData(r.fechamento.pago_em + "T12:00:00")}</span>;
  return <span>fechado, aguardando pagamento</span>;
}

function Cartoes({ t, f }: { t: Totais; f: Filtros }) {
  const cartoes = [
    { rotulo: "A pagar", valor: formatarMoeda(t.a_pagar), nota: "previstas e liberadas, já com estornos", status: "a_pagar", destaque: true },
    { rotulo: "Pago", valor: formatarMoeda(t.pago), nota: "comissões já pagas", status: "paga" },
    { rotulo: "Estornos", valor: formatarMoeda(t.estornos), nota: "descontos por reembolso/chargeback", status: undefined },
    { rotulo: "Cancelado", valor: formatarMoeda(t.cancelado), nota: "vendas que não se confirmaram", status: "cancelada" },
    { rotulo: "Em revisão", valor: String(t.em_revisao), nota: "precisam de decisão manual", status: "pendente_revisao" },
  ];
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cartoes.map((c) => {
        const ativo = c.status && f.status === c.status;
        const corpo = (
          <>
            <p className="text-xs uppercase tracking-wide text-black/50">{c.rotulo}</p>
            <p className={`mt-1 text-xl font-semibold tabular-nums ${c.destaque ? "text-green-900" : ""}`}>{c.valor}</p>
            <p className="mt-1 text-xs text-black/50">{c.nota}</p>
          </>
        );
        const cls = `rounded-xl border bg-white p-4 ${ativo ? "border-green-800" : "border-black/10"}`;
        return c.status ? (
          <Link key={c.rotulo} href={link(f, { status: ativo ? undefined : c.status })} className={`${cls} hover:border-green-800`}>
            {corpo}
          </Link>
        ) : (
          <div key={c.rotulo} className={cls}>
            {corpo}
          </div>
        );
      })}
    </div>
  );
}

function descreverRegra(c: Lancamento) {
  if (c.calculo === "zero") return "sem comissão";
  if (c.calculo === "revisao_manual") return "decisão manual";
  if (c.regra_valor == null) return c.regra ?? "—";
  if (c.calculo === "percentual") return `${c.regra_valor.toLocaleString("pt-BR")}% de ${formatarMoeda(c.base_calculo)}`;
  if (c.calculo === "fixo_por_ingresso") return `${formatarMoeda(c.regra_valor)} × ${c.ingressos ?? 1} ingresso(s)`;
  return c.regra ?? "—";
}

function LinhaLancamento({ c, mostrarVendedora }: { c: Lancamento; mostrarVendedora: boolean }) {
  const st = STATUS_COMISSAO[c.status] ?? { rotulo: c.status, cor: "bg-stone-200 text-stone-700" };
  return (
    <tr className="border-b border-black/5 align-top last:border-0 hover:bg-black/[0.02]">
      <td className="whitespace-nowrap px-3 py-2">
        <div>{formatarData(c.aprovado_em)}</div>
        <Link
          href={`/vendas?busca=${encodeURIComponent(c.transacao_hotmart ?? c.transacao)}`}
          className="font-mono text-xs text-black/40 hover:underline"
        >
          {c.transacao_hotmart ?? c.transacao}
        </Link>
      </td>
      <td className="px-3 py-2">
        <div className="font-medium">{c.cliente ?? "—"}</div>
        <div className="text-xs text-black/50">{c.cliente_email}</div>
      </td>
      <td className="px-3 py-2">
        <div>{c.produto ?? "—"}</div>
        <div className="text-xs text-black/50">
          {[FINALIDADE[c.finalidade] ?? c.finalidade, c.oferta, c.cupom && `cupom ${c.cupom}`].filter(Boolean).join(" · ")}
        </div>
      </td>
      {mostrarVendedora && <td className="px-3 py-2">{c.vendedora ?? "—"}</td>}
      <td className="px-3 py-2">
        <div>{descreverRegra(c)}</div>
        <div className="text-xs text-black/50">{c.regra}</div>
      </td>
      <td className="px-3 py-2">
        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${st.cor}`}>
          {LANCAMENTO[c.lancamento] ?? ""}
          {st.rotulo}
        </span>
        {c.motivo && <div className="mt-1 max-w-56 text-xs text-black/50">{c.motivo}</div>}
      </td>
      <td
        className={`whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums ${c.valor < 0 ? "text-orange-800" : ""} ${c.status === "cancelada" ? "text-black/40 line-through" : ""}`}
      >
        {formatarMoeda(c.valor)}
      </td>
    </tr>
  );
}

function Paginacao({ f, pagina, totalPaginas }: { f: Filtros; pagina: number; totalPaginas: number }) {
  if (totalPaginas <= 1) return null;
  const botao = "rounded-lg border border-black/15 bg-white px-3 py-1.5";
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      {pagina > 1 ? (
        <Link href={link(f, { pagina: String(pagina - 1) })} className={botao}>
          ← Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="text-black/60">
        Página {pagina} de {totalPaginas}
      </span>
      {pagina < totalPaginas ? (
        <Link href={link(f, { pagina: String(pagina + 1) })} className={botao}>
          Próxima →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
