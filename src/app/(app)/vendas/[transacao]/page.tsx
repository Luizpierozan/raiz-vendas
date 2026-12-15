import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import {
  FINALIDADE,
  FORMA_PAGAMENTO,
  LANCAMENTO,
  STATUS_COMISSAO,
  STATUS_VENDA,
  formatarCompetencia,
  formatarData,
  formatarDataHora,
  formatarDocumento,
  formatarMoeda,
} from "@/lib/formato";
import { SITUACAO, STATUS_PARCELA } from "../../cobranca/tipos";
import { CorrigirVendedor } from "./CorrigirVendedor";

type Detalhe = {
  pode_corrigir: boolean;
  venda: Record<string, string | number | boolean | null>;
  produto: string | null;
  oferta: { codigo: string; nome: string | null; finalidade: string } | null;
  vendedor: string | null;
  vendedor_sck: string | null;
  canal: string | null;
  cliente: { nome: string | null; email: string | null; documento: string | null; telefone: string | null };
  correcoes: { para: string | null; motivo: string; por: string; em: string; ativo: boolean }[];
  parcelas: { numero: number; status: string; evento_em: string | null; pago_em: string | null; valor: number | null; receita: number | null }[];
  comissoes: {
    lancamento: string;
    vendedor: string | null;
    regra: string | null;
    base: number | null;
    valor: number;
    status: string;
    competencia: string;
    motivo: string | null;
  }[];
  eventos: { evento: string; transacao: string; ocorrido_em: string; origem: string }[];
  cobranca: string | null;
  vendedores: { id: string; nome: string; status: string }[] | null;
};

const EVENTO: Record<string, string> = {
  PURCHASE_APPROVED: "Compra aprovada",
  PURCHASE_COMPLETE: "Compra completa",
  PURCHASE_CANCELED: "Cancelada",
  PURCHASE_REFUNDED: "Reembolsada",
  PURCHASE_CHARGEBACK: "Chargeback",
  PURCHASE_PROTEST: "Disputa",
  PURCHASE_DELAYED: "Parcela atrasada",
  PURCHASE_EXPIRED: "Expirada",
  PURCHASE_BILLET_PRINTED: "Boleto/Pix gerado",
};

export default function VendaDetalhe(props: PageProps<"/vendas/[transacao]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando venda…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/vendas/[transacao]">) {
  const { transacao } = await params;
  const sp = await searchParams;
  const { data, error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("venda_ver", { p_transacao: decodeURIComponent(transacao) });
  if (error) return <p className="text-red-700">Não foi possível abrir a venda: {error.message}</p>;
  const d = data as Detalhe;
  const v = d.venda;
  const st = STATUS_VENDA[String(v.status)] ?? { rotulo: String(v.status), cor: "bg-stone-200 text-stone-700" };
  const corrigida = d.correcoes.some((c) => c.ativo);
  const doc = /\d{11}/.test(d.cliente.documento ?? "") ? formatarDocumento(d.cliente.documento) : d.cliente.documento;
  const num = (k: string) => (v[k] == null ? null : Number(v[k]));
  const aviso =
    sp.aviso === "corrigida"
      ? `Vendedor corrigido.${sp.lanc && sp.lanc !== "0" ? ` ${sp.lanc} lançamento(s) de correção de comissão no mês atual.` : ""}`
      : sp.aviso === "desfeita"
        ? "Correção desfeita: a venda voltou ao vendedor do código SCK."
        : null;

  return (
    <>
      <Link href="/vendas" className="text-sm text-black/60 hover:underline">
        ← Vendas
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{d.cliente.nome ?? "Comprador"}</h1>
          <p className="mt-1 text-sm text-black/60">
            {[d.cliente.email, doc, d.cliente.telefone].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 font-mono text-xs text-black/40">
            {String(v.transacao_hotmart ?? v.transacao)}
            {v.transacao_hotmart && v.transacao !== v.transacao_hotmart ? ` · ${v.transacao}` : ""}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${st.cor}`}>{st.rotulo}</span>
      </div>

      {aviso && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{aviso}</p>}
      {typeof sp.erro === "string" && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">Não foi possível corrigir: {sp.erro}</p>}

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <Bloco titulo="Venda">
          <Linha r="Produto" v={d.produto} />
          <Linha r="Oferta" v={d.oferta ? `${d.oferta.nome ?? d.oferta.codigo} (${d.oferta.codigo})` : null} />
          <Linha r="Classificação" v={FINALIDADE[String(v.finalidade)] ?? String(v.finalidade ?? "—")} />
          <Linha r="Pedido" v={formatarDataHora(v.pedido_em as string | null)} />
          <Linha r="Aprovada" v={formatarDataHora(v.aprovado_em as string | null)} />
          <Linha r="Garantia até" v={formatarData(v.garantia_ate as string | null)} />
          <Linha r="Origem dos dados" v={String(v.fonte ?? "—")} />
        </Bloco>
        <Bloco titulo="Valores">
          <Linha r="Preço base" v={formatarMoeda(num("preco_base_brl"))} />
          <Linha r="Recebido (empresa)" v={formatarMoeda(num("receita_empresa_brl"))} />
          <Linha r="Taxa Hotmart" v={formatarMoeda(num("taxa_hotmart_brl"))} />
          <Linha r="Pagamento" v={FORMA_PAGAMENTO[String(v.forma_pagamento)] ?? String(v.forma_pagamento ?? "—")} />
          <Linha
            r="Parcelas"
            v={v.parcelas_total ? `${v.parcelas_total}× ${v.preco_parcela_brl != null ? formatarMoeda(num("preco_parcela_brl")) : ""}` : "—"}
          />
          <Linha r="Cupom" v={(v.cupom as string) || "—"} />
          {v.ingressos_qtd != null && <Linha r="Ingressos" v={String(v.ingressos_qtd)} />}
        </Bloco>
        <Bloco titulo="Vendedor">
          <Linha r="Vendedor" v={d.vendedor ?? (d.canal ? `— (canal ${d.canal})` : "—")} />
          <Linha r="Código SCK" v={(v.sck as string) || "—"} />
          {corrigida && <Linha r="Pelo código seria" v={d.vendedor_sck ?? "sem vendedor"} />}
          {d.cobranca && (
            <Linha r="Cobrança" v={<Link href={`/cobranca/${encodeURIComponent(String(v.transacao))}`} className="text-green-800 hover:underline">{SITUACAO[d.cobranca]?.rotulo ?? d.cobranca}</Link>} />
          )}
          {d.pode_corrigir && d.vendedores && (
            <div className="pt-1">
              <CorrigirVendedor
                transacao={String(v.transacao)}
                atual={d.vendedor}
                atualId={(v.vendedora_id as string) ?? null}
                vendedores={d.vendedores}
              />
            </div>
          )}
          {d.correcoes.length > 0 && (
            <ul className="mt-2 space-y-1 border-t border-black/5 pt-2 text-xs">
              {d.correcoes.map((c, k) => (
                <li key={k} className={c.ativo ? "" : "text-black/40 line-through"}>
                  Corrigido para <b>{c.para ?? "sem vendedor"}</b> em {formatarDataHora(c.em)} por {c.por}: {c.motivo}
                </li>
              ))}
            </ul>
          )}
        </Bloco>
      </div>

      {d.parcelas.length > 0 && (
        <Secao titulo="Parcelas">
          <Tabela cab={["Nº", "Situação", "Data", "Valor", "Recebido"]} dir={[3, 4]}>
            {d.parcelas.map((p) => {
              const s = STATUS_PARCELA[p.status];
              return (
                <tr key={`${p.numero}-${p.evento_em}`} className="border-t border-black/5">
                  <td className="px-3 py-1.5 tabular-nums">{p.numero}</td>
                  <td className={`px-3 py-1.5 ${s?.cor ?? ""}`}>{s?.rotulo ?? p.status}</td>
                  <td className="px-3 py-1.5 text-xs">{formatarData(p.pago_em ?? p.evento_em)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatarMoeda(p.valor)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatarMoeda(p.receita)}</td>
                </tr>
              );
            })}
          </Tabela>
        </Secao>
      )}

      <Secao titulo="Comissões">
        {d.comissoes.length === 0 ? (
          <p className="text-sm text-black/50">Sem comissão para esta venda.</p>
        ) : (
          <Tabela cab={["Competência", "Vendedor", "Regra", "Situação", "Valor"]} dir={[4]}>
            {d.comissoes.map((c, k) => {
              const s = STATUS_COMISSAO[c.status] ?? { rotulo: c.status, cor: "" };
              return (
                <tr key={k} className="border-t border-black/5 align-top">
                  <td className="px-3 py-1.5">{formatarCompetencia(c.competencia)}</td>
                  <td className="px-3 py-1.5">{c.vendedor ?? "—"}</td>
                  <td className="px-3 py-1.5 text-xs">{c.regra ?? "—"}</td>
                  <td className="px-3 py-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${s.cor}`}>
                      {LANCAMENTO[c.lancamento] ?? ""}
                      {s.rotulo}
                    </span>
                    {c.motivo && <p className="mt-1 text-xs text-black/50">{c.motivo}</p>}
                  </td>
                  <td className={`px-3 py-1.5 text-right tabular-nums ${c.valor < 0 ? "text-orange-800" : ""}`}>{formatarMoeda(c.valor)}</td>
                </tr>
              );
            })}
          </Tabela>
        )}
      </Secao>

      <Secao titulo="Histórico da Hotmart">
        {d.eventos.length === 0 ? (
          <p className="text-sm text-black/50">Sem eventos registrados.</p>
        ) : (
          <Tabela cab={["Quando", "Evento", "Transação", "Origem"]} dir={[]}>
            {d.eventos.map((e, k) => (
              <tr key={k} className="border-t border-black/5">
                <td className="whitespace-nowrap px-3 py-1.5 text-xs">{formatarDataHora(e.ocorrido_em)}</td>
                <td className="px-3 py-1.5">{EVENTO[e.evento] ?? e.evento}</td>
                <td className="px-3 py-1.5 font-mono text-xs text-black/50">{e.transacao}</td>
                <td className="px-3 py-1.5 text-xs text-black/50">{e.origem}</td>
              </tr>
            ))}
          </Tabela>
        )}
      </Secao>
    </>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-4">
      <h2 className="text-sm font-semibold text-black/70">{titulo}</h2>
      <dl className="mt-2 space-y-1 text-sm">{children}</dl>
    </section>
  );
}

function Linha({ r, v }: { r: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-black/50">{r}</dt>
      <dd className="text-right">{v ?? "—"}</dd>
    </div>
  );
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Tabela({ cab, dir, children }: { cab: string[]; dir: number[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-black/[0.03] text-left text-xs text-black/50">
          <tr>
            {cab.map((c, i) => (
              <th key={c} className={`px-3 py-2 font-medium ${dir.includes(i) ? "text-right" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
