import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FINALIDADE, formatarData, formatarMoeda } from "@/lib/formato";
import { COR_FINALIDADE, TIPO_PRODUTO } from "../tipos";
import { ClassificarOferta } from "./LinhaOferta";

type Oferta = {
  codigo: string;
  nome: string | null;
  finalidade: string;
  ativo: boolean;
  vendas_total: number;
  vendas_aprovadas: number;
  primeira_venda: string | null;
  ultima_venda: string | null;
  preco_medio: number | null;
};
type Produto = { id: number; nome: string; tipo: string; ativo: boolean; pode_editar: boolean; ofertas: Oferta[] };

export default function PaginaProduto(props: PageProps<"/produtos/[id]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando produto…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/produtos/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { data, error } = await (await criarClienteServidor()).schema("gerenciador").rpc("produto_ver", { p_produto: Number(id) });
  if (error) return <p className="text-red-700">Não foi possível carregar o produto: {error.message}</p>;
  const p = data as Produto;
  const erro = typeof sp.erro === "string" ? sp.erro : null;
  const salva = typeof sp.oferta === "string" ? sp.oferta : null;
  const nVendas = typeof sp.vendas === "string" ? Number(sp.vendas) : null;
  const ofertaSalva = salva ? p.ofertas.find((o) => o.codigo === salva) : null;

  return (
    <>
      <Link href="/produtos" className="text-sm text-black/50 hover:underline">
        ← Produtos
      </Link>
      {erro && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">Não foi possível salvar: {erro}</p>}
      {ofertaSalva && (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {nVendas === -1
            ? `Oferta ${ofertaSalva.codigo} já estava como ${FINALIDADE[ofertaSalva.finalidade]}.`
            : `Oferta ${ofertaSalva.codigo} agora é ${FINALIDADE[ofertaSalva.finalidade]}${
                nVendas ? ` — ${nVendas === 1 ? "1 venda mudou" : `${nVendas} vendas mudaram`} junto` : ""
              }.`}
        </p>
      )}

      <h1 className="mt-2 text-2xl font-semibold">{p.nome}</h1>
      <p className="mt-1 text-sm text-black/60">
        {TIPO_PRODUTO[p.tipo] ?? p.tipo} · código Hotmart {p.id} · {p.ofertas.length} ofertas
        {!p.pode_editar && " · só o administrador altera a classificação"}
      </p>

      <div className="mt-4 overflow-x-auto rounded-xl border border-black/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-black/[0.03] text-left text-xs text-black/50">
            <tr>
              <th className="px-3 py-2 font-medium">Oferta</th>
              <th className="px-3 py-2 font-medium">Classificação</th>
              <th className="px-3 py-2 text-right font-medium">Vendas aprovadas</th>
              <th className="px-3 py-2 text-right font-medium">Preço médio</th>
              <th className="px-3 py-2 font-medium">Pedidos</th>
              {p.pode_editar && <th className="px-3 py-2 font-medium">Alterar</th>}
            </tr>
          </thead>
          <tbody>
            {p.ofertas.map((o) => (
              <tr key={o.codigo} className={`border-t border-black/5 ${o.codigo === salva ? "bg-emerald-50/60" : ""}`}>
                <td className="px-3 py-2">
                  <p className="font-mono text-xs">{o.codigo}</p>
                  {o.nome && <p className="text-xs text-black/50">{o.nome}</p>}
                </td>
                <td className="px-3 py-2">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${COR_FINALIDADE[o.finalidade] ?? ""}`}>
                    {FINALIDADE[o.finalidade] ?? o.finalidade}
                  </span>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {o.vendas_aprovadas}
                  {o.vendas_total > o.vendas_aprovadas && (
                    <span className="text-xs text-black/40"> de {o.vendas_total}</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">{formatarMoeda(o.preco_medio)}</td>
                <td className="px-3 py-2 text-xs text-black/60">
                  {o.primeira_venda
                    ? o.primeira_venda.slice(0, 10) === o.ultima_venda?.slice(0, 10)
                      ? formatarData(o.primeira_venda)
                      : `${formatarData(o.primeira_venda)} a ${formatarData(o.ultima_venda)}`
                    : "nenhum"}
                </td>
                {p.pode_editar && (
                  <td className="px-3 py-2">
                    <ClassificarOferta produto={p.id} codigo={o.codigo} atual={o.finalidade} vendas={o.vendas_total} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
