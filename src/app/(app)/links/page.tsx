import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FINALIDADE } from "@/lib/formato";
import { ativarLink, salvarLink } from "./acoes";
import { Gerador, type LinkOficial, type Vendedor } from "./Gerador";

type Dados = { pode_editar: boolean; vendedores: Vendedor[]; links: LinkOficial[] };

const AVISOS: Record<string, string> = {
  salvo: "Link salvo.",
  arquivado: "Link tirado da lista dos vendedores.",
  ativado: "Link de volta na lista.",
};

export default function Links(props: PageProps<"/links">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando links…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: PageProps<"/links">) {
  const sp = await searchParams;
  const { data, error } = await (await criarClienteServidor()).schema("gerenciador").rpc("links_ver");
  if (error) return <p className="text-red-700">Não foi possível carregar os links: {error.message}</p>;
  const d = data as Dados;
  const aviso = typeof sp.aviso === "string" ? AVISOS[sp.aviso] : null;
  const erro = typeof sp.erro === "string" ? sp.erro : null;
  const campo = "w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm";

  return (
    <>
      <h1 className="text-2xl font-semibold">Links de venda</h1>
      <p className="mt-1 text-sm text-black/60">
        O link leva o código do vendedor (SCK): a venda feita por ele entra no nome dele automaticamente.
      </p>
      {aviso && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{aviso}</p>}
      {erro && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">Não foi possível salvar: {erro}</p>}

      <Gerador vendedores={d.vendedores} links={d.links} />

      {d.pode_editar && (
        <section className="mt-10 border-t border-black/10 pt-6">
          <h2 className="text-lg font-semibold">Catálogo de links oficiais</h2>
          <p className="mt-1 text-sm text-black/60">
            Só o administrador vê esta parte. Cole o link de checkout da oferta (sem SCK); a classificação vem da oferta.
          </p>
          <form action={salvarLink} className="mt-3 grid gap-3 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-[1fr_2fr_auto_auto] sm:items-end">
            <label>
              <span className="block text-sm font-medium text-black/70">Nome</span>
              <input name="nome" required placeholder="T10 — Nova compra à vista" className={campo} />
            </label>
            <label>
              <span className="block text-sm font-medium text-black/70">Link de checkout</span>
              <input name="url" required placeholder="https://pay.hotmart.com/...?off=..." className={`${campo} font-mono`} />
            </label>
            <label>
              <span className="block text-sm font-medium text-black/70">Ordem</span>
              <input name="ordem" type="number" defaultValue={100} className={`${campo} w-20`} />
            </label>
            <button className="rounded-lg bg-green-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-900">Adicionar</button>
          </form>

          {d.links.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-black/10 bg-white">
              <table className="w-full text-sm">
                <thead className="bg-black/[0.03] text-left text-xs text-black/50">
                  <tr>
                    <th className="px-3 py-2 font-medium">Nome</th>
                    <th className="px-3 py-2 font-medium">Oferta</th>
                    <th className="px-3 py-2 text-right font-medium">Ordem</th>
                    <th className="px-3 py-2 font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {d.links.map((l) => (
                    <tr key={l.id} className={`border-t border-black/5 ${l.ativo ? "" : "text-black/40"}`}>
                      <td className="px-3 py-2">
                        {l.nome}
                        {!l.ativo && <span className="ml-2 text-xs">(fora da lista)</span>}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {l.oferta ? `${l.oferta.produto} · ${l.oferta.codigo} · ${FINALIDADE[l.oferta.finalidade] ?? l.oferta.finalidade}` : "—"}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{l.ordem}</td>
                      <td className="px-3 py-2 text-right">
                        <form action={ativarLink}>
                          <input type="hidden" name="id" value={l.id} />
                          <input type="hidden" name="ativo" value={String(!l.ativo)} />
                          <button className="text-xs text-black/60 hover:underline">{l.ativo ? "Tirar da lista" : "Voltar à lista"}</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </>
  );
}
