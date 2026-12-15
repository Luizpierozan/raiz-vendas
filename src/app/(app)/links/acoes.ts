"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Cadastra ou edita um link oficial do catálogo. Só admin; validação no banco. */
export async function salvarLink(formData: FormData) {
  const p = {
    id: String(formData.get("id") ?? ""),
    nome: String(formData.get("nome") ?? ""),
    url: String(formData.get("url") ?? ""),
    ordem: String(formData.get("ordem") ?? ""),
  };
  const { error } = await (await criarClienteServidor()).schema("gerenciador").rpc("link_salvar", { p });
  if (error) redirect(`/links?erro=${encodeURIComponent(error.message)}`);
  redirect("/links?aviso=salvo");
}

/** Tira um link da lista dos vendedores (ou volta). Não apaga. */
export async function ativarLink(formData: FormData) {
  const id = Number(formData.get("id"));
  const ativo = formData.get("ativo") === "true";
  const { error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("link_ativar", { p_id: id, p_ativo: ativo });
  if (error) redirect(`/links?erro=${encodeURIComponent(error.message)}`);
  redirect(`/links?aviso=${ativo ? "ativado" : "arquivado"}`);
}
