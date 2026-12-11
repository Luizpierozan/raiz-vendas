import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarDataHora, formatarMoeda } from "@/lib/formato";

type Execucao = {
  id: number;
  modo: string;
  janela_inicio: string;
  inicio: string;
  fim: string | null;
  consultadas: number | null;
  corrigidas: number | null;
  pendencias: { transacao?: string; status?: string; status_api?: string; motivo: string; erro?: string }[];
  erro: string | null;
};
type Correcao = {
  gravado_em: string;
  transacao: string;
  evento: string;
  ocorrido_em: string;
  status_api: string | null;
  fonte: string | null;
  produto: string | null;
  comprador: string | null;
  valor: number | null;
};
type Dados = {
  webhook: {
    ultimo_aviso: string | null;
    avisos_7d: number;
    pendentes: number;
    com_erro: number;
    ultimo_processamento: { em: string; status: string; mensagem: string } | null;
  };
  execucoes: Execucao[];
  correcoes: Correcao[];
};

const EVENTO: Record<string, string> = {
  PURCHASE_APPROVED: "Aprovação",
  PURCHASE_COMPLETE: "Concluída",
  PURCHASE_CANCELED: "Cancelamento",
  PURCHASE_REFUNDED: "Reembolso",
  PURCHASE_CHARGEBACK: "Chargeback",
  PURCHASE_PROTEST: "Disputa",
  PURCHASE_EXPIRED: "Expirada",
};
const MODO: Record<string, string> = { diario: "Diária (120 dias)", completo: "Completa", manual: "Manual" };

export default function Conferencia() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
      <h1 className="text-2xl font-semibold">Conferência com a Hotmart</h1>
      <p className="mt-1 text-sm text-black/60">
        Todo dia às 4h a API da Hotmart é comparada com o banco (últimos 120 dias; domingo, tudo desde set/2025). O que o
        webhook deixou passar é corrigido sozinho e aparece aqui.
      </p>
      <Suspense fallback={<p className="mt-4 text-sm text-black/60">Carregando…</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

async function Conteudo() {
  const res = await (await criarClienteServidor()).schema("gerenciador").rpc("conferencia_ver");
  if (res.error) return <p className="mt-4 text-red-700">Não foi possível carregar: {res.error.message}</p>;
  const d = res.data as Dados;
  const w = d.webhook;
  const ultima = d.execucoes[0];

  return (
    <>
      <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Cartao titulo="Último aviso de compra" valor={w.ultimo_aviso ? formatarDataHora(w.ultimo_aviso) : "nenhum ainda"} nota={`${w.avisos_7d} avisos de compra em 7 dias`} />
        <Cartao
          titulo="Processamento"
          valor={w.pendentes === 0 ? "em dia" : `${w.pendentes} na fila`}
          nota={w.ultimo_processamento ? `última rodada ${formatarDataHora(w.ultimo_processamento.em)}` : "ainda não rodou"}
          alerta={w.com_erro > 0 || w.ultimo_processamento?.status === "failed"}
        />
        <Cartao
          titulo="Última conferência"
          valor={ultima ? (ultima.erro ? "com erro" : `${ultima.corrigidas ?? 0} correções`) : "ainda não rodou"}
          nota={ultima ? `${formatarDataHora(ultima.inicio)} · ${ultima.consultadas ?? 0} transações` : ""}
          alerta={!!ultima?.erro}
        />
        <Cartao titulo="Correções registradas" valor={String(d.correcoes.length)} nota="feitas pela conferência" />
      </section>

      <h2 className="mt-8 text-lg font-semibold">O que foi corrigido</h2>
      {d.correcoes.length === 0 ? (
        <p className="mt-2 rounded-xl border border-dashed border-black/15 p-6 text-center text-sm text-black/50">Nenhuma correção ainda.</p>
      ) : (
        <div className="mt-2 overflow-x-auto rounded-xl border border-black/10 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-black/[.03] text-left text-xs text-black/60">
              <tr>
                <th className="px-3 py-2">Corrigido em</th>
                <th className="px-3 py-2">Transação</th>
                <th className="px-3 py-2">O que faltava</th>
                <th className="px-3 py-2">Data do fato</th>
                <th className="px-3 py-2">Produto</th>
                <th className="px-3 py-2">Comprador</th>
                <th className="px-3 py-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {d.correcoes.map((c) => (
                <tr key={c.transacao + c.evento} className="border-t border-black/5">
                  <td className="px-3 py-2 whitespace-nowrap">{formatarDataHora(c.gravado_em)}</td>
                  <td className="px-3 py-2 font-mono text-xs">{c.transacao}</td>
                  <td className="px-3 py-2">{EVENTO[c.evento] ?? c.evento}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{formatarDataHora(c.ocorrido_em)}</td>
                  <td className="px-3 py-2">{c.produto ?? "—"}</td>
                  <td className="px-3 py-2">{c.comprador ?? "—"}</td>
                  <td className="px-3 py-2 text-right">{formatarMoeda(c.valor)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-8 text-lg font-semibold">Execuções</h2>
      {d.execucoes.length === 0 ? (
        <p className="mt-2 text-sm text-black/50">Nenhuma execução ainda.</p>
      ) : (
        <div className="mt-2 grid gap-2">
          {d.execucoes.map((e) => (
            <div key={e.id} className="rounded-xl border border-black/10 bg-white p-3 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">
                  {MODO[e.modo] ?? e.modo} · {formatarDataHora(e.inicio)}
                </span>
                <span className={e.erro ? "text-red-700" : "text-black/60"}>
                  {e.erro ? `Erro: ${e.erro}` : `${e.consultadas ?? 0} transações conferidas · ${e.corrigidas ?? 0} correções`}
                </span>
              </div>
              {e.pendencias.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs text-amber-800">
                  {e.pendencias.map((p, i) => (
                    <li key={i}>
                      {p.transacao ?? p.status} — {p.motivo}
                      {p.status_api ? ` (Hotmart: ${p.status_api})` : ""}
                      {p.erro ? `: ${p.erro}` : ""}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function Cartao({ titulo, valor, nota, alerta }: { titulo: string; valor: string; nota?: string; alerta?: boolean }) {
  return (
    <div className={`rounded-xl border bg-white p-4 ${alerta ? "border-red-300" : "border-black/10"}`}>
      <p className="text-xs text-black/50">{titulo}</p>
      <p className={`mt-1 text-lg font-semibold ${alerta ? "text-red-700" : ""}`}>{valor}</p>
      {nota && <p className="mt-0.5 text-xs text-black/50">{nota}</p>}
    </div>
  );
}
