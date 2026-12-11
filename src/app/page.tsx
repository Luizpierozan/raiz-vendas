import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";

type Eu = {
  convidado: boolean;
  email?: string;
  papel?: "admin" | "gestor" | "vendedora";
  vendedora?: { id: string; nome: string } | null;
};

export default function Inicio() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 p-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Raiz Vendas</h1>
        <form action="/sair" method="post">
          <button className="text-sm text-black/60 hover:underline">Sair</button>
        </form>
      </header>
      <Suspense fallback={<p className="mt-8 text-sm text-black/60">Carregando…</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.schema("gerenciador").rpc("eu");
  const eu = (data ?? { convidado: false }) as Eu;

  if (error) {
    return <p className="mt-8 text-red-700">Não foi possível falar com o banco: {error.message}</p>;
  }
  if (!eu.convidado) {
    return (
      <p className="mt-8">
        Seu acesso ({eu.email}) ainda não foi liberado. Peça ao administrador para convidar este e-mail.
      </p>
    );
  }
  return (
    <section className="mt-8 space-y-2">
      <p>
        Olá, <strong>{eu.vendedora?.nome ?? eu.email}</strong>.
      </p>
      <p className="text-sm text-black/60">Papel: {eu.papel}</p>
      <p className="mt-6 text-sm text-black/60">
        Telas de vendas, comissões, cobrança e cadastros chegam nas próximas etapas.
      </p>
    </section>
  );
}
