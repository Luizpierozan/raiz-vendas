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
        {/* eslint-disable-next-line @next/next/no-img-element -- logo estática, sem otimização */}
        <img src="/logo.png" alt="A Raiz da Solução" className="mx-auto mb-3 h-14 w-auto dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-branca.png" alt="A Raiz da Solução" className="mx-auto mb-3 hidden h-14 w-auto dark:block" />
        <h1 className="text-xl font-semibold">Raiz Vendas</h1>
        <p className="mt-2 text-sm text-black/60">Acesso somente para a equipe A Raiz da Solução.</p>
        <button
          onClick={entrar}
          className="mt-6 w-full rounded-lg bg-marca px-4 py-2 font-medium text-branco hover:bg-marca-forte"
        >
          Entrar com Google
        </button>
      </div>
    </main>
  );
}
