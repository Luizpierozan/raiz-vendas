import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { buscarEu } from "@/lib/eu";
import { Barra, SITUACAO, dataCurta } from "./Barra";

type Item = {
  id: number;
  nome: string;
  inicio: string;
  fim: string;
  situacao: string;
  meta_equipe: number | null;
  vendas_equipe: number;
  minhas_vendas: number | null;
  minha_meta: number | null;
  produtos: string[] | null;
};

export default function Campanhas() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando campanhas…</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const [{ eu }, res] = await Promise.all([
    buscarEu(),
    (await criarClienteServidor()).schema("gerenciador").rpc("campanhas_listar"),
  ]);
  if (res.error) return <p className="text-red-700">Não foi possível carregar as campanhas: {res.error.message}</p>;
  const itens = res.data as Item[];

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Campanhas</h1>
          <p className="mt-1 text-sm text-black/60">Metas de vendas de Nova compra. Bônus zerado até a nova política.</p>
        </div>
        {eu.papel === "admin" && (
          <Link href="/campanhas/nova" className="rounded-lg bg-green-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-900">
            Nova campanha
          </Link>
        )}
      </div>

      <div className="mt-4 grid gap-3">
        {itens.length === 0 && (
          <p className="rounded-xl border border-dashed border-black/15 p-6 text-center text-sm text-black/50">
            Nenhuma campanha cadastrada ainda.
          </p>
        )}
        {itens.map((c) => {
          const st = SITUACAO[c.situacao] ?? SITUACAO.inativa;
          return (
            <Link key={c.id} href={`/campanhas/${c.id}`} className="rounded-xl border border-black/10 bg-white p-4 hover:border-green-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">{c.nome}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.cor}`}>{st.rotulo}</span>
              </div>
              <p className="mt-1 text-xs text-black/50">
                {dataCurta(c.inicio)} a {dataCurta(c.fim)} · {(c.produtos ?? []).join(", ")}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-sm">
                    Equipe: <strong>{c.vendas_equipe}</strong>
                    {c.meta_equipe ? ` de ${c.meta_equipe}` : ""} vendas
                  </p>
                  <Barra valor={c.vendas_equipe} meta={c.meta_equipe} />
                </div>
                {c.minhas_vendas != null && (
                  <div>
                    <p className="text-sm">
                      Você: <strong>{c.minhas_vendas}</strong>
                      {c.minha_meta ? ` de ${c.minha_meta}` : ""} vendas
                    </p>
                    <Barra valor={c.minhas_vendas} meta={c.minha_meta} />
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
