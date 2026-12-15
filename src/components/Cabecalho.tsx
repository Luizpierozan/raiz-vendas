import Image from "next/image";
import Link from "next/link";
import { buscarEu } from "@/lib/eu";
import { criarClienteServidor } from "@/lib/supabase/server";
import { MenuUsuario, Navegacao, type ItemMenu } from "./Navegacao";

const PAPEL: Record<string, string> = { admin: "Administrador", gestor: "Gestor", vendedora: "Vendedor" };

export async function Cabecalho() {
  const { eu } = await buscarEu();
  const gestao = eu.papel === "admin" || eu.papel === "gestor";
  // Ofertas novas com venda ainda a classificar (só o admin vê o contador)
  let pendentes = 0;
  if (eu.papel === "admin") {
    const r = await (await criarClienteServidor()).schema("gerenciador").rpc("ofertas_pendentes");
    pendentes = typeof r.data === "number" ? r.data : 0;
  }
  const itens: ItemMenu[] = [
    { href: "/vendas", rotulo: "Vendas", icone: "vendas" },
    { href: "/comissoes", rotulo: "Comissões", icone: "comissoes" },
    { href: "/campanhas", rotulo: "Campanhas", icone: "campanhas" },
    { href: "/cobranca", rotulo: "Cobrança", icone: "cobranca" },
    { href: "/links", rotulo: "Links", icone: "links" },
    ...(gestao
      ? ([
          {
            href: "/produtos",
            rotulo: "Produtos",
            icone: "produtos",
            aviso: pendentes,
            avisoTitulo: `${pendentes} oferta(s) com venda a classificar`,
          },
          { href: "/cadastros", rotulo: "Cadastros", icone: "cadastros" },
        ] as ItemMenu[])
      : []),
    ...(eu.papel === "admin" ? ([{ href: "/conferencia", rotulo: "Conferência", icone: "conferencia" }] as ItemMenu[]) : []),
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-black/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-5 px-6 py-2.5">
        <Link href="/" className="shrink-0" aria-label="Raiz Vendas — início">
          <Image src="/logo.png" alt="A Raiz da Solução" width={120} height={44} priority className="h-10 w-auto dark:hidden" />
          <Image src="/logo-branca.png" alt="A Raiz da Solução" width={120} height={42} priority className="hidden h-10 w-auto dark:block" />
        </Link>
        <div className="min-w-0 flex-1">{eu.convidado && <Navegacao itens={itens} />}</div>
        {eu.convidado ? (
          <MenuUsuario nome={eu.vendedora?.nome ?? eu.email ?? ""} papel={PAPEL[eu.papel ?? ""] ?? eu.papel ?? ""} />
        ) : (
          <form action="/sair" method="post">
            <button className="text-sm text-black/60 hover:underline">Sair</button>
          </form>
        )}
      </div>
    </header>
  );
}
