import Link from "next/link";
import { buscarEu } from "@/lib/eu";
import { criarClienteServidor } from "@/lib/supabase/server";

const PAPEL: Record<string, string> = { admin: "Administrador", gestor: "Gestor", vendedora: "Vendedor" };

export async function Cabecalho() {
  const { eu } = await buscarEu();
  // Ofertas novas com venda ainda a classificar (só o admin vê o contador)
  let pendentes = 0;
  if (eu.papel === "admin") {
    const r = await (await criarClienteServidor()).schema("gerenciador").rpc("ofertas_pendentes");
    pendentes = typeof r.data === "number" ? r.data : 0;
  }
  return (
    <header className="border-b border-black/10 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <Link href="/" className="font-semibold text-green-900">
          Raiz Vendas
        </Link>
        {eu.convidado && (
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/vendas" className="text-black/70 hover:text-black">
              Vendas
            </Link>
            <Link href="/comissoes" className="text-black/70 hover:text-black">
              Comissões
            </Link>
            <Link href="/campanhas" className="text-black/70 hover:text-black">
              Campanhas
            </Link>
            <Link href="/cobranca" className="text-black/70 hover:text-black">
              Cobrança
            </Link>
            <Link href="/links" className="text-black/70 hover:text-black">
              Links
            </Link>
            {(eu.papel === "admin" || eu.papel === "gestor") && (
              <Link href="/produtos" className="text-black/70 hover:text-black">
                Produtos
                {pendentes > 0 && (
                  <span
                    title={`${pendentes} oferta(s) com venda a classificar`}
                    className="ml-1 rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white"
                  >
                    {pendentes}
                  </span>
                )}
              </Link>
            )}
            {(eu.papel === "admin" || eu.papel === "gestor") && (
              <Link href="/cadastros" className="text-black/70 hover:text-black">
                Cadastros
              </Link>
            )}
            {eu.papel === "admin" && (
              <Link href="/conferencia" className="text-black/70 hover:text-black">
                Conferência
              </Link>
            )}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-4 text-sm text-black/60">
          {eu.convidado && (
            <span>
              {eu.vendedora?.nome ?? eu.email} · {PAPEL[eu.papel ?? ""] ?? eu.papel}
            </span>
          )}
          <form action="/sair" method="post">
            <button className="hover:underline">Sair</button>
          </form>
        </div>
      </div>
    </header>
  );
}
