"use client";

import { criarClienteNavegador } from "@/lib/supabase/browser";

export default function Login() {
  async function entrar() {
    const supabase = criarClienteNavegador();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <div className="w-full max-w-sm rounded-xl border border-black/10 p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold">Raiz Vendas</h1>
        <p className="mt-2 text-sm text-black/60">Acesso somente para a equipe A Raiz da Solução.</p>
        <button
          onClick={entrar}
          className="mt-6 w-full rounded-lg bg-green-800 px-4 py-2 font-medium text-white hover:bg-green-900"
        >
          Entrar com Google
        </button>
      </div>
    </main>
  );
}
