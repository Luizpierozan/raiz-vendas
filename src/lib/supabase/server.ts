import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

/** Cliente Supabase para Server Components, Route Handlers e Server Actions (sessão via cookies). */
export async function criarClienteServidor() {
  // O cliente Supabase lê o relógio (validade da sessão): só pode rodar na hora da requisição.
  await io();
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (lista) => {
          try {
            lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Chamado a partir de Server Component: o proxy já renova a sessão.
          }
        },
      },
    },
  );
}
