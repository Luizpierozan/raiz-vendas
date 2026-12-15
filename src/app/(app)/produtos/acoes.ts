"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Classifica uma oferta. Permissão (só admin) e validação ficam no banco; todas as vendas da oferta vão junto. */
export async function classificarOferta(formData: FormData) {
  const produto = String(formData.get("produto") ?? "");
  const codigo = String(formData.get("codigo") ?? "");
  const finalidade = String(formData.get("finalidade") ?? "");
  const { data, error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("oferta_classificar", { p_codigo: codigo, p_finalidade: finalidade });
  const volta = `/produtos/${produto}`;
  if (error) redirect(`${volta}?erro=${encodeURIComponent(error.message)}`);
  const r = data as { mudou: boolean; vendas_alteradas: number };
  redirect(`${volta}?oferta=${encodeURIComponent(codigo)}&vendas=${r.mudou ? r.vendas_alteradas : -1}`);
}
