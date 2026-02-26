// src/lib/whatsapp.ts
// Utilitário para enviar mensagens via WhatsApp Cloud API

const GRAPH_URL = "https://graph.facebook.com/v19.0";

interface SendTextOptions {
  to: string;       // número E.164 sem + (ex: 5511999990000)
  body: string;     // texto da mensagem (suporta markdown básico do WhatsApp)
}

/**
 * Envia uma mensagem de texto simples ao usuário via Cloud API.
 */
export async function sendWhatsAppMessage({
  to,
  body,
}: SendTextOptions): Promise<void> {
  const phoneNumberId = process.env.PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_TOKEN;

  if (!phoneNumberId || !token) {
    throw new Error("PHONE_NUMBER_ID ou WHATSAPP_TOKEN não configurados.");
  }

  const url = `${GRAPH_URL}/${phoneNumberId}/messages`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`WhatsApp API error ${res.status}: ${err}`);
  }
}

/**
 * Marca a mensagem recebida como "lida" (check azul).
 */
export async function markAsRead(messageId: string): Promise<void> {
  const phoneNumberId = process.env.PHONE_NUMBER_ID;
  const token = process.env.WHATSAPP_TOKEN;
  if (!phoneNumberId || !token) return;

  await fetch(`${GRAPH_URL}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
    }),
  }).catch(() => {
    // Silencia falhas de leitura — não crítico
  });
}
