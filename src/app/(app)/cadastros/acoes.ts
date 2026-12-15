"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

// Permissão (só admin) e validações ficam no banco (docs/sql/028). Aqui só repassa e volta para a aba.

const texto = (f: FormData, k: string) => String(f.get(k) ?? "");

function voltar(aba: string, erro: { message: string } | null, aviso: string): never {
  if (erro) redirect(`/cadastros?aba=${aba}&erro=${encodeURIComponent(erro.message)}`);
  redirect(`/cadastros?aba=${aba}&aviso=${encodeURIComponent(aviso)}`);
}

async function api() {
  return (await criarClienteServidor()).schema("gerenciador");
}

/** Convida ou altera um usuário (e-mail Google + papel). */
export async function salvarUsuario(f: FormData) {
  const p = {
    email: texto(f, "email"),
    papel: texto(f, "papel"),
    vendedor_id: texto(f, "vendedor_id"),
    ativo: texto(f, "ativo") || "true",
  };
  const { error } = await (await api()).rpc("usuario_salvar", { p });
  const novo = texto(f, "novo") === "1";
  voltar(
    texto(f, "aba") || "usuarios",
    error,
    novo
      ? `Convite cadastrado. Avise a pessoa para entrar com o Google usando ${p.email.trim().toLowerCase()}.`
      : p.ativo === "false"
        ? "Usuário desativado."
        : "Usuário salvo.",
  );
}

/** Cadastra um vendedor novo (com código SCK) ou edita nome, apelido e e-mail. */
export async function salvarVendedor(f: FormData) {
  const p = {
    id: texto(f, "id"),
    nome: texto(f, "nome"),
    apelido: texto(f, "apelido"),
    email: texto(f, "email"),
    sck: texto(f, "sck"),
    data_entrada: texto(f, "data_entrada"),
  };
  const { error } = await (await api()).rpc("vendedor_salvar", { p });
  voltar("vendedores", error, p.id ? "Vendedor salvo." : `Vendedor cadastrado com o código ${p.sck.trim().toLowerCase()}.`);
}

/** Desliga (com o último dia em que o código vale) ou reativa um vendedor. */
export async function statusVendedor(f: FormData) {
  const ativo = texto(f, "ativo") === "true";
  const { error } = await (await api()).rpc("vendedor_status", {
    p_id: texto(f, "id"),
    p_ativo: ativo,
    p_ultimo_dia: texto(f, "ultimo_dia") || null,
  });
  voltar("vendedores", error, ativo ? "Vendedor reativado." : "Vendedor desligado.");
}

/** Cria ou renomeia um canal. */
export async function salvarCanal(f: FormData) {
  const p = { id: texto(f, "id"), nome: texto(f, "nome"), grupo: texto(f, "grupo") };
  const { error } = await (await api()).rpc("canal_salvar", { p });
  voltar("canais", error, p.id ? "Canal salvo." : "Canal criado.");
}

/** Liga um código SCK solto a um canal (ou tira). */
export async function canalDoCodigo(f: FormData) {
  const codigo = texto(f, "codigo");
  const canal = texto(f, "canal");
  const { data, error } = await (await api()).rpc("codigo_canal", {
    p_codigo: codigo,
    p_canal: canal ? Number(canal) : null,
  });
  const n = typeof data === "number" ? data : 0;
  voltar("canais", error, `Código ${codigo} ${canal ? "ligado ao canal" : "sem canal"} (${n} venda(s) atualizada(s)).`);
}
