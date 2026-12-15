"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Corrige o vendedor de uma venda (só admin, motivo obrigatório; regras de comissão no banco — sql/030). */
export async function corrigirVendedor(f: FormData) {
  const transacao = String(f.get("transacao") ?? "");
  const vendedor = String(f.get("vendedor") ?? "");
  const { data, error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("venda_corrigir_vendedor", {
      p_transacao: transacao,
      p_vendedora: vendedor === "nenhum" ? null : vendedor,
      p_motivo: String(f.get("motivo") ?? ""),
    });
  const volta = `/vendas/${encodeURIComponent(transacao)}`;
  if (error) redirect(`${volta}?erro=${encodeURIComponent(error.message)}`);
  const r = data as { lancamentos_correcao: number; desfeita: boolean };
  redirect(`${volta}?aviso=${r.desfeita ? "desfeita" : "corrigida"}&lanc=${r.lancamentos_correcao}`);
}
