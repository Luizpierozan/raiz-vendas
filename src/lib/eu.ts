import { criarClienteServidor } from "@/lib/supabase/server";

export type Papel = "admin" | "gestor" | "vendedora";
export type Eu = {
  convidado: boolean;
  email?: string;
  papel?: Papel;
  vendedora?: { id: string; nome: string } | null;
};

/** Quem está logado e qual o papel (gerenciador.eu()). */
export async function buscarEu(): Promise<{ eu: Eu; erro?: string }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.schema("gerenciador").rpc("eu");
  if (error) return { eu: { convidado: false }, erro: error.message };
  return { eu: (data ?? { convidado: false }) as Eu };
}
