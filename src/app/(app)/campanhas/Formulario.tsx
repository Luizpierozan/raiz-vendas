import Link from "next/link";
import { criarClienteServidor } from "@/lib/supabase/server";
import { salvarCampanha } from "./acoes";

type Dados = {
  campanha: {
    id: number;
    nome: string;
    descricao: string | null;
    inicio: string;
    fim: string | null;
    metas_equipe: number[];
    meta_individual: number | null;
    ativa: boolean;
    produtos: number[];
    metas: Record<string, number>;
  } | null;
  produtos: { id: number; nome: string; ativo: boolean }[];
  vendedores: { id: string; nome: string; status: string }[];
};

export async function Formulario({ id, erro }: { id?: number; erro?: string }) {
  const { data, error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("campanha_formulario", { p_id: id ?? null });
  if (error) return <p className="mt-4 text-red-700">Não foi possível abrir o formulário: {error.message}</p>;
  const d = data as Dados;
  const c = d.campanha;
  if (id && !c) return <p className="mt-4 text-red-700">Campanha não encontrada.</p>;
  const campo = "w-full rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm";
  const rotulo = "block text-sm font-medium text-black/70";

  return (
    <form action={salvarCampanha} className="mt-4 space-y-5 rounded-xl border border-black/10 bg-white p-5">
      {erro && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">Não foi possível salvar: {erro}</p>}
      <input type="hidden" name="id" value={c?.id ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className={rotulo}>Nome</span>
          <input name="nome" required defaultValue={c?.nome} className={campo} placeholder="Ex.: Lançamento Turma 10" />
        </label>
        <label className="sm:col-span-2">
          <span className={rotulo}>Descrição (opcional)</span>
          <textarea name="descricao" rows={2} defaultValue={c?.descricao ?? ""} className={campo} />
        </label>
        <label>
          <span className={rotulo}>Início</span>
          <input type="date" name="inicio" required defaultValue={c?.inicio} className={campo} />
        </label>
        <label>
          <span className={rotulo}>Fim (opcional)</span>
          <input type="date" name="fim" defaultValue={c?.fim ?? ""} className={campo} />
          <span className="text-xs text-black/50">Sem data final, conta até hoje.</span>
        </label>
        <fieldset className="sm:col-span-2">
          <legend className={rotulo}>Metas gerais da campanha (vendas)</legend>
          <p className="text-xs text-black/50">Meta 1, Meta 2… cada uma maior que a anterior. Deixe em branco as que não usar.</p>
          <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <label key={n} className="text-sm text-black/60">
                Meta {n}
                <input type="number" min={1} name={`meta_equipe_${n}`} defaultValue={c?.metas_equipe?.[n - 1] ?? ""} className={campo} />
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          <span className={rotulo}>Meta padrão por vendedor (opcional)</span>
          <input type="number" min={1} name="meta_individual" defaultValue={c?.meta_individual ?? ""} className={campo} />
        </label>
      </div>

      <fieldset>
        <legend className={rotulo}>Produtos que contam</legend>
        <p className="text-xs text-black/50">Na meta geral contam novas compras e renovações aprovadas no período, com ou sem vendedor. Cancelada, reembolsada e chargeback não entram.</p>
        <div className="mt-2 grid gap-1 sm:grid-cols-2">
          {d.produtos.map((p) => (
            <label key={p.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="produtos" value={p.id} defaultChecked={c?.produtos.includes(p.id)} />
              <span className={p.ativo ? "" : "text-black/40"}>{p.nome}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={rotulo}>Meta específica por vendedor (opcional)</legend>
        <p className="text-xs text-black/50">Deixe em branco para usar a meta padrão.</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {d.vendedores.map((v) => (
            <label key={v.id} className="flex items-center justify-between gap-3 text-sm">
              <span className={v.status === "ativa" ? "" : "text-black/40"}>
                {v.nome}
                {v.status !== "ativa" && " (ex-equipe)"}
              </span>
              <input type="number" min={1} name={`meta_v_${v.id}`} defaultValue={c?.metas?.[v.id] ?? ""}
                className="w-24 rounded-lg border border-black/15 px-2 py-1 text-right text-sm" />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="ativa" defaultChecked={c?.ativa ?? true} />
        Campanha ativa (vendedores veem)
      </label>

      <p className="rounded-lg bg-stone-100 px-3 py-2 text-xs text-black/60">
        Bônus: zerado até a nova política de bônus ser definida.
      </p>

      <div className="flex gap-2">
        <button className="rounded-lg bg-marca px-4 py-1.5 text-sm font-medium text-branco hover:bg-marca-forte">Salvar</button>
        <Link href={c ? `/campanhas/${c.id}` : "/campanhas"} className="rounded-lg px-3 py-1.5 text-sm text-black/60 hover:bg-black/5">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
