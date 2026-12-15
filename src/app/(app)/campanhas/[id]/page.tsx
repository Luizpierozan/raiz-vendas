import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { BarraNiveis, SITUACAO, dataCurta, proximoNivel, type Nivel } from "../Barra";
import { Graficos, Numeros, Quebra, Ranking, type PainelDados } from "../Painel";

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
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando campanha…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/campanhas/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const api = (await criarClienteServidor()).schema("gerenciador");
  const [ver, painel] = await Promise.all([
    api.rpc("campanha_ver", { p_id: Number(id) }),
    api.rpc("campanha_painel", { p_id: Number(id) }),
  ]);
  const error = ver.error ?? painel.error;
  if (error) return <p className="text-red-700">Não foi possível carregar a campanha: {error.message}</p>;
  const c = ver.data as Campanha;
  const d = painel.data as PainelDados;
  const vendedor = typeof sp.vendedor === "string" && d.vendedores.some((v) => v.id === sp.vendedor) ? sp.vendedor : undefined;
  const st = SITUACAO[c.situacao] ?? SITUACAO.inativa;
  const projecao =
    c.situacao === "em_andamento" && c.dias_total && c.dias_passados > 0
      ? Math.round((c.vendas_equipe / c.dias_passados) * c.dias_total)
      : null;
  const prox = c.metas_equipe.length > 0 ? proximoNivel(c.metas_equipe, c.vendas_equipe) : null;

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
        </div>
        <div className="flex gap-2">
          {d.gestao && (
            <Link href={`/campanhas/${c.id}/painel`} className="rounded-lg bg-marca px-4 py-1.5 text-sm font-medium text-branco hover:bg-marca-forte">
              Modo painel
            </Link>
          )}
          {c.pode_editar && (
            <Link href={`/campanhas/${c.id}/editar`} className="rounded-lg border border-black/15 bg-white px-4 py-1.5 text-sm hover:bg-black/5">
              Editar metas
            </Link>
          )}
        </div>
      </div>

      <section className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-black/10 bg-white p-4 sm:col-span-2">
          <p className="text-xs uppercase tracking-wide text-black/50">Geral da campanha</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {c.vendas_equipe} <span className="text-base font-normal text-black/50">vendas (novas compras e renovações)</span>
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
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Números da campanha</h2>
        <div className="mt-2"><Numeros d={d} metas={c.metas_equipe} /></div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Vendas dos produtos no período</h2>
        <div className="mt-2"><Quebra d={d} /></div>
      </section>

      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Desempenho no tempo</h2>
          {d.vendedores.length > 1 && (
            <form method="get" className="flex items-center gap-2 text-sm text-black/60">
              Vendedor
              <select name="vendedor" defaultValue={vendedor ?? ""} className="rounded-lg border border-black/15 bg-white px-2.5 py-1 text-sm">
                <option value="">Toda a equipe</option>
                {d.vendedores.map((v) => (
                  <option key={v.id} value={v.id}>{v.nome}</option>
                ))}
              </select>
              <button className="rounded-lg border border-black/15 bg-white px-3 py-1 hover:bg-black/5">Ver</button>
            </form>
          )}
        </div>
        <div className="mt-2"><Graficos d={d} metas={c.metas_equipe} vendedor={vendedor} /></div>
      </section>

      <section className="mt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">Por vendedor</h2>
        <div className="mt-2"><Ranking d={d} inicio={c.inicio} fim={c.fim} /></div>
        <p className="mt-2 text-xs text-black/50">
          Meta geral: novas compras e renovações aprovadas no período, nos produtos da campanha, com ou sem vendedor.
          Por vendedor: as mesmas vendas, quando têm vendedor (a meta do comercial ainda será definida). Parcelada conta 1 vez;
          cancelada, reembolsada e chargeback saem. Bônus: zerado até a nova política.
        </p>
      </section>
    </>
  );
}
