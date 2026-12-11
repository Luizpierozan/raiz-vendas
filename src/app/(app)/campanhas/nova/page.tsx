import { Suspense } from "react";
import { Formulario } from "../Formulario";

export default function NovaCampanha({ searchParams }: PageProps<"/campanhas/nova">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-6">
      <h1 className="text-2xl font-semibold">Nova campanha</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-black/60">Carregando…</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/campanhas/nova">["searchParams"] }) {
  const sp = await searchParams;
  return <Formulario erro={typeof sp.erro === "string" ? sp.erro : undefined} />;
}
