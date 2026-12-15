/** Barra de progresso simples (vendas / meta). */
export function Barra({ valor, meta }: { valor: number; meta: number | null }) {
  if (!meta) return null;
  const pct = Math.min(100, Math.round((valor / meta) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-black/10" title={`${pct}%`}>
      <div className={`h-full rounded-full ${valor >= meta ? "bg-marca" : "bg-marca/55"}`} style={{ width: `${pct}%` }} />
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

export type Nivel = { ordem: number; vendas: number };

/** Próxima meta ainda não batida (ou a última, se todas foram batidas). */
export function proximoNivel(niveis: Nivel[], vendas: number) {
  return niveis.find((n) => vendas < n.vendas) ?? niveis[niveis.length - 1];
}

/** Barra com marcas das metas (Meta 1, Meta 2…). */
export function BarraNiveis({ valor, niveis }: { valor: number; niveis: Nivel[] }) {
  if (niveis.length === 0) return null;
  const topo = niveis[niveis.length - 1].vendas;
  const pct = Math.min(100, (valor / topo) * 100);
  return (
    <div className="pt-5">
      <div className="relative h-3 w-full rounded-full bg-black/10">
        <div className="h-full rounded-full bg-marca" style={{ width: `${pct}%` }} />
        {niveis.map((n) => (
          <div key={n.ordem} className="absolute top-0 h-3 border-l-2 border-branco" style={{ left: `${(n.vendas / topo) * 100}%` }}>
            <span className={`absolute -top-5 whitespace-nowrap ${n.vendas >= topo ? "-translate-x-full pr-1" : "-translate-x-1/2"} text-[11px] ${valor >= n.vendas ? "font-semibold text-emerald-700" : "text-black/50"}`}>
              Meta {n.ordem}: {n.vendas}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
