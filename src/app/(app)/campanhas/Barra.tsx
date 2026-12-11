/** Barra de progresso simples (vendas / meta). */
export function Barra({ valor, meta }: { valor: number; meta: number | null }) {
  if (!meta) return null;
  const pct = Math.min(100, Math.round((valor / meta) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-black/10" title={`${pct}%`}>
      <div className={`h-full rounded-full ${valor >= meta ? "bg-emerald-600" : "bg-green-800"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export const SITUACAO: Record<string, { rotulo: string; cor: string }> = {
  em_andamento: { rotulo: "Em andamento", cor: "bg-emerald-100 text-emerald-800" },
  futura: { rotulo: "Ainda não começou", cor: "bg-sky-100 text-sky-800" },
  encerrada: { rotulo: "Encerrada", cor: "bg-stone-200 text-stone-700" },
  inativa: { rotulo: "Inativa", cor: "bg-stone-200 text-stone-500" },
};

export const dataCurta = (d: string) => d.split("-").reverse().join("/");
