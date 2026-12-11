// Webhook novo da Hotmart (roda em paralelo ao antigo).
// Confere o hottok (header X-HOTMART-HOTTOK) e grava o evento em hotmart.eventos via
// hotmart.receber_webhook(). O processamento roda por agendamento (pg_cron, a cada 10 min).
// Secret necessário: HOTMART_HOTTOK (Supabase → Edge Functions → Secrets).
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });

function iguais(a: string, b: string) {
  const ea = new TextEncoder().encode(a);
  const eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let d = 0;
  for (let i = 0; i < ea.length; i++) d |= ea[i] ^ eb[i];
  return d === 0;
}

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { erro: "use POST" });

  const esperado = Deno.env.get("HOTMART_HOTTOK");
  if (!esperado) return json(503, { erro: "webhook ainda não configurado" });
  const recebido = req.headers.get("x-hotmart-hottok") ?? "";
  if (!iguais(recebido, esperado)) return json(401, { erro: "hottok inválido" });

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json(400, { erro: "JSON inválido" });
  }

  try {
    const [r] = await sql`select hotmart.receber_webhook(${sql.json(payload)}::jsonb) as resultado`;
    // sem dados pessoais no log: só id e tipo do evento
    console.log("evento", payload.id, payload.event, r.resultado);
    return json(200, { ok: true, resultado: r.resultado });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("payload inválido")) return json(400, { erro: msg });
    console.error("falha ao gravar evento", payload.id, msg);
    return json(500, { erro: "falha ao gravar; a Hotmart vai reenviar" });
  }
});
