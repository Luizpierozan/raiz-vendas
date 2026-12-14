// Conferência diária com a API da Hotmart (sql/021). Chamada pelo pg_cron (header x-chave = segredo do Vault).
// Busca o status atual de cada transação na API, compara com hotmart.eventos e grava o que faltar como
// evento origem 'api_hotmart'. O processamento normal (a cada 10 min) aplica nas vendas/comissões.
// Secrets necessários (Supabase → Edge Functions → Secrets): HOTMART_CLIENT_ID, HOTMART_CLIENT_SECRET, HOTMART_BASIC.
import postgres from "npm:postgres@3.4.5";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false });
const API = "https://developers.hotmart.com/payments/api/v1";
const STATUS = ["APPROVED", "COMPLETE", "CANCELLED", "REFUNDED", "PARTIALLY_REFUNDED", "CHARGEBACK", "PROTESTED", "EXPIRED"];
// Parcelas atrasadas (OVERDUE → PURCHASE_DELAYED, sql/024). Só entram quando a chamada pede {"atrasados": true}.
const ATRASADOS = ["OVERDUE"];

// deno-lint-ignore no-explicit-any
type Item = any;
type Pendencia = Record<string, unknown>;

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

function iguais(a: string, b: string) {
  const ea = new TextEncoder().encode(a), eb = new TextEncoder().encode(b);
  if (ea.length !== eb.length) return false;
  let d = 0;
  for (let i = 0; i < ea.length; i++) d |= ea[i] ^ eb[i];
  return d === 0;
}

async function token() {
  const id = Deno.env.get("HOTMART_CLIENT_ID"), sec = Deno.env.get("HOTMART_CLIENT_SECRET");
  let basic = Deno.env.get("HOTMART_BASIC");
  if (!id || !sec || !basic) throw new Error("credenciais da Hotmart não configuradas");
  if (!basic.startsWith("Basic ")) basic = `Basic ${basic}`;
  const u = new URL("https://api-sec-vlc.hotmart.com/security/oauth/token");
  u.searchParams.set("grant_type", "client_credentials");
  u.searchParams.set("client_id", id);
  u.searchParams.set("client_secret", sec);
  const r = await fetch(u, { method: "POST", headers: { Authorization: basic, "Content-Type": "application/json" } });
  if (!r.ok) throw new Error(`token Hotmart: HTTP ${r.status}`);
  return (await r.json()).access_token as string;
}

async function get(tk: string, caminho: string, params: Record<string, unknown>): Promise<Item> {
  const u = new URL(API + caminho);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) u.searchParams.set(k, String(v));
  for (let tentativa = 0; ; tentativa++) {
    const r = await fetch(u, { headers: { Authorization: `Bearer ${tk}`, "Content-Type": "application/json" } });
    if (r.ok) return await r.json();
    if ((r.status === 429 || r.status >= 500) && tentativa < 4) { await esperar(2000 * (tentativa + 1)); continue; }
    const corpo = (await r.text().catch(() => "")).slice(0, 300);
    throw new Error(`${caminho} ${params.transaction_status ?? params.transaction ?? ""}: HTTP ${r.status} ${corpo}`);
  }
}

function montar(it: Item, ev: string, s: string, quandoMs: number, modo: string,
                comprador: Item, comissoes: Item[], assinatura: string | null) {
  const p = it.purchase, fee = p.hotmart_fee ?? {}, moeda = p.price?.currency_code ?? "BRL";
  const base = fee.base ?? p.price?.value;
  const doc = comprador?.documents?.[0];
  const digitos = String(doc?.value ?? "").replace(/\D/g, "");
  const a = comprador?.address ?? {};
  return {
    id: `api-conc-${p.transaction}-${ev.replace("PURCHASE_", "")}`,
    event: ev, version: "api-conciliacao-1", creation_date: quandoMs,
    reconciliacao: { em: new Date().toISOString().slice(0, 10), modo, status_api: s,
                     fonte: "api_hotmart (montado: history + users + commissions + subscriptions)" },
    data: {
      product: { id: it.product?.id, name: it.product?.name },
      buyer: {
        name: comprador?.name ?? it.buyer?.name, email: comprador?.email ?? it.buyer?.email, ucode: it.buyer?.ucode,
        document: doc?.value ?? null,
        document_type: digitos.length === 14 ? "CNPJ" : digitos.length === 11 ? "CPF" : (doc?.type ?? null),
        checkout_phone: comprador?.phone || comprador?.cellphone || null,
        address: { zipcode: a.zip_code, country: a.country, address: a.address, number: a.number, city: a.city,
                   state: a.state, neighborhood: a.neighborhood, complement: a.complement },
      },
      purchase: {
        transaction: p.transaction, status: s, order_date: p.order_date, approved_date: p.approved_date,
        price: { value: base, currency_value: moeda }, full_price: { value: p.price?.value, currency_value: moeda },
        original_offer_price: { value: base, currency_value: moeda },
        payment: { type: p.payment?.type, installments_number: p.payment?.installments_number },
        offer: { code: p.offer?.code },
        origin: p.tracking?.source_sck ? { sck: p.tracking.source_sck } : undefined,
        recurrence_number: p.recurrency_number,
      },
      commissions: [
        { source: "MARKETPLACE", value: fee.total, currency_value: moeda },
        ...comissoes.map((c: Item) => ({ source: c.source, value: c.commission?.value, currency_value: c.commission?.currency_code })),
      ],
      ...(assinatura ? { subscription: { subscriber: { code: assinatura } } } : {}),
    },
  };
}

async function rodar(modo: string, simular = false, atrasados = false) {
  const status = atrasados ? [...STATUS, ...ATRASADOS] : STATUS;
  const [exec] = simular ? [{ id: null, janela_inicio: modo === "completo" ? "2025-09-23" : new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10) }]
                          : await sql`select * from hotmart.conciliacao_iniciar(${modo})`;
  const pendencias: Pendencia[] = [];
  let consultadas = 0, corrigidas = 0, erro: string | null = null;
  try {
    const tk = await token();
    const jan = exec.janela_inicio; // o driver devolve date como Date
    const inicio = (jan instanceof Date ? jan : new Date(`${jan}T00:00:00Z`)).getTime(), fim = Date.now();
    if (!Number.isFinite(inicio)) throw new Error(`janela inválida: ${jan}`);
    const itens = new Map<string, Item>();
    for (const s of status) {
      let pagina: string | undefined;
      do {
        let j: Item;
        try {
          j = await get(tk, "/sales/history", { start_date: inicio, end_date: fim, transaction_status: s, max_results: 500, page_token: pagina });
        } catch (e) { pendencias.push({ status: s, motivo: "falha ao consultar a API", erro: msg(e) }); break; }
        for (const it of j.items ?? []) if (it.purchase?.transaction) itens.set(it.purchase.transaction, it);
        pagina = j.page_info?.next_page_token;
      } while (pagina);
    }
    consultadas = itens.size;
    const falhas = pendencias.filter((p) => p.motivo === "falha ao consultar a API").length;
    if (falhas === status.length) throw new Error("nenhuma consulta à API funcionou (ver pendências)");
    if (falhas > 0) erro = `${falhas} de ${status.length} consultas à API falharam (ver pendências)`;
    const lista = [...itens.values()].map((it) => ({ t: it.purchase.transaction, s: it.purchase.status }));
    const acoes = await sql`select * from hotmart.conciliacao_comparar(${sql.json(lista)}::jsonb)`;
    if (simular) return { simulacao: true, modo, atrasados, consultadas, pendencias, acoes: acoes.map((a) => ({ ...a, aprovada_em: itens.get(a.transacao)?.purchase?.approved_date ?? null, produto: itens.get(a.transacao)?.product?.name, recorrencia: itens.get(a.transacao)?.purchase?.recurrency_number ?? null, pedido_em: itens.get(a.transacao)?.purchase?.order_date ?? null })) };

    for (const a of acoes) {
      const it = itens.get(a.transacao), aprov: number | null = it?.purchase?.approved_date ?? null;
      try {
        if (a.acao === "revisar") { pendencias.push({ transacao: a.transacao, status_api: a.status_api, motivo: "status sem evento equivalente" }); continue; }
        if (a.falta_aprovacao && !aprov) pendencias.push({ transacao: a.transacao, status_api: a.status_api, motivo: "API sem data de aprovação" });
        const gravar = async (r: string) => { if (r === "gravado") corrigidas++; };

        if (a.acao === "copiar") {
          if (a.falta_aprovacao && aprov)
            await gravar((await sql`select hotmart.conciliacao_copiar(${a.transacao}, 'APPROVED', ${aprov}, ${modo}, ${new Date(aprov)}) r`)[0].r);
          await gravar((await sql`select hotmart.conciliacao_copiar(${a.transacao}, ${a.status_api}, ${aprov}, ${modo}) r`)[0].r);
          continue;
        }
        // montar: transação que nunca chegou
        const p = it.purchase;
        const usuarios = (await get(tk, "/sales/users", { transaction: a.transacao })).items?.[0]?.users ?? [];
        const comprador = usuarios.find((u: Item) => u.role === "BUYER")?.user ?? null;
        const comissoes = (await get(tk, "/sales/commissions", { transaction: a.transacao })).items?.[0]?.commissions ?? [];
        let assinatura: string | null = null;
        if (p.is_subscription || p.recurrency_number || p.payment?.type === "HOTMART_INSTALLMENTS")
          assinatura = (await get(tk, "/subscriptions", { transaction: a.transacao })).items?.[0]?.subscriber_code ?? null;
        const s = a.status_api as string;
        if (a.falta_aprovacao && aprov)
          await gravar((await sql`select hotmart.conciliacao_gravar(${sql.json(montar(it, "PURCHASE_APPROVED", "APPROVED", aprov, modo, comprador, comissoes, assinatura))}::jsonb) r`)[0].r);
        const quando = s === "APPROVED" || s === "COMPLETE" ? (aprov ?? p.order_date)
                     : s === "CANCELLED" || s === "EXPIRED" ? p.order_date : Date.now();
        await gravar((await sql`select hotmart.conciliacao_gravar(${sql.json(montar(it, a.evento, s, quando, modo, comprador, comissoes, assinatura))}::jsonb) r`)[0].r);
      } catch (e) {
        pendencias.push({ transacao: a.transacao, status_api: a.status_api, motivo: "falha ao gravar", erro: msg(e) });
      }
    }
  } catch (e) {
    erro = msg(e);
  }
  await sql`select hotmart.conciliacao_finalizar(${exec.id}, ${consultadas}, ${corrigidas}, ${sql.json(pendencias)}::jsonb, ${erro})`;
  console.log("conciliacao", exec.id, modo, { consultadas, corrigidas, pendencias: pendencias.length, erro });
  return { id: exec.id, modo, consultadas, corrigidas, pendencias, erro };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { erro: "use POST" });
  const [seg] = await sql`select decrypted_secret from vault.decrypted_secrets where name = 'hotmart_conciliacao_chave'`;
  if (!seg || !iguais(req.headers.get("x-chave") ?? "", seg.decrypted_secret)) return json(401, { erro: "não autorizado" });
  const corpo = await req.json().catch(() => ({}));
  const modo = ["diario", "completo", "manual"].includes(corpo.modo) ? corpo.modo : "diario";
  const atrasados = corpo.atrasados === true;
  if (corpo.simular) return json(200, await rodar(modo, true, atrasados));
  if (corpo.esperar) return json(200, await rodar(modo, false, atrasados));
  // @ts-ignore EdgeRuntime existe no Supabase
  EdgeRuntime.waitUntil(rodar(modo, false, atrasados).catch((e) => console.error("conciliacao falhou", msg(e))));
  return json(202, { ok: true, modo });
});
