"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type ItemMenu = { href: string; rotulo: string; icone: keyof typeof ICONES; aviso?: number; avisoTitulo?: string };

/* Ícones de traço simples, no estilo do gerenciador antigo. */
const ICONES = {
  vendas: <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />,
  comissoes: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5V8m0 8v1.5" />
    </>
  ),
  campanhas: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  cobranca: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M7 15h4" />
    </>
  ),
  links: (
    <>
      <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
      <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
    </>
  ),
  produtos: (
    <>
      <path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z" />
      <path d="M3.3 7 12 12l8.7-5M12 22V12" />
    </>
  ),
  cadastros: (
    <>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
    </>
  ),
  conferencia: <path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />,
};

function Icone({ nome }: { nome: keyof typeof ICONES }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONES[nome]}
    </svg>
  );
}

/** Menu principal no topo; o item da tela atual fica destacado em verde. */
export function Navegacao({ itens }: { itens: ItemMenu[] }) {
  const caminho = usePathname();
  return (
    <nav className="-mx-1 flex gap-0.5 overflow-x-auto px-1 text-[13px] [scrollbar-width:none]">
      {itens.map((i) => {
        const ativo = caminho === i.href || caminho.startsWith(i.href + "/");
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium transition ${
              ativo ? "bg-marca text-branco shadow-sm" : "text-black/60 hover:bg-black/5 hover:text-black"
            }`}
          >
            <Icone nome={i.icone} />
            {i.rotulo}
            {!!i.aviso && (
              <span title={i.avisoTitulo} className="rounded-full bg-red-600 px-1.5 text-[10px] font-semibold leading-4 text-branco">
                {i.aviso}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

/** Menu do usuário: nome, papel, modo claro/escuro e sair. */
export function MenuUsuario({ nome, papel }: { nome: string; papel: string }) {
  const [aberto, setAberto] = useState(false);
  const [escuro, setEscuro] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o tema já aplicado pelo script do <head>
    setEscuro(document.documentElement.classList.contains("dark"));
    const fora = (e: MouseEvent) => caixa.current && !caixa.current.contains(e.target as Node) && setAberto(false);
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, []);
  const trocarTema = () => {
    const novo = !escuro;
    document.documentElement.classList.toggle("dark", novo);
    localStorage.setItem("tema", novo ? "escuro" : "claro");
    setEscuro(novo);
  };
  const iniciais = nome
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <div ref={caixa} className="relative">
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        title={`${nome} · ${papel}`}
        className="flex items-center gap-2 rounded-xl border border-black/10 py-1 pl-1 pr-2 text-left hover:bg-black/5"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-marca text-xs font-semibold text-branco">{iniciais}</span>
        <span className="hidden leading-tight 2xl:block">
          <span className="block max-w-40 truncate text-sm font-medium">{nome}</span>
          <span className="block text-[11px] uppercase tracking-wide text-black/50">{papel}</span>
        </span>
        <span className="text-xs text-black/40">▾</span>
      </button>
      {aberto && (
        <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-black/10 bg-white p-1.5 shadow-xl">
          <div className="border-b border-black/10 px-3 pb-2 pt-1">
            <div className="truncate text-sm font-medium">{nome}</div>
            <div className="text-[11px] uppercase tracking-wide text-black/50">{papel}</div>
          </div>
          <button
            type="button"
            onClick={trocarTema}
            className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-black/5"
          >
            {escuro ? "Modo claro" : "Modo escuro"}
            <span aria-hidden>{escuro ? "☀" : "☾"}</span>
          </button>
          <form action="/sair" method="post">
            <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-black/5 dark:text-red-400">Sair</button>
          </form>
        </div>
      )}
    </div>
  );
}
