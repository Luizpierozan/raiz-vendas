import Link from "next/link";
import { Suspense } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarData } from "@/lib/formato";
import { salvarCanal, salvarUsuario, salvarVendedor } from "./acoes";
import { CanalDoCodigo, ConvidarUsuario, EditarUsuario, NovoVendedor, StatusVendedor } from "./componentes";
import { PAPEIS } from "./tipos";

type Usuario = {
  email: string;
  papel: string;
  ativo: boolean;
  entrou: boolean;
  vendedor_id: string | null;
  vendedor: string | null;
};
type Vendedor = {
  id: string;
  nome: string;
  apelido: string | null;
  email: string | null;
  status: string;
  data_entrada: string | null;
  data_saida: string | null;
  codigos: { codigo: string; valido_de: string; valido_ate: string | null }[] | null;
  vendas: number;
  ultima_venda: string | null;
  usuario: string | null;
};
type Canal = { id: number; nome: string; grupo: string | null; codigos: number };
type Codigo = { codigo: string; tipo: string; canal_id: number | null; vendas: number; ultima: string | null };
type Dados = { pode_editar: boolean; eu: string; usuarios: Usuario[]; vendedores: Vendedor[]; canais: Canal[]; codigos: Codigo[] };

const ABAS: [string, string][] = [
  ["usuarios", "Usuários"],
  ["vendedores", "Vendedores"],
  ["canais", "Canais"],
];
const NOME_PAPEL = Object.fromEntries(PAPEIS);
/** Data sem hora (AAAA-MM-DD) em dd/mm/aaaa, sem mexer em fuso. */
const dia = (d: string | null) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "—");
const th = "px-3 py-2 font-medium";
const td = "px-3 py-2";

export default function Cadastros(props: PageProps<"/cadastros">) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-6">
      <Suspense fallback={<p className="text-sm text-black/60">Carregando cadastros…</p>}>
        <Conteudo {...props} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ searchParams }: PageProps<"/cadastros">) {
  const sp = await searchParams;
  const aba = typeof sp.aba === "string" && ABAS.some(([a]) => a === sp.aba) ? sp.aba : "usuarios";
  const { data, error } = await (await criarClienteServidor()).schema("gerenciador").rpc("cadastros_ver");
  if (error) return <p className="text-red-700">Não foi possível abrir os cadastros: {error.message}</p>;
  const d = data as Dados;
  const aviso = typeof sp.aviso === "string" ? sp.aviso : null;
  const erro = typeof sp.erro === "string" ? sp.erro : null;
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const ativos = d.vendedores.filter((v) => v.status === "ativa").map((v) => ({ id: v.id, nome: v.nome }));

  return (
    <>
      <h1 className="text-2xl font-semibold">Cadastros</h1>
      {!d.pode_editar && <p className="mt-1 text-sm text-black/60">Só o administrador altera os cadastros.</p>}
      <nav className="mt-4 flex gap-1 border-b border-black/10">
        {ABAS.map(([a, r]) => (
          <Link
            key={a}
            href={`/cadastros?aba=${a}`}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${a === aba ? "border-green-800 font-medium text-green-900" : "border-transparent text-black/60 hover:text-black"}`}
          >
            {r}
          </Link>
        ))}
      </nav>
      {aviso && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{aviso}</p>}
      {erro && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-900">Não foi possível salvar: {erro}</p>}

      {aba === "usuarios" && <Usuarios d={d} ativos={ativos} />}
      {aba === "vendedores" && <Vendedores d={d} hoje={hoje} />}
      {aba === "canais" && <Canais d={d} />}
    </>
  );
}

function Usuarios({ d, ativos }: { d: Dados; ativos: { id: string; nome: string }[] }) {
  return (
    <section className="mt-4 space-y-4">
      {d.pode_editar && (
        <>
          <p className="text-sm text-black/60">
            Cadastre o e-mail Google da pessoa e avise para ela entrar em raiz-vendas.vercel.app com esse e-mail. O sistema não manda
            e-mail.
          </p>
          <ConvidarUsuario vendedores={ativos} />
        </>
      )}
      <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-black/[0.03] text-left text-xs text-black/50">
            <tr>
              <th className={th}>E-mail</th>
              <th className={th}>Papel</th>
              <th className={th}>Vendedor</th>
              <th className={th}>Situação</th>
              {d.pode_editar && <th className={th} />}
            </tr>
          </thead>
          <tbody>
            {d.usuarios.map((u) => (
              <tr key={u.email} className={`border-t border-black/5 ${u.ativo ? "" : "text-black/40"}`}>
                <td className={td}>{u.email}</td>
                <td className={td}>{NOME_PAPEL[u.papel] ?? u.papel}</td>
                <td className={td}>{u.vendedor ?? "—"}</td>
                <td className={td}>
                  {!u.ativo ? (
                    "Desativado"
                  ) : u.entrou ? (
                    <span className="text-emerald-800">Ativo</span>
                  ) : (
                    <span className="text-amber-700">Aguardando o primeiro login</span>
                  )}
                </td>
                {d.pode_editar && (
                  <td className={`${td} text-right`}>
                    <EditarUsuario
                      email={u.email}
                      papel={u.papel}
                      vendedorId={u.vendedor_id}
                      ativo={u.ativo}
                      vendedores={ativos}
                      euMesmo={u.email === d.eu}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Vendedores({ d, hoje }: { d: Dados; hoje: string }) {
  return (
    <section className="mt-4 space-y-4">
      {d.pode_editar && <NovoVendedor hoje={hoje} />}
      <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-black/[0.03] text-left text-xs text-black/50">
            <tr>
              <th className={th}>Vendedor</th>
              <th className={th}>Código SCK</th>
              <th className={th}>Período</th>
              <th className={`${th} text-right`}>Vendas aprovadas</th>
              <th className={th}>Última venda</th>
              <th className={th}>Usuário</th>
              {d.pode_editar && <th className={th} />}
            </tr>
          </thead>
          <tbody>
            {d.vendedores.map((v) => {
              const ativo = v.status === "ativa";
              return (
                <tr key={v.id} className={`border-t border-black/5 align-top ${ativo ? "" : "text-black/45"}`}>
                  <td className={td}>
                    <p className="font-medium">{v.nome}</p>
                    {v.apelido && <p className="text-xs text-black/50">{v.apelido}</p>}
                    {d.pode_editar && (
                      <details className="mt-1 text-xs">
                        <summary className="cursor-pointer text-black/50 hover:text-black">Editar</summary>
                        <form action={salvarVendedor} className="mt-2 grid gap-1.5">
                          <input type="hidden" name="id" value={v.id} />
                          <input name="nome" defaultValue={v.nome} required className="rounded border border-black/15 px-2 py-1" />
                          <input name="apelido" defaultValue={v.apelido ?? ""} placeholder="Apelido" className="rounded border border-black/15 px-2 py-1" />
                          <input name="email" type="email" defaultValue={v.email ?? ""} placeholder="E-mail" className="rounded border border-black/15 px-2 py-1" />
                          <button className="justify-self-start rounded bg-green-800 px-2.5 py-1 font-medium text-white">Salvar</button>
                        </form>
                      </details>
                    )}
                  </td>
                  <td className={`${td} font-mono text-xs`}>
                    {(v.codigos ?? []).map((c) => (
                      <p key={c.codigo + c.valido_de}>
                        {c.codigo}
                        {c.valido_ate && <span className="font-sans text-black/40"> até {dia(c.valido_ate)}</span>}
                      </p>
                    ))}
                  </td>
                  <td className={`${td} text-xs`}>
                    {ativo ? (
                      <>{v.data_entrada ? `desde ${dia(v.data_entrada)}` : "Ativo"}</>
                    ) : (
                      <>
                        Desligado{v.data_saida ? ` em ${dia(v.data_saida)}` : ""}
                      </>
                    )}
                  </td>
                  <td className={`${td} text-right tabular-nums`}>{v.vendas}</td>
                  <td className={`${td} text-xs`}>{formatarData(v.ultima_venda)}</td>
                  <td className={`${td} text-xs`}>
                    {v.usuario ? (
                      v.usuario
                    ) : ativo && v.email && d.pode_editar ? (
                      <form action={salvarUsuario}>
                        <input type="hidden" name="aba" value="vendedores" />
                        <input type="hidden" name="novo" value="1" />
                        <input type="hidden" name="email" value={v.email} />
                        <input type="hidden" name="papel" value="vendedora" />
                        <input type="hidden" name="vendedor_id" value={v.id} />
                        <button className="text-green-800 hover:underline" title={`Convidar ${v.email}`}>
                          Convidar
                        </button>
                      </form>
                    ) : (
                      <span className="text-black/40">—</span>
                    )}
                  </td>
                  {d.pode_editar && (
                    <td className={`${td} text-right`}>
                      <StatusVendedor id={v.id} nome={v.nome} ativo={ativo} hoje={hoje} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Canais({ d }: { d: Dados }) {
  const nomeCanal = Object.fromEntries(d.canais.map((c) => [c.id, c.nome]));
  const ligados = d.codigos.filter((c) => c.canal_id != null).length;
  return (
    <section className="mt-4 space-y-4">
      <p className="text-sm text-black/60">
        Códigos SCK que não são de vendedor (links de WhatsApp, Instagram, live…). Crie canais e ligue cada código a um canal. Por
        enquanto isso só organiza aqui; o Analytics não muda. {ligados} de {d.codigos.length} códigos já têm canal.
      </p>
      {d.pode_editar && (
        <form action={salvarCanal} className="flex flex-wrap items-end gap-3 rounded-xl border border-black/10 bg-white p-4">
          <label>
            <span className="block text-sm font-medium text-black/70">Novo canal</span>
            <input name="nome" required placeholder="Ex.: WhatsApp" className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm" />
          </label>
          <label>
            <span className="block text-sm font-medium text-black/70">Grupo (opcional)</span>
            <input name="grupo" placeholder="Ex.: Orgânico" className="rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm" />
          </label>
          <button className="rounded-lg bg-green-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-900">Criar canal</button>
          {d.canais.length > 0 && (
            <p className="w-full text-xs text-black/50">
              Canais: {d.canais.map((c) => `${c.nome}${c.grupo ? ` (${c.grupo})` : ""} · ${c.codigos} código(s)`).join(" — ")}
            </p>
          )}
        </form>
      )}
      <div className="overflow-x-auto rounded-xl border border-black/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-black/[0.03] text-left text-xs text-black/50">
            <tr>
              <th className={th}>Código</th>
              <th className={`${th} text-right`}>Vendas aprovadas</th>
              <th className={th}>Último pedido</th>
              <th className={`${th} text-right`}>Canal</th>
            </tr>
          </thead>
          <tbody>
            {d.codigos.map((c) => (
              <tr key={c.codigo} className="border-t border-black/5">
                <td className={`${td} font-mono text-xs`}>{c.codigo}</td>
                <td className={`${td} text-right tabular-nums`}>{c.vendas}</td>
                <td className={`${td} text-xs`}>{formatarData(c.ultima)}</td>
                <td className={`${td} text-right`}>
                  {d.pode_editar ? (
                    <CanalDoCodigo codigo={c.codigo} atual={c.canal_id} canais={d.canais} vendas={c.vendas} />
                  ) : (
                    <span className="text-xs">{c.canal_id != null ? nomeCanal[c.canal_id] : "—"}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
