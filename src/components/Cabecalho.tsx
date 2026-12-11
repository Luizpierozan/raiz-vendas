import Link from "next/link";
import { buscarEu } from "@/lib/eu";

const PAPEL: Record<string, string> = { admin: "Administrador", gestor: "Gestor", vendedora: "Vendedor" };

export async function Cabecalho() {
  const { eu } = await buscarEu();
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
