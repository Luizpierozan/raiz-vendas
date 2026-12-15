/** Situações da cobrança (valor no banco → rótulo e cor). */
export const SITUACAO: Record<string, { rotulo: string; cor: string }> = {
  a_contatar: { rotulo: "A contatar", cor: "bg-red-100 text-red-800" },
  em_contato: { rotulo: "Em contato", cor: "bg-sky-100 text-sky-800" },
  prometeu_pagar: { rotulo: "Prometeu pagar", cor: "bg-emerald-100 text-emerald-800" },
  sem_retorno: { rotulo: "Sem retorno", cor: "bg-amber-100 text-amber-800" },
  desistiu: { rotulo: "Desistiu", cor: "bg-stone-200 text-stone-700" },
};

export const STATUS_PARCELA: Record<string, { rotulo: string; cor: string }> = {
  paga: { rotulo: "Paga", cor: "text-emerald-800" },
  atrasada: { rotulo: "Atrasada", cor: "text-red-700 font-medium" },
  aguardando: { rotulo: "Aguardando", cor: "text-amber-700" },
  cancelada: { rotulo: "Cancelada", cor: "text-black/50" },
  reembolsada: { rotulo: "Reembolsada", cor: "text-black/50" },
  chargeback: { rotulo: "Chargeback", cor: "text-black/50" },
};

/** Link de WhatsApp a partir do telefone (acrescenta 55 em número brasileiro sem DDI). */
export function linkWhatsApp(tel: string | null | undefined) {
  if (!tel) return null;
  let d = tel.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return d.length >= 12 ? `https://wa.me/${d}` : null;
}

export function formatarTelefone(tel: string | null | undefined) {
  if (!tel) return "—";
  const d = tel.replace(/\D/g, "");
  const m = d.match(/^55(\d{2})(\d{4,5})(\d{4})$/) ?? d.match(/^(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : tel;
}
