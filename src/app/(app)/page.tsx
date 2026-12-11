import Link from "next/link";
import { Suspense } from "react";
import { buscarEu } from "@/lib/eu";

export default function Inicio() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-8">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando…</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const { eu, erro } = await buscarEu();
  if (erro) return <p className="text-red-700">Não foi possível falar com o banco: {erro}</p>;
  if (!eu.convidado) {
    return (
      <p>
        Seu acesso ({eu.email}) ainda não foi liberado. Peça ao administrador para convidar este e-mail.
      </p>
    );
  }
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Olá, {eu.vendedora?.nome ?? eu.email}.</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/vendas" className="rounded-xl border border-black/10 bg-white p-5 hover:border-green-800">
          <p className="font-medium">Vendas</p>
          <p className="mt-1 text-sm text-black/60">Lista, filtros e busca por cliente, e-mail ou CPF.</p>
        </Link>
        <Link href="/comissoes" className="rounded-xl border border-black/10 bg-white p-5 hover:border-green-800">
          <p className="font-medium">Comissões</p>
          <p className="mt-1 text-sm text-black/60">Por mês e por vendedor: a pagar, pago, estornos e cada lançamento.</p>
        </Link>
        <Link href="/campanhas" className="rounded-xl border border-black/10 bg-white p-5 hover:border-green-800">
          <p className="font-medium">Campanhas</p>
          <p className="mt-1 text-sm text-black/60">Metas da equipe e de cada vendedor, com o progresso de Nova compra.</p>
        </Link>
        <div className="rounded-xl border border-dashed border-black/15 p-5 text-black/50">
          <p className="font-medium">Cobrança e cadastros</p>
          <p className="mt-1 text-sm">Nas próximas etapas.</p>
        </div>
      </div>
    </section>
  );
}
