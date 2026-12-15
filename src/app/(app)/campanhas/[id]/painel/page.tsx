import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { AutoAtualizar } from "../../AutoAtualizar";
import { BarraNiveis, dataCurta, type Nivel } from "../../Barra";
import { Graficos, Numeros, Quebra, Ranking, type PainelDados } from "../../Painel";

type Campanha = { id: number; nome: string; inicio: string; fim: string | null; dias_total: number | null; dias_passados: number; metas_equipe: Nivel[] };

/** Painel da campanha para a diretoria: tela cheia, letras grandes, atualiza a cada 5 minutos. */
export default function PainelCampanha(props: PageProps<"/campanhas/[id]/painel">) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-background">
      <Suspense fallback={<p className="p-8 text-black/60">Carregando painel…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </div>
  );
}

async function Conteudo({ params }: PageProps<"/campanhas/[id]/painel">) {
  const { id } = await params;
  const api = (await criarClienteServidor()).schema("gerenciador");
  const [ver, painel] = await Promise.all([
    api.rpc("campanha_ver", { p_id: Number(id) }),
    api.rpc("campanha_painel", { p_id: Number(id) }),
  ]);
  const error = ver.error ?? painel.error;
  if (error) return <p className="p-8 text-red-700">Não foi possível carregar o painel: {error.message}</p>;
  const c = ver.data as Campanha;
  const d = painel.data as PainelDados;
  if (!d.gestao) return <p className="p-8 text-black/70">O modo painel é só para administrador e gestor.</p>;

  return (
    <div className="mx-auto max-w-[1600px] px-8 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Image src="/logo.png" alt="A Raiz da Solução" width={150} height={55} className="h-12 w-auto dark:hidden" />
          <Image src="/logo-branca.png" alt="A Raiz da Solução" width={150} height={53} className="hidden h-12 w-auto dark:block" />
          <div>
            <h1 className="text-3xl font-semibold">{c.nome}</h1>
            <p className="text-sm text-black/60">
              {c.fim ? `${dataCurta(c.inicio)} a ${dataCurta(c.fim)} · dia ${Math.min(c.dias_passados, c.dias_total ?? 0)} de ${c.dias_total}` : `desde ${dataCurta(c.inicio)} · dia ${c.dias_passados}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <AutoAtualizar desde={d.atualizado_em} />
          <Link href={`/campanhas/${c.id}`} className="rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm hover:bg-black/5">
            Sair do painel
          </Link>
        </div>
      </header>

      {c.metas_equipe.length > 0 && (
        <div className="mt-6 rounded-xl border border-black/10 bg-white px-6 pb-5 pt-3">
          <BarraNiveis valor={d.numeros.vendas_total} niveis={c.metas_equipe} />
        </div>
      )}
      <div className="mt-4"><Numeros d={d} metas={c.metas_equipe} grande /></div>
      <div className="mt-4"><Graficos d={d} metas={c.metas_equipe} grande /></div>
      <div className="mt-4"><Ranking d={d} inicio={c.inicio} fim={c.fim} grande /></div>
      <div className="mt-4"><Quebra d={d} /></div>
    </div>
  );
}
