import Link from "next/link";
import { formatarMoeda } from "@/lib/formato";
import { Barra, dataCurta, type Nivel } from "./Barra";

/** Dados de gerenciador.campanha_painel (sql/033). Receita/comissão vêm null para vendedor. */
export type PainelDados = {
  gestao: boolean;
  atualizado_em: string;
  numeros: {
    vendas_total: number;
    vendas_vendedor: number;
    novas_total: number;
    vendas_validas: number;
    receita_total: number | null;
    receita_meta: number | null;
    comissoes: number | null;
  };
  quebra: {
    novas: number;
    renovacoes: number;
    outras: number;
    a_classificar: number;
    canceladas: number;
    reembolsos: number;
    pendentes: number;
    parcelas: number;
    parcelas_receita: number | null;
  };
  por_dia: { dia: string; total: number; meta: number; novas: number; por_vendedor: Record<string, number> }[];
  vendedores: {
    id: string;
    nome: string;
    status: string;
    vendas: number;
    receita: number;
    comissao: number;
    ultima: string | null;
    meta: number | null;
    meta_especifica: number | null;
  }[];
};

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");

function Cartao({ rotulo, valor, detalhe, grande }: { rotulo: string; valor: string; detalhe?: string; grande?: boolean }) {
  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <p className="text-xs uppercase tracking-wide text-black/50">{rotulo}</p>
      <p className={`mt-1 whitespace-nowrap font-semibold tabular-nums ${grande ? "text-[clamp(1.5rem,2.2vw,2.5rem)]" : "text-2xl"}`}>{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs text-black/50">{detalhe}</p>}
    </div>
  );
}

/** Números principais da campanha. */
export function Numeros({ d, metas, grande }: { d: PainelDados; metas: Nivel[]; grande?: boolean }) {
  const n = d.numeros;
  const topo = metas.length ? metas[metas.length - 1].vendas : null;
  const proxima = metas.find((m) => n.vendas_total < m.vendas);
  return (
    <div className={`grid gap-3 ${d.gestao ? "sm:grid-cols-3 lg:grid-cols-6" : "sm:grid-cols-3"}`}>
      <Cartao
        grande={grande}
        rotulo="Vendas totais"
        valor={String(n.vendas_total)}
        detalhe={proxima ? `faltam ${proxima.vendas - n.vendas_total} para a Meta ${proxima.ordem}` : topo ? "todas as metas batidas" : "novas compras e renovações"}
      />
      <Cartao grande={grande} rotulo="Meta alcançada" valor={topo ? pct(n.vendas_total, topo) : "—"} detalhe={topo ? `da última meta (${topo})` : "sem meta geral"} />
      <Cartao
        grande={grande}
        rotulo="Com vendedor"
        valor={pct(n.vendas_vendedor, n.novas_total)}
        detalhe={`${n.vendas_vendedor} de ${n.novas_total} novas compras tiveram vendedor`}
      />
      {d.gestao && (
        <>
          <Cartao grande={grande} rotulo="Receita total" valor={formatarMoeda(n.receita_total)} detalhe={`${n.vendas_validas} vendas aprovadas dos produtos`} />
          <Cartao grande={grande} rotulo="Receita com vendedor" valor={formatarMoeda(n.receita_meta)} detalhe="novas compras com vendedor" />
          <Cartao grande={grande} rotulo="Comissões" valor={formatarMoeda(n.comissoes)} detalhe={`${pct(n.comissoes ?? 0, n.receita_meta ?? 0)} da receita com vendedor · bônus zerado`} />
        </>
      )}
    </div>
  );
}

/** Quebra das vendas dos produtos da campanha no período. */
export function Quebra({ d }: { d: PainelDados }) {
  const q = d.quebra;
  const itens: [string, number, string?][] = [
    ["Novas compras", q.novas],
    ["Renovações", q.renovacoes],
    ["Outras finalidades", q.outras],
    ["A classificar", q.a_classificar, q.a_classificar ? "classificar em Produtos" : undefined],
    ["Pendentes", q.pendentes, "aguardando pagamento ou em disputa"],
    ["Canceladas", q.canceladas, "inclui expiradas"],
    ["Reembolsos", q.reembolsos, "inclui chargeback"],
    ["Parcelas recebidas", q.parcelas, q.parcelas_receita != null ? formatarMoeda(q.parcelas_receita) : "da 2ª em diante"],
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-black/10 bg-black/10 sm:grid-cols-4">
      {itens.map(([r, v, det]) => (
        <div key={r} className="bg-white px-4 py-3">
          <p className="text-xs text-black/50">{r}</p>
          <p className="text-xl font-semibold tabular-nums">{v}</p>
          {det && <p className="text-[11px] text-black/40">{det}</p>}
        </div>
      ))}
    </div>
  );
}

/** Vendas por dia (barras) e acumulado com as metas (linha) — uma série por gráfico, mesmo eixo. */
export function Graficos({ d, metas, vendedor, grande }: { d: PainelDados; metas: Nivel[]; vendedor?: string; grande?: boolean }) {
  const serie = d.por_dia.map((p) => ({ dia: p.dia, n: vendedor ? (p.por_vendedor[vendedor] ?? 0) : p.total }));
  if (serie.length === 0) return null;
  const acum = serie.reduce<{ dia: string; n: number }[]>((ac, p) => [...ac, { dia: p.dia, n: (ac.at(-1)?.n ?? 0) + p.n }], []);
  const soma = acum.at(-1)?.n ?? 0;
  const L = 720, A = grande ? 220 : 160, mE = 28, mB = 22, mT = 10;
  const w = L - mE - 8, h = A - mB - mT;
  const maxDia = Math.max(1, ...serie.map((s) => s.n));
  const metasVis = vendedor ? [] : metas;
  const maxAc = Math.max(1, soma, ...metasVis.map((m) => m.vendas));
  const passo = w / serie.length;
  const larg = Math.max(2, Math.min(28, passo - 2));
  const x = (i: number) => mE + passo * i + passo / 2;
  const marcas = (max: number) => [...new Set([0, Math.round(max / 2), max])];
  const rotDia = (i: number) => serie.length <= 12 || i % Math.ceil(serie.length / 8) === 0 || i === serie.length - 1;
  const eixoX = (
    <>
      {serie.map((s, i) =>
        rotDia(i) ? (
          <text key={s.dia} x={x(i)} y={A - 6} textAnchor="middle" className="fill-black/45 text-[10px]">
            {dataCurta(s.dia).slice(0, 5)}
          </text>
        ) : null,
      )}
    </>
  );
  const linhasGrade = (max: number) =>
    marcas(max).map((m) => {
      const y = mT + h - (m / max) * h;
      return (
        <g key={m}>
          <line x1={mE} x2={L - 8} y1={y} y2={y} className="stroke-black/10" strokeWidth={1} />
          <text x={mE - 6} y={y + 3} textAnchor="end" className="fill-black/45 text-[10px]">
            {m}
          </text>
        </g>
      );
    });
  const ponto = (i: number, v: number) => `${x(i)},${mT + h - (v / maxAc) * h}`;
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <figure className="rounded-xl border border-black/10 bg-white p-4">
        <figcaption className="text-sm font-medium">Vendas por dia</figcaption>
        <svg viewBox={`0 0 ${L} ${A}`} className="mt-2 w-full" role="img" aria-label="Vendas da meta por dia">
          {linhasGrade(maxDia)}
          {serie.map((s, i) => {
            const alt = (s.n / maxDia) * h;
            return (
              <g key={s.dia}>
                <rect x={x(i) - passo / 2} y={mT} width={passo} height={h} fill="transparent">
                  <title>{`${dataCurta(s.dia)}: ${s.n} venda(s)`}</title>
                </rect>
                {s.n > 0 && (
                  <path
                    d={`M${x(i) - larg / 2},${mT + h} v${-(alt - Math.min(4, alt))} q0,${-Math.min(4, alt)} ${Math.min(4, larg / 2)},${-Math.min(4, alt)} h${larg - 2 * Math.min(4, larg / 2)} q${Math.min(4, larg / 2)},0 ${Math.min(4, larg / 2)},${Math.min(4, alt)} v${alt - Math.min(4, alt)} z`}
                    className="pointer-events-none fill-marca"
                  />
                )}
              </g>
            );
          })}
          {eixoX}
        </svg>
      </figure>
      <figure className="rounded-xl border border-black/10 bg-white p-4">
        <figcaption className="text-sm font-medium">Acumulado{metasVis.length ? " e metas" : ""}</figcaption>
        <svg viewBox={`0 0 ${L} ${A}`} className="mt-2 w-full" role="img" aria-label="Vendas acumuladas na campanha">
          {linhasGrade(maxAc)}
          {metasVis.map((m) => {
            const y = mT + h - (m.vendas / maxAc) * h;
            return (
              <g key={m.ordem}>
                <line x1={mE} x2={L - 8} y1={y} y2={y} className="stroke-black/35" strokeWidth={1} strokeDasharray="4 4" />
                <text x={L - 10} y={y - 4} textAnchor="end" className="fill-black/60 text-[10px]">
                  Meta {m.ordem}: {m.vendas}
                </text>
              </g>
            );
          })}
          <polyline points={acum.map((p, i) => ponto(i, p.n)).join(" ")} fill="none" className="stroke-marca" strokeWidth={2} strokeLinejoin="round" />
          {acum.map((p, i) => (
            <g key={p.dia}>
              <rect x={x(i) - passo / 2} y={mT} width={passo} height={h} fill="transparent">
                <title>{`${dataCurta(p.dia)}: ${p.n} no total`}</title>
              </rect>
            </g>
          ))}
          {acum.length > 0 && (
            <circle cx={x(acum.length - 1)} cy={mT + h - (soma / maxAc) * h} r={4} className="fill-marca stroke-white" strokeWidth={2} />
          )}
          {eixoX}
        </svg>
      </figure>
    </div>
  );
}

/** Ranking por vendedor com metas, receita e comissão (as duas últimas só para gestão). */
export function Ranking({
  d,
  inicio,
  fim,
  grande,
}: {
  d: PainelDados;
  inicio: string;
  fim: string | null;
  grande?: boolean;
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
      <table className={`w-full ${grande ? "text-base" : "text-sm"}`}>
        <thead className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-black/50">
          <tr>
            <th className="w-10 px-3 py-2 font-medium">#</th>
            <th className="px-3 py-2 font-medium">Vendedor</th>
            <th className="px-3 py-2 text-right font-medium">Vendas</th>
            <th className="px-3 py-2 text-right font-medium">Meta</th>
            <th className="w-1/4 px-3 py-2 font-medium">Progresso</th>
            <th className="px-3 py-2 text-right font-medium">Receita</th>
            <th className="px-3 py-2 text-right font-medium">Comissão</th>
            <th className="px-3 py-2 text-right font-medium">Última venda</th>
          </tr>
        </thead>
        <tbody>
          {d.vendedores.length === 0 && (
            <tr>
              <td colSpan={8} className="px-3 py-6 text-center text-black/50">
                Nenhuma venda com vendedor ainda.
              </td>
            </tr>
          )}
          {d.vendedores.map((v, i) => (
            <tr key={v.id} className="border-b border-black/5 last:border-0">
              <td className="px-3 py-2 tabular-nums text-black/50">{v.vendas > 0 ? i + 1 : "—"}</td>
              <td className="px-3 py-2">
                {grande ? (
                  <span className="font-medium">{v.nome}</span>
                ) : (
                  <Link
                    href={`/vendas?f=1&vendedora=${v.id}&finalidade=nova_compra&de=${inicio}${fim ? `&ate=${fim}` : ""}`}
                    className="font-medium hover:underline"
                  >
                    {v.nome}
                  </Link>
                )}
                {v.status !== "ativa" && <span className="ml-1 text-xs text-black/40">(ex-equipe)</span>}
              </td>
              <td className="px-3 py-2 text-right font-semibold tabular-nums">{v.vendas}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {v.meta ?? "—"}
                {v.meta_especifica && <div className="text-xs text-black/40">específica</div>}
              </td>
              <td className="px-3 py-2">
                <Barra valor={v.vendas} meta={v.meta} />
                {v.meta && <p className="mt-1 text-xs text-black/50">{v.vendas >= v.meta ? "meta batida" : `faltam ${v.meta - v.vendas}`}</p>}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatarMoeda(v.receita)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{formatarMoeda(v.comissao)}</td>
              <td className="whitespace-nowrap px-3 py-2 text-right text-black/60">{v.ultima ? dataCurta(v.ultima) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
