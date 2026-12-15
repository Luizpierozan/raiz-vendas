import { Suspense } from "react";
import { DetalheVenda } from "../../DetalheVenda";
import { Janela } from "@/components/Janela";

/** Clique numa venda da lista: abre o detalhe por cima, sem perder filtros nem posição. */
export default function VendaJanela(props: PageProps<"/vendas/[transacao]">) {
  return (
    <Suspense fallback={null}>
      <Janela>
        <Suspense fallback={<p className="text-sm text-black/60">Carregando venda…</p>}>
          <Conteudo {...props} />
        </Suspense>
      </Janela>
    </Suspense>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/vendas/[transacao]">) {
  // O Next 16.5 entrega o parâmetro da rota interceptada com "(.)" na frente; tira antes de usar.
  const transacao = decodeURIComponent((await params).transacao).replace(/^(\(\.+\))+/, "");
  return (
    <>
      <a
        href={`/vendas/${encodeURIComponent(transacao)}`}
        className="absolute right-14 top-4 rounded-lg px-2 py-1 text-xs text-black/50 hover:bg-black/5"
      >
        Abrir página ↗
      </a>
      <DetalheVenda transacao={transacao} sp={await searchParams} emJanela />
    </>
  );
}
