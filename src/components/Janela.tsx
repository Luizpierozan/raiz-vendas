"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Janela sobre a página atual; fecha com Esc, X ou clique fora (volta no histórico). */
export function Janela({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const caminho = usePathname();
  // Endereço em que a janela abriu: ao voltar para a lista ela some (o Next às vezes mantém o slot montado).
  const [origem] = useState(caminho);
  const aberta = caminho === origem;
  useEffect(() => {
    if (!aberta) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && router.back();
    document.addEventListener("keydown", tecla);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = antes;
    };
  }, [router, aberta]);
  if (!aberta) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-center overflow-y-auto bg-[rgb(0_0_0/0.45)] p-4 backdrop-blur-[2px] sm:p-8"
      onClick={(e) => e.target === e.currentTarget && router.back()}
    >
      <div role="dialog" aria-modal="true" className="relative h-fit w-full max-w-5xl rounded-2xl bg-white p-6 shadow-2xl">
        <div className="absolute right-4 top-4">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Fechar"
            className="rounded-lg px-2 py-1 text-lg leading-none text-black/50 hover:bg-black/5"
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
