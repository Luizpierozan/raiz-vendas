"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Recarrega os dados da página a cada `minutos` e mostra quando foi a última vez. */
export function AutoAtualizar({ minutos = 5, desde }: { minutos?: number; desde: string }) {
  const router = useRouter();
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => router.refresh(), minutos * 60_000);
    const r = setInterval(() => setAgora(Date.now()), 30_000);
    return () => {
      clearInterval(t);
      clearInterval(r);
    };
  }, [router, minutos]);
  const min = Math.max(0, Math.round((agora - new Date(desde).getTime()) / 60_000));
  const hora = new Date(desde).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  return (
    <span className="text-xs text-black/50">
      Atualizado às {hora}
      {min > 0 ? ` (há ${min} min)` : ""} · atualiza sozinho a cada {minutos} min
    </span>
  );
}
