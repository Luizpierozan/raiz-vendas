import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { STATUS_VENDA, formatarData, formatarDataHora, formatarMoeda } from "@/lib/formato";
import { registrarCobranca } from "../acoes";
import { SITUACAO, STATUS_PARCELA, formatarTelefone, linkWhatsApp } from "../tipos";

type Detalhe = {
  transacao: string;
  produto: string | null;
  status_venda: string;
  pedido_em: string | null;
  parcelas_total: number | null;
  preco_parcela: number | null;
  comprador: string | null;
  email: string | null;
  telefone: string | null;
  vendedor: string | null;
  canal: string | null;
  sck: string | null;
  situacao: string;
  proximo_contato: string | null;
  pode_editar: boolean;
  parcelas: { numero: number; status: string; evento_em: string | null; pago_em: string | null; valor: number | null; tentativas: number | null }[];
  notas: { autor: string; situacao: string | null; texto: string | null; em: string }[];
};

export default function CobrancaVenda(props: PageProps<"/cobranca/[transacao]">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/cobranca/[transacao]">) {
  const { transacao } = await params;
  const sp = await searchParams;
  const { data, error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("cobranca_ver", { p_transacao: decodeURIComponent(transacao) });
  if (error) return <p className="text-red-700">Não foi possível abrir: {error.message}</p>;
  const d = data as Detalhe;
  const wa = linkWhatsApp(d.telefone);
  const sit = SITUACAO[d.situacao] ?? SITUACAO.a_contatar;
  const st = STATUS_VENDA[d.status_venda];
  const emAtraso = d.parcelas.filter((p) => p.status === "atrasada").reduce((a, p) => a + Number(p.valor ?? 0), 0);
  const campo = "w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm";

  return (
    <>
      <Link href="/cobranca" className="text-sm text-black/60 hover:underline">
        ← Cobrança
      </Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{d.comprador ?? "Comprador"}</h1>
          <p className="mt-1 text-sm text-black/70">
            {formatarTelefone(d.telefone)}
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="ml-2 font-medium text-emerald-700 hover:underline">
                Abrir WhatsApp
              </a>
            )}
            {d.email && <span className="ml-3">{d.email}</span>}
          </p>
          <p className="mt-1 text-sm text-black/60">
            {d.produto} · pedido em {formatarData(d.pedido_em)} · {d.parcelas_total ?? "?"}× {formatarMoeda(d.preco_parcela)} ·{" "}
            {d.vendedor ?? (d.canal ? `canal ${d.canal}` : "sem vendedor")} · <span className="font-mono text-xs">{d.transacao}</span>
          </p>
        </div>
        <div className="text-right">
          <span className={`rounded-full px-2.5 py-1 text-sm font-medium ${sit.cor}`}>{sit.rotulo}</span>
          {st && <p className="mt-2 text-xs text-black/50">Venda: {st.rotulo}</p>}
          <p className="mt-1 text-lg font-semibold text-red-700">{formatarMoeda(emAtraso)} em atraso</p>
        </div>
      </div>

      {sp.aviso === "salvo" && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Andamento registrado.</p>}
      {typeof sp.erro === "string" && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">Não foi possível salvar: {sp.erro}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section>
          <h2 className="text-lg font-semibold">Parcelas</h2>
          <div className="mt-2 overflow-hidden rounded-xl border border-black/10 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-black/[0.03] text-left text-xs text-black/50">
                <tr>
                  <th className="px-3 py-2 font-medium">Nº</th>
                  <th className="px-3 py-2 font-medium">Situação</th>
                  <th className="px-3 py-2 font-medium">Data</th>
                  <th className="px-3 py-2 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {d.parcelas.map((p) => {
                  const s = STATUS_PARCELA[p.status];
                  return (
                    <tr key={p.numero} className="border-t border-black/5">
                      <td className="px-3 py-1.5 tabular-nums">{p.numero}</td>
                      <td className={`px-3 py-1.5 ${s?.cor ?? ""}`}>{s?.rotulo ?? p.status}</td>
                      <td className="px-3 py-1.5 text-xs">{formatarData(p.pago_em ?? p.evento_em)}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{formatarMoeda(p.valor)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-xs text-black/50">Só aparecem as parcelas que a Hotmart já cobrou.</p>
        </section>

        <section>
          <h2 className="text-lg font-semibold">Andamento</h2>
          {d.pode_editar ? (
            <form action={registrarCobranca} className="mt-2 space-y-3 rounded-xl border border-black/10 bg-white p-4">
              <input type="hidden" name="transacao" value={d.transacao} />
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className="block text-sm font-medium text-black/70">Situação</span>
                  <select name="situacao" defaultValue={d.situacao} className={campo}>
                    {Object.entries(SITUACAO).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.rotulo}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="block text-sm font-medium text-black/70">Próximo contato</span>
                  <input name="proximo_contato" type="date" defaultValue={d.proximo_contato ?? ""} className={campo} />
                </label>
              </div>
              <label className="block">
                <span className="block text-sm font-medium text-black/70">Anotação</span>
                <textarea name="nota" rows={3} maxLength={2000} placeholder="O que foi conversado…" className={campo} />
              </label>
              <button className="rounded-lg bg-green-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-900">Registrar</button>
            </form>
          ) : (
            <p className="mt-2 text-sm text-black/50">Você só consulta esta cobrança.</p>
          )}

          <ul className="mt-4 space-y-2">
            {d.notas.length === 0 && <li className="text-sm text-black/50">Nenhuma anotação ainda.</li>}
            {d.notas.map((n, k) => (
              <li key={k} className="rounded-lg border border-black/10 bg-white p-3 text-sm">
                <p className="text-xs text-black/50">
                  {formatarDataHora(n.em)} · {n.autor}
                  {n.situacao && (
                    <span className={`ml-2 rounded-full px-2 py-0.5 ${SITUACAO[n.situacao]?.cor ?? ""}`}>
                      → {SITUACAO[n.situacao]?.rotulo ?? n.situacao}
                    </span>
                  )}
                </p>
                {n.texto && <p className="mt-1 whitespace-pre-wrap">{n.texto}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
