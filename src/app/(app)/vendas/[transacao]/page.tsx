import { Suspense } from "react";
import { DetalheVenda } from "../DetalheVenda";

export default function VendaDetalhe(props: PageProps<"/vendas/[transacao]">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando venda…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/vendas/[transacao]">) {
  const { transacao } = await params;
  return <DetalheVenda transacao={transacao} sp={await searchParams} />;
}
