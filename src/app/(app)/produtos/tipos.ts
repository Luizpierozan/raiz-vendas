export const TIPO_PRODUTO: Record<string, string> = {
  curso: "Curso",
  evento_presencial: "Evento presencial",
  mentoria: "Mentoria",
  sinal: "Sinal",
  produto: "Produto",
  produto_entrada: "Produto de entrada",
  personalizavel: "Personalizável",
};

/** Finalidades que o administrador pode escolher (a_classificar não volta). */
export const OPCOES_FINALIDADE = ["nova_compra", "renovacao", "ingresso", "sinal", "upgrade", "outro"] as const;

export const COR_FINALIDADE: Record<string, string> = {
  nova_compra: "bg-emerald-100 text-emerald-800",
  renovacao: "bg-sky-100 text-sky-800",
  ingresso: "bg-violet-100 text-violet-800",
  sinal: "bg-stone-200 text-stone-700",
  upgrade: "bg-amber-100 text-amber-800",
  outro: "bg-stone-200 text-stone-500",
  a_classificar: "bg-red-100 text-red-800",
};
