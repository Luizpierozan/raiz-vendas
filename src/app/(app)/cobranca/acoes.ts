"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

/** Registra o andamento da cobrança de uma venda. Permissão (vendedor da venda ou admin) no banco. */
export async function registrarCobranca(f: FormData) {
  const transacao = String(f.get("transacao") ?? "");
  const proximo = String(f.get("proximo_contato") ?? "");
  const { error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("cobranca_registrar", {
      p_transacao: transacao,
      p_situacao: String(f.get("situacao") ?? ""),
      p_proximo: proximo || null,
      p_nota: String(f.get("nota") ?? ""),
    });
  const volta = `/cobranca/${encodeURIComponent(transacao)}`;
  if (error) redirect(`${volta}?erro=${encodeURIComponent(error.message)}`);
  redirect(`${volta}?aviso=salvo`);
}
