"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Fechar, reabrir ou pagar a competência. As regras e a permissão (só admin) ficam no banco. */
export async function acaoFechamento(formData: FormData) {
  const acao = String(formData.get("acao"));
  const competencia = String(formData.get("competencia"));
  const api = (await criarClienteServidor()).schema("gerenciador");

  const chamada =
    acao === "fechar"
      ? api.rpc("fechamento_fechar", { p_competencia: competencia })
      : acao === "reabrir"
        ? api.rpc("fechamento_reabrir", { p_competencia: competencia })
        : acao === "pagar"
          ? api.rpc("fechamento_pagar", { p_competencia: competencia, p_pago_em: String(formData.get("pago_em")) })
          : null;
  if (!chamada) redirect(`/comissoes?competencia=${competencia}&erro=${encodeURIComponent("ação inválida")}`);

  const { error } = await chamada;
  const q = new URLSearchParams({ competencia });
  if (error) q.set("erro", error.message);
  else q.set("aviso", acao === "fechar" ? "fechado" : acao === "reabrir" ? "reaberto" : "pago");
  redirect(`/comissoes?${q.toString()}`);
}
