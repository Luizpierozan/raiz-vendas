import { Suspense } from "react";
import { Formulario } from "../../Formulario";

export default function EditarCampanha(props: PageProps<"/campanhas/[id]/editar">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-6">
      <h1 className="text-2xl font-semibold">Editar campanha</h1>
      <Suspense fallback={<p className="mt-4 text-sm text-black/60">Carregando…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params, searchParams }: PageProps<"/campanhas/[id]/editar">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  return <Formulario id={Number(id)} erro={typeof sp.erro === "string" ? sp.erro : undefined} />;
}
