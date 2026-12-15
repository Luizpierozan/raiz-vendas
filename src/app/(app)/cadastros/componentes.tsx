"use client";

import { useState } from "react";
import { canalDoCodigo, salvarUsuario, salvarVendedor, statusVendedor } from "./acoes";
import { PAPEIS } from "./tipos";

export type OpcaoVendedor = { id: string; nome: string };

const campo = "rounded-lg border border-black/15 bg-white px-2.5 py-1.5 text-sm";
const botao = "rounded-lg bg-green-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-900";

/** Formulário de convite: o vendedor só aparece quando o papel é vendedor. */
export function ConvidarUsuario({ vendedores }: { vendedores: OpcaoVendedor[] }) {
  const [papel, setPapel] = useState("vendedora");
  return (
    <form action={salvarUsuario} className="grid gap-3 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-[2fr_1fr_1.5fr_auto] sm:items-end">
      <input type="hidden" name="novo" value="1" />
      <label>
        <span className="block text-sm font-medium text-black/70">E-mail Google</span>
        <input name="email" type="email" required placeholder="nome@araizdasolucao.com" className={`${campo} w-full`} />
      </label>
      <label>
        <span className="block text-sm font-medium text-black/70">Papel</span>
        <select name="papel" value={papel} onChange={(e) => setPapel(e.target.value)} className={`${campo} w-full`}>
          {PAPEIS.map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
      </label>
      <label className={papel === "vendedora" ? "" : "invisible"}>
        <span className="block text-sm font-medium text-black/70">Qual vendedor</span>
        <select name="vendedor_id" required={papel === "vendedora"} defaultValue="" className={`${campo} w-full`}>
          <option value="" disabled>
            Escolher…
          </option>
          {vendedores.map((v) => (
            <option key={v.id} value={v.id}>
              {v.nome}
            </option>
          ))}
        </select>
      </label>
      <button className={botao}>Convidar</button>
    </form>
  );
}

/** Linha editável de um usuário: muda papel/vendedor, desativa ou reativa. */
export function EditarUsuario({
  email,
  papel,
  vendedorId,
  ativo,
  vendedores,
  euMesmo,
}: {
  email: string;
  papel: string;
  vendedorId: string | null;
  ativo: boolean;
  vendedores: OpcaoVendedor[];
  euMesmo: boolean;
}) {
  const [p, setP] = useState(papel);
  const [v, setV] = useState(vendedorId ?? "");
  const mudou = p !== papel || (p === "vendedora" && v !== (vendedorId ?? ""));
  if (euMesmo) return <span className="text-xs text-black/40">você</span>;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {ativo && (
        <form action={salvarUsuario} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="email" value={email} />
          <select name="papel" value={p} onChange={(e) => setP(e.target.value)} className="rounded-lg border border-black/15 bg-white px-2 py-1 text-xs">
            {PAPEIS.map(([val, r]) => (
              <option key={val} value={val}>
                {r}
              </option>
            ))}
          </select>
          {p === "vendedora" && (
            <select name="vendedor_id" value={v} onChange={(e) => setV(e.target.value)} className="rounded-lg border border-black/15 bg-white px-2 py-1 text-xs">
              <option value="">Escolher…</option>
              {vendedores.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome}
                </option>
              ))}
            </select>
          )}
          {mudou && <button className="rounded-lg bg-green-800 px-2.5 py-1 text-xs font-medium text-white">Salvar</button>}
        </form>
      )}
      <form action={salvarUsuario}>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="papel" value={papel} />
        <input type="hidden" name="vendedor_id" value={vendedorId ?? ""} />
        <input type="hidden" name="ativo" value={String(!ativo)} />
        <button
          onClick={(e) => {
            if (ativo && !window.confirm(`Desativar ${email}? A pessoa deixa de entrar no Raiz Vendas.`)) e.preventDefault();
          }}
          className="text-xs text-black/60 hover:underline"
        >
          {ativo ? "Desativar" : "Reativar"}
        </button>
      </form>
    </div>
  );
}

function sugerirSck(nome: string) {
  const base = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .slice(0, 3);
  return base ? `ards-${base}` : "";
}

/** Cadastro de vendedor novo: o código SCK é sugerido pelo nome e pode ser trocado. */
export function NovoVendedor({ hoje }: { hoje: string }) {
  const [nome, setNome] = useState("");
  const [sck, setSck] = useState("");
  const [editou, setEditou] = useState(false);
  return (
    <form action={salvarVendedor} className="grid gap-3 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-[1.5fr_1fr_1.5fr_1fr_1fr_auto] sm:items-end">
      <label>
        <span className="block text-sm font-medium text-black/70">Nome completo</span>
        <input
          name="nome"
          required
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            if (!editou) setSck(sugerirSck(e.target.value));
          }}
          className={`${campo} w-full`}
        />
      </label>
      <label>
        <span className="block text-sm font-medium text-black/70">Apelido</span>
        <input name="apelido" className={`${campo} w-full`} />
      </label>
      <label>
        <span className="block text-sm font-medium text-black/70">E-mail</span>
        <input name="email" type="email" placeholder="nome@araizdasolucao.com" className={`${campo} w-full`} />
      </label>
      <label>
        <span className="block text-sm font-medium text-black/70">Código SCK</span>
        <input
          name="sck"
          required
          value={sck}
          onChange={(e) => {
            setSck(e.target.value.toLowerCase());
            setEditou(true);
          }}
          className={`${campo} w-full font-mono`}
        />
      </label>
      <label>
        <span className="block text-sm font-medium text-black/70">Entrada</span>
        <input name="data_entrada" type="date" defaultValue={hoje} className={`${campo} w-full`} />
      </label>
      <button className={botao}>Cadastrar</button>
    </form>
  );
}

/** Desligar (pede o último dia) ou reativar um vendedor. */
export function StatusVendedor({ id, nome, ativo, hoje }: { id: string; nome: string; ativo: boolean; hoje: string }) {
  const [abrir, setAbrir] = useState(false);
  if (!ativo) {
    return (
      <form action={statusVendedor}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="ativo" value="true" />
        <button
          onClick={(e) => {
            if (!window.confirm(`Reativar ${nome}? O código dele volta a valer daqui em diante.`)) e.preventDefault();
          }}
          className="text-xs text-black/60 hover:underline"
        >
          Reativar
        </button>
      </form>
    );
  }
  if (!abrir) {
    return (
      <button type="button" onClick={() => setAbrir(true)} className="text-xs text-red-700 hover:underline">
        Desligar
      </button>
    );
  }
  return (
    <form action={statusVendedor} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="ativo" value="false" />
      <label className="text-xs text-black/60">
        Último dia{" "}
        <input name="ultimo_dia" type="date" defaultValue={hoje} className="rounded border border-black/15 px-1.5 py-0.5 text-xs" />
      </label>
      <button
        onClick={(e) => {
          if (
            !window.confirm(
              `Desligar ${nome}? Vendas depois do último dia com o código dele ficam sem vendedor. As vendas anteriores continuam no nome dele, e o usuário dele é desativado.`,
            )
          )
            e.preventDefault();
        }}
        className="rounded-lg bg-red-700 px-2.5 py-1 text-xs font-medium text-white"
      >
        Confirmar
      </button>
      <button type="button" onClick={() => setAbrir(false)} className="text-xs text-black/50 hover:underline">
        Cancelar
      </button>
    </form>
  );
}

/** Seletor de canal de um código SCK; "Salvar" aparece quando muda. */
export function CanalDoCodigo({
  codigo,
  atual,
  canais,
  vendas,
}: {
  codigo: string;
  atual: number | null;
  canais: { id: number; nome: string }[];
  vendas: number;
}) {
  const [escolha, setEscolha] = useState(atual == null ? "" : String(atual));
  const mudou = escolha !== (atual == null ? "" : String(atual));
  return (
    <form action={canalDoCodigo} className="flex items-center justify-end gap-2">
      <input type="hidden" name="codigo" value={codigo} />
      <select name="canal" value={escolha} onChange={(e) => setEscolha(e.target.value)} className="rounded-lg border border-black/15 bg-white px-2 py-1 text-xs">
        <option value="">— sem canal —</option>
        {canais.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
      {mudou && (
        <button className="rounded-lg bg-green-800 px-2.5 py-1 text-xs font-medium text-white" title={`${vendas} venda(s) aprovada(s) com esse código`}>
          Salvar
        </button>
      )}
    </form>
  );
}
