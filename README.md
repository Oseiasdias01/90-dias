# Programa 90 Dias — Módulo WhatsApp Integration

## Estrutura de arquivos

```
src/
├── app/
│   └── api/
│       ├── webhook/
│       │   └── whatsapp/
│       │       └── route.ts      ← Receptor do webhook Meta
│       ├── command/
│       │   └── route.ts          ← API de comandos (interno + externo)
│       └── user/
│           └── [id]/
│               └── route.ts      ← Dados do usuário para o painel
├── lib/
│   ├── domain.ts                 ← Motor financeiro (parser + cálculo)
│   ├── prisma.ts                 ← Singleton do Prisma Client
│   ├── whatsapp.ts               ← Envio de mensagens via Cloud API
│   └── security.ts               ← Validação HMAC-SHA256
prisma/
└── schema.prisma                 ← Modelos User, Debt, Transaction
```

---

## Setup local

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env
# Edite .env com seus valores reais
```

### 3. Criar o banco de dados
```bash
npm run db:push      # desenvolvimento rápido
# ou
npm run db:migrate   # produção (gera migration SQL)
```

### 4. Rodar em desenvolvimento
```bash
npm run dev
```

---

## Configuração do Webhook Meta

### Pré-requisitos
- Backend rodando em HTTPS público (use [ngrok](https://ngrok.com) localmente)
- App criado no [Meta Developers](https://developers.facebook.com)

### Passo a passo

1. **Criar App no Meta Developers**
   - Tipo: Business
   - Adicionar produto: WhatsApp

2. **Configurar número de teste**
   - Em *WhatsApp > API Setup*, copie o `Phone Number ID`
   - Gere o token permanente em *System Users*

3. **Configurar o Webhook**
   - URL: `https://seu-dominio.com/api/webhook/whatsapp`
   - Verify Token: o valor de `WEBHOOK_VERIFY_TOKEN` no seu `.env`
   - Campos a assinar: `messages`

4. **Preencher `.env`**
   ```
   WHATSAPP_TOKEN=EAAxxxxxxx
   PHONE_NUMBER_ID=123456789
   META_APP_SECRET=abc123
   WEBHOOK_VERIFY_TOKEN=meu_token_secreto
   BASE_URL=https://seu-dominio.com
   ```

---

## Deploy na Vercel

```bash
# 1. Instalar Vercel CLI
npm i -g vercel

# 2. Deploy
vercel

# 3. Configurar variáveis de ambiente no painel Vercel
#    Settings > Environment Variables

# 4. Rodar migrations no banco de produção
vercel env pull .env.production
npx prisma migrate deploy
```

> **Banco recomendado para produção:** [Neon](https://neon.tech) ou [Supabase](https://supabase.com) (PostgreSQL serverless, free tier disponível)

---

## Fluxo completo da mensagem

```
Usuário (WhatsApp)
      │
      │  "GASTO 50 Almoço"
      ▼
WhatsApp Cloud API
      │
      │  POST /api/webhook/whatsapp
      │  Header: x-hub-signature-256
      ▼
verifyWebhookSignature()          ← rejeita se inválido (401)
      │
      ▼
handleCommand(phone, text)        ← domain.ts
      │
      ├── parseCommand()          ← normaliza texto
      ├── getOrCreateUser()       ← upsert no banco
      ├── [executa comando]       ← GASTO, RECEITA, DIVIDA...
      └── calcMetrics()           ← recalcula saldo, progresso
      │
      ▼
formatResponse()                  ← mensagem formatada
      │
      ▼
sendWhatsAppMessage()             ← POST graph.facebook.com
      │
      ▼
Usuário recebe resposta no WhatsApp
```

---

## Comandos suportados

| Comando | Exemplo | Ação |
|---------|---------|------|
| `SALARIO {valor}` | `SALARIO 5000` | Atualiza salário mensal |
| `GASTO {valor} {desc}` | `GASTO 80 Combustível` | Registra despesa avulsa |
| `RECEITA {valor} {desc}` | `RECEITA 500 Freelance` | Registra receita extra |
| `DIVIDA {valor} {parcelas} {desc}` | `DIVIDA 300 24 Carro` | Cria dívida amortizável |
| `FIXA {valor} {desc}` | `FIXA 120 Netflix` | Registra obrigação fixa |
| `PAGAMENTO {nome}` | `PAGAMENTO Carro` | Decrementa parcela da dívida |
| `STATUS` | `STATUS` | Retorna resumo + link do painel |

---

## Segurança

- **HMAC-SHA256**: Todo POST do webhook valida a assinatura com `META_APP_SECRET`
- **HTTPS obrigatório**: Meta só envia webhooks para HTTPS
- **Comparação timing-safe**: `timingSafeEqual` previne timing attacks
- **Idempotência**: Eventos sem campo `messages` retornam 200 sem processar

---

## Roadmap de melhorias

- [ ] Botões interativos (WhatsApp Interactive Messages)
- [ ] Notificações periódicas automáticas (cron job)
- [ ] Sistema de assinatura com Stripe
- [ ] Rate limiting por número de telefone
- [ ] Modo família (múltiplos usuários por conta)
