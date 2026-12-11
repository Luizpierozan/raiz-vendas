# Raiz Vendas

Gerenciador de vendas, comissões e cobrança da **A Raiz da Solução** (vendas Hotmart).
Substitui o gerenciador antigo (Firebase). O plano completo e as regras de negócio estão no repositório
`app-vendas`, em `docs/PLANO-MESTRE.md` e `docs/regras-de-negocio.md`.

## Arquitetura
- **Next.js 16 (App Router) + TypeScript + Tailwind**, hospedado na **Vercel**.
- **Banco:** Supabase `analytics-araiz` (mesmo banco do app Analytics).
  - Schema `hotmart`: dados (vendas, parcelas, clientes, comissões…). **Fechado para a API.**
  - Schema `gerenciador`: só funções. É a única porta do app; cada função confere o usuário logado
    (papel `admin`, `gestor` ou `vendedora`) e devolve só o que ele pode ver.
- **Login:** Supabase Auth com Google, somente por convite (e-mail cadastrado em `hotmart.usuarios`).
- **Segredos:** só em variáveis de ambiente. O app usa apenas a chave pública (publishable); nenhuma chave
  `service_role` no app.

## Rodar localmente
```bash
cp .env.example .env.local   # preencher a chave publishable
npm install
npm run dev
```

## Estrutura
- `src/proxy.ts` — renova a sessão e manda quem não está logado para `/login`.
- `src/lib/supabase/` — clientes Supabase (servidor e navegador).
- `src/app/login`, `src/app/auth/callback`, `src/app/sair` — fluxo de login com Google.
- `src/app/page.tsx` — início (mostra o papel do usuário via `gerenciador.eu()`).

## Publicação (Vercel)
- Projeto Vercel `raiz-vendas` (equipe A Raiz da Solução), ligado a este repositório: cada envio para `main`
  publica em produção; outras branches geram prévias.
- Variáveis de ambiente na Vercel: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  (chave pública). Nenhuma chave secreta.
- O endereço do app precisa estar em Supabase → Authentication → URL Configuration → Redirect URLs.

## Webhook da Hotmart

`supabase/functions/hotmart-webhook` — Edge Function publicada no projeto Supabase `analytics-araiz`
(sem verificação de JWT; a segurança é o hottok). Ela só grava o evento; o processamento roda por
agendamento no banco (pg_cron, a cada 10 min). Secret necessário: `HOTMART_HOTTOK`.

