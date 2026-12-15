import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarData, formatarDataHora, formatarMoeda } from "@/lib/formato";
import { SITUACAO, formatarTelefone, linkWhatsApp } from "./tipos";

type Item = {
  transacao: string;
  produto: string | null;
  comprador: string | null;
  email: string | null;
  telefone: string | null;
  vendedor: string | null;
  canal: string | null;
  sck: string | null;
  parcelas_total: number | null;
  pagas: number;
  atrasadas: number;
  valor_aberto: number;
  ultimo_atraso: string | null;
  situacao: string;
  proximo_contato: string | null;
  ultima_nota: { texto: string | null; autor: string; em: string } | null;
};
type Dados = { papel: string; itens: Item[]; vendedores: { id: string; nome: string }[] };

const FILTROS: [string, string][] = [
  ["abertas", "Em aberto (12 meses)"],
  ["recuperadas", "Recuperadas"],
  ["historico", "Histórico (mais de 1 ano)"],
];
const dia = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");

export default function Cobranca(props: PageProps<"/cobranca">) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando cobrança…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: PageProps<"/cobranca">) {
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const filtro = FILTROS.some(([f]) => f === s("filtro")) ? s("filtro") : "abertas";
  const vendedor = s("vendedor");
  const situacao = s("situacao");
  const { data, error } = await (await criarClienteServidor())
    .schema("gerenciador")
    .rpc("cobranca_listar", {
      p_filtro: filtro,
      p_vendedora: vendedor && vendedor !== "sem" ? vendedor : null,
      p_situacao: situacao || null,
      p_sem_vendedor: vendedor === "sem",
    });
  if (error) return <p className="text-red-700">Não foi possível abrir a cobrança: {error.message}</p>;
  const d = data as Dados;
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const total = d.itens.reduce((a, i) => a + Number(i.valor_aberto ?? 0), 0);
  const paraHoje = d.itens.filter((i) => i.proximo_contato && i.proximo_contato <= hoje).length;
  const aContatar = d.itens.filter((i) => i.situacao === "a_contatar").length;
  const gestao = d.papel === "admin" || d.papel === "gestor";
  const campo = "rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm";
  const url = (f: string) => {
    const q = new URLSearchParams({ filtro: f });
    if (vendedor) q.set("vendedor", vendedor);
    return `/cobranca?${q}`;
  };

  return (
    <>
      <h1 className="text-2xl font-semibold">Cobrança</h1>
      <p className="mt-1 text-sm text-black/60">
        Vendas parceladas com parcela atrasada. Quando a Hotmart avisa que a parcela foi paga, a venda sai da fila sozinha.
      </p>

      <nav className="mt-4 flex flex-wrap gap-1 border-b border-black/10">
        {FILTROS.map(([f, r]) => (
          <Link
            key={f}
            href={url(f)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${f === filtro ? "border-marca font-medium text-marca-texto" : "border-transparent text-black/60 hover:text-black"}`}
          >
            {r}
          </Link>
        ))}
      </nav>

      <form className="mt-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="filtro" value={filtro} />
        {gestao && (
          <label>
            <span className="block text-xs text-black/60">Vendedor</span>
            <select name="vendedor" defaultValue={vendedor} className={campo}>
              <option value="">Todos</option>
              <option value="sem">Sem vendedor (canais)</option>
              {d.vendedores.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
            </select>
          </label>
        )}
        {filtro !== "recuperadas" && (
          <label>
            <span className="block text-xs text-black/60">Situação</span>
            <select name="situacao" defaultValue={situacao} className={campo}>
              <option value="">Todas</option>
              {Object.entries(SITUACAO).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.rotulo}
                </option>
              ))}
            </select>
          </label>
        )}
        <button className="rounded-lg border border-marca px-3 py-1.5 text-sm font-medium text-marca-texto hover:bg-marca-suave">Filtrar</button>
      </form>

      {filtro !== "recuperadas" && (
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Cartao rotulo="Vendas" valor={String(d.itens.length)} />
          <Cartao rotulo="Valor em atraso" valor={formatarMoeda(total)} />
          <Cartao rotulo="A contatar" valor={String(aContatar)} destaque={aContatar > 0} />
          <Cartao rotulo="Contatos para hoje" valor={String(paraHoje)} destaque={paraHoje > 0} />
        </div>
      )}

      {d.itens.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-black/15 p-6 text-center text-sm text-black/50">Nada por aqui.</p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-black/10 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-black/[0.03] text-left text-xs text-black/50">
              <tr>
                <th className="px-3 py-2 font-medium">Comprador</th>
                <th className="px-3 py-2 font-medium">Venda</th>
                <th className="px-3 py-2 font-medium">Parcelas</th>
                <th className="px-3 py-2 text-right font-medium">Em atraso</th>
                <th className="px-3 py-2 font-medium">Situação</th>
                <th className="px-3 py-2 font-medium">Última anotação</th>
              </tr>
            </thead>
            <tbody>
              {d.itens.map((i) => {
                const wa = linkWhatsApp(i.telefone);
                const sit = SITUACAO[i.situacao] ?? SITUACAO.a_contatar;
                const atrasado = i.proximo_contato && i.proximo_contato <= hoje;
                return (
                  <tr key={i.transacao} className="border-t border-black/5 align-top">
                    <td className="px-3 py-2">
                      <Link href={`/cobranca/${encodeURIComponent(i.transacao)}`} className="font-medium text-marca-texto hover:underline">
                        {i.comprador ?? "—"}
                      </Link>
                      <p className="text-xs text-black/60">
                        {formatarTelefone(i.telefone)}
                        {wa && (
                          <a href={wa} target="_blank" rel="noreferrer" className="ml-2 text-emerald-700 hover:underline">
                            WhatsApp
                          </a>
                        )}
                      </p>
                      <p className="text-xs text-black/50">{i.email}</p>
                    </td>
                    <td className="px-3 py-2 text-xs">
                      <p>{i.produto}</p>
                      <p className="text-black/50">{i.vendedor ?? (i.canal ? `Canal: ${i.canal}` : `Sem vendedor${i.sck ? ` (${i.sck})` : ""}`)}</p>
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {i.pagas} de {i.parcelas_total ?? "?"} pagas
                      {i.atrasadas > 0 && <p className="text-red-700">{i.atrasadas} atrasada(s) · última {formatarData(i.ultimo_atraso)}</p>}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{filtro === "recuperadas" ? "—" : formatarMoeda(i.valor_aberto)}</td>
                    <td className="px-3 py-2 text-xs">
                      {filtro === "recuperadas" ? (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">Recuperada</span>
                      ) : (
                        <span className={`rounded-full px-2 py-0.5 font-medium ${sit.cor}`}>{sit.rotulo}</span>
                      )}
                      {i.proximo_contato && (
                        <p className={`mt-1 ${atrasado ? "font-medium text-red-700" : "text-black/50"}`}>Próximo: {dia(i.proximo_contato)}</p>
                      )}
                    </td>
                    <td className="max-w-xs px-3 py-2 text-xs text-black/60">
                      {i.ultima_nota ? (
                        <>
                          <p className="line-clamp-2">{i.ultima_nota.texto ?? "(mudou a situação)"}</p>
                          <p className="text-black/40">{formatarDataHora(i.ultima_nota.em)}</p>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Cartao({ rotulo, valor, destaque }: { rotulo: string; valor: string; destaque?: boolean }) {
  return (
    <div className="rounded-xl border border-black/10 bg-white p-3">
      <p className="text-xs text-black/50">{rotulo}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums ${destaque ? "text-red-700" : ""}`}>{valor}</p>
    </div>
  );
}
