import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarData } from "@/lib/formato";
import { TIPO_PRODUTO } from "./tipos";

type Produto = {
  id: number;
  nome: string;
  tipo: string;
  ativo: boolean;
  ofertas: number;
  a_classificar: number;
  a_classificar_com_venda: number;
  vendas: number;
  ultima_venda: string | null;
};

export default function Produtos() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando produtos…</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const { data, error } = await (await criarClienteServidor()).schema("gerenciador").rpc("produtos_listar");
  if (error) return <p className="text-red-700">Não foi possível carregar os produtos: {error.message}</p>;
  const itens = data as Produto[];
  const pendentes = itens.reduce((s, p) => s + p.a_classificar_com_venda, 0);

  return (
    <>
      <h1 className="text-2xl font-semibold">Produtos e ofertas</h1>
      <p className="mt-1 text-sm text-black/60">
        A classificação de cada oferta (Nova compra, Renovação, Ingresso…) vale para todas as vendas dela, aqui e no Analytics.
      </p>
      {pendentes > 0 && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">
          {pendentes === 1 ? "1 oferta com venda está" : `${pendentes} ofertas com venda estão`} a classificar. Enquanto isso, as vendas dela
          contam como nova compra no Analytics.
        </p>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl border border-black/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-black/[0.03] text-left text-xs text-black/50">
            <tr>
              <th className="px-3 py-2 font-medium">Produto</th>
              <th className="px-3 py-2 font-medium">Tipo</th>
              <th className="px-3 py-2 text-right font-medium">Ofertas</th>
              <th className="px-3 py-2 text-right font-medium">Vendas aprovadas</th>
              <th className="px-3 py-2 font-medium">Último pedido</th>
            </tr>
          </thead>
          <tbody>
            {itens.map((p) => (
              <tr key={p.id} className="border-t border-black/5 hover:bg-black/[0.02]">
                <td className="px-3 py-2">
                  <Link href={`/produtos/${p.id}`} className="font-medium hover:underline">
                    {p.nome}
                  </Link>
                  {p.a_classificar > 0 && (
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                        p.a_classificar_com_venda > 0 ? "bg-red-100 text-red-800" : "bg-stone-200 text-stone-600"
                      }`}
                    >
                      {p.a_classificar} a classificar
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-black/70">{TIPO_PRODUTO[p.tipo] ?? p.tipo}</td>
                <td className="px-3 py-2 text-right tabular-nums">{p.ofertas}</td>
                <td className="px-3 py-2 text-right tabular-nums">{p.vendas.toLocaleString("pt-BR")}</td>
                <td className="px-3 py-2 text-black/70">{formatarData(p.ultima_venda)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
