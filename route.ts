// src/app/api/webhook/whatsapp/route.ts
// Webhook receptor do WhatsApp Cloud API

import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/security";
import { handleCommand } from "@/lib/domain";
import { sendWhatsAppMessage, markAsRead } from "@/lib/whatsapp";

// ── GET — Verificação do webhook pelo Meta ────────────────────────────────
//
// O Meta faz um GET com os parâmetros abaixo quando você configura
// o webhook no painel de desenvolvedores:
//   hub.mode       = "subscribe"
//   hub.challenge  = <string aleatória>
//   hub.verify_token = <token que você definiu>
//
// Você deve responder com o hub.challenge se o token bater.

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const mode      = searchParams.get("hub.mode");
  const token     = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WEBHOOK_VERIFY_TOKEN) {
    console.log("[webhook] Verificação Meta aceita.");
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// ── POST — Recepção de mensagens ──────────────────────────────────────────

export async function POST(req: NextRequest) {
  // 1. Lê o payload raw para validação da assinatura
  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256") ?? "";

  // 2. Valida assinatura HMAC
  if (!verifyWebhookSignature(rawBody, signature)) {
    console.warn("[webhook] Assinatura inválida — requisição rejeitada.");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  // 3. Parseia o payload
  let body: WhatsAppPayload;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // 4. Extrai a mensagem (ignora eventos sem mensagens: status updates, etc.)
  const entry   = body?.entry?.[0];
  const change  = entry?.changes?.[0];
  const value   = change?.value;
  const message = value?.messages?.[0];

  if (!message || message.type !== "text") {
    // Retorna 200 para o Meta não reenviar (idempotência)
    return NextResponse.json({ status: "ignored" }, { status: 200 });
  }

  const phone      = message.from;            // ex: "5511999990000"
  const text       = message.text?.body ?? "";
  const messageId  = message.id;

  console.log(`[webhook] Mensagem de ${phone}: "${text}"`);

  // 5. Marca como lida (check azul) — fire and forget
  markAsRead(messageId);

  // 6. Processa o comando financeiro
  try {
    const result = await handleCommand(phone, text);

    // 7. Envia resposta ao usuário
    await sendWhatsAppMessage({ to: phone, body: result.mensagem });

    return NextResponse.json({ status: "ok", progresso: result.progresso }, { status: 200 });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : "Erro desconhecido";
    console.error(`[webhook] Erro ao processar comando: ${errorMessage}`);

    // Informa o usuário sobre o erro
    await sendWhatsAppMessage({
      to: phone,
      body: `❌ ${errorMessage}`,
    }).catch(() => {});

    return NextResponse.json({ error: errorMessage }, { status: 200 }); // 200 para o Meta não reenviar
  }
}

// ── Tipos locais ──────────────────────────────────────────────────────────

interface WhatsAppPayload {
  object: string;
  entry: Array<{
    id: string;
    changes: Array<{
      value: {
        messaging_product: string;
        metadata: { phone_number_id: string };
        messages?: Array<{
          from: string;
          id: string;
          type: string;
          text?: { body: string };
          timestamp: string;
        }>;
        statuses?: unknown[];
      };
      field: string;
    }>;
  }>;
}
