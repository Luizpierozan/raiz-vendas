import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Barra, BarraNiveis, SITUACAO, dataCurta, proximoNivel, type Nivel } from "../Barra";

type Campanha = {
  id: number;
  nome: string;
  descricao: string | null;
  inicio: string;
  fim: string | null;
  situacao: string;
  dias_total: number | null;
  dias_passados: number;
  metas_equipe: Nivel[];
  meta_individual: number | null;
  pode_editar: boolean;
  vendas_equipe: number;
  produtos: { id: number; nome: string; vendas: number }[];
  vendedores: { id: string; nome: string; status: string; vendas: number; meta: number | null; meta_especifica: number | null }[];
  por_semana: { semana: string; vendas: number }[];
};

export default function PaginaCampanha(props: PageProps<"/campanhas/[id]">) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando campanha…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/campanhas/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { data, error } = await (await criarClienteServidor()).schema("gerenciador").rpc("campanha_ver", { p_id: Number(id) });
  if (error) return <p className="text-red-700">Não foi possível carregar a campanha: {error.message}</p>;
  const c = data as Campanha;
  const st = SITUACAO[c.situacao] ?? SITUACAO.inativa;
  const projecao =
    c.situacao === "em_andamento" && c.dias_total && c.dias_passados > 0
      ? Math.round((c.vendas_equipe / c.dias_passados) * c.dias_total)
      : null;
  const prox = c.metas_equipe.length > 0 ? proximoNivel(c.metas_equipe, c.vendas_equipe) : null;
  const maxSemana = Math.max(1, ...c.por_semana.map((s) => s.vendas));

  return (
    <>
      <Link href="/campanhas" className="text-sm text-black/50 hover:underline">← Campanhas</Link>
      {sp.aviso === "salva" && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Campanha salva.</p>}

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{c.nome}</h1>
          <p className="mt-1 text-sm text-black/60">
            {c.fim
              ? `${dataCurta(c.inicio)} a ${dataCurta(c.fim)} · dia ${Math.min(c.dias_passados, c.dias_total ?? 0)} de ${c.dias_total}`
              : `desde ${dataCurta(c.inicio)} · sem data final · dia ${c.dias_passados}`}{" "}
            <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-medium ${st.cor}`}>{st.rotulo}</span>
          </p>
          {c.descricao && <p className="mt-2 max-w-2xl text-sm text-black/70">{c.descricao}</p>}
        </div>
        {c.pode_editar && (
          <Link href={`/campanhas/${c.id}/editar`} className="rounded-lg border border-black/15 bg-white px-4 py-1.5 text-sm hover:bg-black/5">
            Editar metas
          </Link>
        )}
      </div>

      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-black/10 bg-white p-4 sm:col-span-2">
          <p className="text-xs uppercase tracking-wide text-black/50">Geral da campanha</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {c.vendas_equipe} <span className="text-base font-normal text-black/50">vendas de Nova compra</span>
          </p>
          {prox && (
            <p className="text-sm text-black/60">
              {c.vendas_equipe >= prox.vendas
                ? `Meta ${prox.ordem} batida!`
                : `Faltam ${prox.vendas - c.vendas_equipe} para a Meta ${prox.ordem} (${prox.vendas}).`}
            </p>
          )}
          <div className="mt-1"><BarraNiveis valor={c.vendas_equipe} niveis={c.metas_equipe} /></div>
          {projecao != null && prox && (
            <p className="mt-2 text-xs text-black/50">No ritmo atual, termina com cerca de {projecao} vendas.</p>
          )}
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-black/50">Por produto</p>
          <ul className="mt-1 space-y-1 text-sm">
            {c.produtos.map((p) => (
              <li key={p.id} className="flex justify-between gap-2"><span>{p.nome}</span><strong className="tabular-nums">{p.vendas}</strong></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Por vendedor</h2>
        <div className="mt-2 overflow-x-auto rounded-xl border border-black/10 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-black/50">
              <tr>
                <th className="px-3 py-2 font-medium">Vendedor</th>
                <th className="px-3 py-2 text-right font-medium">Vendas</th>
                <th className="px-3 py-2 text-right font-medium">Meta</th>
                <th className="w-1/3 px-3 py-2 font-medium">Progresso</th>
              </tr>
            </thead>
            <tbody>
              {c.vendedores.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-6 text-center text-black/50">Nenhuma venda ainda.</td></tr>
              )}
              {c.vendedores.map((v) => (
                <tr key={v.id} className="border-b border-black/5 last:border-0">
                  <td className="px-3 py-2">
                    <Link href={`/vendas?vendedora=${v.id}&finalidade=nova_compra&de=${c.inicio}${c.fim ? `&ate=${c.fim}` : ""}`} className="font-medium hover:underline">
                      {v.nome}
                    </Link>
                    {v.status !== "ativa" && <span className="ml-1 text-xs text-black/40">(ex-equipe)</span>}
                  </td>
                  <td className="px-3 py-2 text-right font-medium tabular-nums">{v.vendas}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {v.meta ?? "—"}
                    {v.meta_especifica && <div className="text-xs text-black/40">específica</div>}
                  </td>
                  <td className="px-3 py-2">
                    <Barra valor={v.vendas} meta={v.meta} />
                    {v.meta && (
                      <p className="mt-1 text-xs text-black/50">
                        {v.vendas >= v.meta ? "meta batida" : `faltam ${v.meta - v.vendas}`}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-black/50">
          Contam vendas de Nova compra aprovadas no período, nos produtos da campanha. Parcelada conta 1 vez;
          cancelada, reembolsada e chargeback saem. Bônus: zerado até a nova política.
        </p>
      </section>

      {c.por_semana.length > 0 && (
        <section className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Vendas por semana</h2>
          <div className="mt-2 flex h-40 items-end gap-1 rounded-xl border border-black/10 bg-white p-4">
            {c.por_semana.map((s) => (
              <div key={s.semana} className="flex flex-1 flex-col items-center justify-end gap-1" title={`Semana de ${dataCurta(s.semana)}: ${s.vendas}`}>
                <span className="text-[10px] tabular-nums text-black/50">{s.vendas}</span>
                <div className="w-full max-w-8 rounded-t bg-green-800" style={{ height: `${(s.vendas / maxSemana) * 100}%` }} />
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs text-black/40">Cada barra é uma semana (segunda a domingo).</p>
        </section>
      )}
    </>
  );
}
