"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Cria ou edita uma campanha. Permissão (só admin) e validação ficam no banco. */
export async function salvarCampanha(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const metas = [...formData.entries()]
    .filter(([k]) => k.startsWith("meta_v_"))
    .map(([k, v]) => ({ vendedora_id: k.slice(7), meta: String(v).trim() }))
    .filter((m) => m.meta !== "");
  const p = {
    id,
    nome: String(formData.get("nome") ?? ""),
    descricao: String(formData.get("descricao") ?? ""),
    inicio: String(formData.get("inicio") ?? ""),
    fim: String(formData.get("fim") ?? ""),
    metas_equipe: [1, 2, 3, 4].map((n) => String(formData.get(`meta_equipe_${n}`) ?? "").trim()).filter((m) => m !== ""),
    meta_individual: String(formData.get("meta_individual") ?? "").trim(),
    ativa: formData.get("ativa") === "on",
    produtos: formData.getAll("produtos").map(String),
    metas,
  };
  const { data, error } = await (await criarClienteServidor()).schema("gerenciador").rpc("campanha_salvar", { p });
  if (error) {
    const volta = id ? `/campanhas/${id}/editar` : "/campanhas/nova";
    redirect(`${volta}?erro=${encodeURIComponent(error.message)}`);
  }
  redirect(`/campanhas/${data}?aviso=salva`);
}
