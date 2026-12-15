"use client";

import { useState } from "react";
import { FINALIDADE } from "@/lib/formato";
import { classificarOferta } from "../acoes";
import { OPCOES_FINALIDADE } from "../tipos";

/** Seletor de classificação de uma oferta (só admin). Avisa quantas vendas mudam antes de salvar. */
export function ClassificarOferta({
  produto,
  codigo,
  atual,
  vendas,
}: {
  produto: number;
  codigo: string;
  atual: string;
  vendas: number;
}) {
  const [escolha, setEscolha] = useState(atual === "a_classificar" ? "" : atual);
  const mudou = escolha !== "" && escolha !== atual;
  const aviso =
    vendas === 0
      ? `Classificar a oferta ${codigo} como ${FINALIDADE[escolha]}?`
      : `Classificar a oferta ${codigo} como ${FINALIDADE[escolha]}? ${
          vendas === 1 ? "A venda dela muda" : `As ${vendas} vendas dela mudam`
        } junto, de qualquer data, aqui e no Analytics.`;

  return (
    <form action={classificarOferta} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="produto" value={produto} />
      <input type="hidden" name="codigo" value={codigo} />
      <select
        name="finalidade"
        value={escolha}
        onChange={(e) => setEscolha(e.target.value)}
        className="rounded-lg border border-black/15 bg-white px-2 py-1 text-sm"
      >
        {atual === "a_classificar" && (
          <option value="" disabled>
            Escolher…
          </option>
        )}
        {OPCOES_FINALIDADE.map((f) => (
          <option key={f} value={f}>
            {FINALIDADE[f]}
          </option>
        ))}
      </select>
      {mudou && (
        <>
          <button
            type="submit"
            onClick={(e) => {
              if (!window.confirm(aviso)) e.preventDefault();
            }}
            className="rounded-lg bg-green-800 px-3 py-1 text-xs font-medium text-white hover:bg-green-900"
          >
            Salvar
          </button>
          <span className="text-xs text-black/50">
            {vendas === 0 ? "sem vendas" : vendas === 1 ? "muda 1 venda" : `muda ${vendas} vendas`}
          </span>
        </>
      )}
    </form>
  );
}
