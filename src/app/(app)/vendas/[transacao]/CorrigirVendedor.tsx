"use client";

import { useState } from "react";
import { corrigirVendedor } from "../acoes";

/** Formulário de correção do vendedor (só admin). Abre ao clicar, pede motivo e confirma. */
export function CorrigirVendedor({
  transacao,
  atual,
  atualId,
  vendedores,
}: {
  transacao: string;
  atual: string | null;
  atualId: string | null;
  vendedores: { id: string; nome: string; status: string }[];
}) {
  const [aberto, setAberto] = useState(false);
  const [escolha, setEscolha] = useState("");
  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="text-xs text-green-800 hover:underline">
        Corrigir vendedor
      </button>
    );
  }
  const nomeEscolha = escolha === "nenhum" ? "sem vendedor" : vendedores.find((v) => v.id === escolha)?.nome;
  return (
    <form action={corrigirVendedor} className="mt-2 space-y-2 rounded-lg border border-black/10 bg-stone-50 p-3">
      <input type="hidden" name="transacao" value={transacao} />
      <select
        name="vendedor"
        required
        value={escolha}
        onChange={(e) => setEscolha(e.target.value)}
        className="w-full rounded-lg border border-black/15 bg-white px-2 py-1 text-sm"
      >
        <option value="" disabled>
          Vendedor certo…
        </option>
        {vendedores
          .filter((v) => v.id !== atualId)
          .map((v) => (
            <option key={v.id} value={v.id}>
              {v.nome}
              {v.status === "desligada" ? " (desligado)" : ""}
            </option>
          ))}
        {atualId && <option value="nenhum">Sem vendedor</option>}
      </select>
      <textarea
        name="motivo"
        required
        minLength={5}
        rows={2}
        placeholder="Motivo (obrigatório)"
        className="w-full rounded-lg border border-black/15 bg-white px-2 py-1 text-sm"
      />
      <div className="flex gap-2">
        <button
          onClick={(e) => {
            if (
              !window.confirm(
                `Passar esta venda de ${atual ?? "sem vendedor"} para ${nomeEscolha ?? "?"}? A comissão segue a correção (vendas até nov/2026 não mudam a comissão).`,
              )
            )
              e.preventDefault();
          }}
          className="rounded-lg bg-green-800 px-3 py-1 text-xs font-medium text-white"
        >
          Salvar correção
        </button>
        <button type="button" onClick={() => setAberto(false)} className="text-xs text-black/50 hover:underline">
          Cancelar
        </button>
      </div>
    </form>
  );
}
