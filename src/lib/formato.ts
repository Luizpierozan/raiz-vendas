const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short" });
const dataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short",
});

export const formatarMoeda = (v: number | null | undefined) => (v == null ? "—" : moeda.format(v));
export const formatarData = (v: string | null | undefined) => (v ? data.format(new Date(v)) : "—");
export const formatarDataHora = (v: string | null | undefined) => (v ? dataHora.format(new Date(v)) : "—");

export function formatarDocumento(d: string | null | undefined) {
  if (!d) return null;
  if (/^\d{11}$/.test(d)) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (/^\d{14}$/.test(d)) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return d;
}

export const STATUS_VENDA: Record<string, { rotulo: string; cor: string }> = {
  aprovada: { rotulo: "Aprovada", cor: "bg-emerald-100 text-emerald-800" },
  completa: { rotulo: "Completa", cor: "bg-emerald-100 text-emerald-800" },
  aguardando_pagamento: { rotulo: "Aguardando pagamento", cor: "bg-amber-100 text-amber-800" },
  inadimplente: { rotulo: "Inadimplente", cor: "bg-red-100 text-red-800" },
  expirada: { rotulo: "Expirada", cor: "bg-stone-200 text-stone-700" },
  cancelada: { rotulo: "Cancelada", cor: "bg-stone-200 text-stone-700" },
  reembolsada: { rotulo: "Reembolsada", cor: "bg-orange-100 text-orange-800" },
  chargeback: { rotulo: "Chargeback", cor: "bg-red-100 text-red-800" },
  em_disputa: { rotulo: "Em disputa", cor: "bg-red-100 text-red-800" },
};

export const FINALIDADE: Record<string, string> = {
  nova_compra: "Nova compra",
  renovacao: "Renovação",
  ingresso: "Ingresso",
  sinal: "Sinal",
  upgrade: "Upgrade",
  outro: "Outro",
  a_classificar: "A classificar",
};

export const FORMA_PAGAMENTO: Record<string, string> = {
  CREDIT_CARD: "Cartão",
  PIX: "Pix",
  BILLET: "Boleto",
  HOTMART_INSTALLMENTS: "Parcelado Hotmart",
  PAYPAL: "PayPal",
  WALLET: "Conta Hotmart",
  NUPAY: "NuPay",
  APPLE_PAY: "Apple Pay",
  GOOGLE_PAY: "Google Pay",
  HYBRID: "Híbrido",
  DIRECT_DEBIT: "Débito",
};

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** "2026-12-01" → "dez/2026" (sem fuso: competência é só ano-mês). */
export function formatarCompetencia(c: string | null | undefined) {
  if (!c) return "—";
  const [a, m] = c.split("-");
  return `${MESES[Number(m) - 1]}/${a}`;
}

export const STATUS_COMISSAO: Record<string, { rotulo: string; cor: string }> = {
  prevista: { rotulo: "Prevista", cor: "bg-sky-100 text-sky-800" },
  liberada: { rotulo: "Liberada", cor: "bg-emerald-100 text-emerald-800" },
  paga: { rotulo: "Paga", cor: "bg-stone-200 text-stone-700" },
  suspensa: { rotulo: "Suspensa", cor: "bg-amber-100 text-amber-800" },
  pendente_revisao: { rotulo: "Em revisão", cor: "bg-amber-100 text-amber-800" },
  cancelada: { rotulo: "Cancelada", cor: "bg-stone-200 text-stone-500" },
  estornada: { rotulo: "Estornada", cor: "bg-orange-100 text-orange-800" },
};

/** Tipo do lançamento de comissão → prefixo mostrado antes da situação. */
export const LANCAMENTO: Record<string, string> = {
  comissao: "",
  estorno: "Estorno · ",
  correcao_comissao: "Correção · ",
  correcao_estorno: "Estorno por correção · ",
};
