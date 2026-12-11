import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarCompetencia, formatarData, formatarDataHora, formatarMoeda } from "@/lib/formato";
import { acaoFechamento } from "./acoes";
import { BotaoConfirmar } from "./BotaoConfirmar";

type Fech = {
  competencia: string;
  status: "aberto" | "fechado" | "pago";
  fechado_em: string | null;
  fechado_por: string | null;
  pago_em: string | null;
  pode_fechar: boolean | null;
  pode_reabrir: boolean | null;
  pode_pagar: boolean | null;
  motivo_bloqueio: string | null;
  total_a_pagar: number;
  vendedores: {
    id: string;
    nome: string;
    comissoes: number;
    estornos_qtd: number;
    bruto: number;
    estornos: number;
    liquido: number;
    a_pagar: number;
    saldo_negativo: boolean;
    de_meses_anteriores: number;
  }[];
  ficam_para_depois: { suspensas: number; em_revisao: number };
};

const ROTULO = { aberto: "Em aberto", fechado: "Fechado — aguardando pagamento", pago: "Pago" };

export async function Fechamento({ competencia, hoje }: { competencia: string; hoje: string }) {
  if (competencia < "2026-12-01") return null; // antes de dez/2026: paga fora do sistema
  const api = (await criarClienteServidor()).schema("gerenciador");
  const { data, error } = await api.rpc("fechamento_ver", { p_competencia: competencia });
  if (error) return <p className="mt-4 text-red-700">Não foi possível carregar o fechamento: {error.message}</p>;
  const f = data as Fech;
  const mes = formatarCompetencia(f.competencia);
  const pendencias = f.ficam_para_depois.suspensas + f.ficam_para_depois.em_revisao;
  const botao = "rounded-lg px-4 py-1.5 text-sm font-medium";

  return (
    <section className="mt-4 rounded-xl border border-black/10 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">
            Fechamento de {mes} · <span className="font-normal text-black/70">{ROTULO[f.status]}</span>
          </h2>
          <p className="mt-1 text-sm text-black/60">
            {f.status === "aberto" && (f.motivo_bloqueio ? `Prévia — ${f.motivo_bloqueio}.` : "Prévia do que será liberado ao fechar.")}
            {f.status !== "aberto" && f.fechado_em && `Fechado em ${formatarDataHora(f.fechado_em)}${f.fechado_por ? ` por ${f.fechado_por.replace("usuario:", "")}` : ""}.`}
            {f.pago_em && ` Pago em ${formatarData(f.pago_em + "T12:00:00")}.`}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs uppercase tracking-wide text-black/50">{f.status === "pago" ? "Total pago" : "Total a pagar"}</p>
          <p className="text-xl font-semibold tabular-nums text-green-900">{formatarMoeda(f.total_a_pagar)}</p>
        </div>
      </div>

      {f.vendedores.length > 0 ? (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-black/50">
              <tr>
                <th className="py-2 pr-3 font-medium">Vendedor</th>
                <th className="px-3 py-2 text-right font-medium">Comissões</th>
                <th className="px-3 py-2 text-right font-medium">Estornos</th>
                <th className="px-3 py-2 text-right font-medium">Saldo</th>
                <th className="py-2 pl-3 text-right font-medium">{f.status === "pago" ? "Pago" : "A pagar"}</th>
              </tr>
            </thead>
            <tbody>
              {f.vendedores.map((v) => (
                <tr key={v.id} className="border-b border-black/5 last:border-0">
                  <td className="py-2 pr-3">
                    <div className="font-medium">{v.nome}</div>
                    <div className="text-xs text-black/50">
                      {v.comissoes} comiss{v.comissoes === 1 ? "ão" : "ões"}
                      {v.de_meses_anteriores > 0 && ` · ${v.de_meses_anteriores} de meses anteriores`}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatarMoeda(v.bruto)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-orange-800">{v.estornos ? formatarMoeda(v.estornos) : "—"}</td>
                  <td className={`px-3 py-2 text-right tabular-nums ${v.saldo_negativo ? "text-red-700" : ""}`}>{formatarMoeda(v.liquido)}</td>
                  <td className="py-2 pl-3 text-right font-medium tabular-nums">
                    {formatarMoeda(v.a_pagar)}
                    {v.saldo_negativo && <div className="text-xs font-normal text-red-700">débito passa para o próximo mês</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-3 text-sm text-black/50">Nenhuma comissão para este fechamento.</p>
      )}

      {pendencias > 0 && (
        <p className="mt-3 text-sm text-amber-800">
          Ficam para o próximo fechamento: {f.ficam_para_depois.suspensas} suspensa(s) por disputa e{" "}
          {f.ficam_para_depois.em_revisao} em revisão.
        </p>
      )}

      {(f.pode_fechar || f.pode_reabrir || f.pode_pagar) && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-black/10 pt-4">
          {f.pode_fechar && (
            <form action={acaoFechamento}>
              <input type="hidden" name="acao" value="fechar" />
              <input type="hidden" name="competencia" value={f.competencia} />
              <BotaoConfirmar
                mensagem={`Fechar ${mes}? Total a pagar: ${formatarMoeda(f.total_a_pagar)}.`}
                className={`${botao} bg-green-800 text-white hover:bg-green-900`}
              >
                Fechar {mes}
              </BotaoConfirmar>
            </form>
          )}
          {f.pode_pagar && (
            <form action={acaoFechamento} className="flex items-center gap-2">
              <input type="hidden" name="acao" value="pagar" />
              <input type="hidden" name="competencia" value={f.competencia} />
              <label className="text-sm text-black/60">
                Pago em{" "}
                <input type="date" name="pago_em" required defaultValue={hoje} max={hoje}
                  className="rounded-lg border border-black/15 px-2 py-1 text-sm" />
              </label>
              <BotaoConfirmar
                mensagem={`Marcar ${mes} como pago (${formatarMoeda(f.total_a_pagar)})? Depois disso não dá para reabrir.`}
                className={`${botao} bg-green-800 text-white hover:bg-green-900`}
              >
                Marcar como pago
              </BotaoConfirmar>
            </form>
          )}
          {f.pode_reabrir && (
            <form action={acaoFechamento}>
              <input type="hidden" name="acao" value="reabrir" />
              <input type="hidden" name="competencia" value={f.competencia} />
              <BotaoConfirmar mensagem={`Reabrir ${mes}? As comissões voltam para "prevista".`}
                className={`${botao} border border-black/15 text-black/70 hover:bg-black/5`}>
                Reabrir
              </BotaoConfirmar>
            </form>
          )}
        </div>
      )}
    </section>
  );
}
