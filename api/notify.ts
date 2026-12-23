import type { IncomingMessage, ServerResponse } from 'node:http'

interface ApiRequest extends IncomingMessage {
  body?: unknown
}

interface ApiResponse extends ServerResponse {
  status: (code: number) => ApiResponse
  json: (data: unknown) => ApiResponse
}

interface NotifyPayload {
  recipientName?: string
  senderName?: string
  answer?: string
  dodges?: number
  answeredAt?: string
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function parseBody(raw: unknown): NotifyPayload {
  if (!raw) return {}
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as NotifyPayload
    } catch {
      return {}
    }
  }
  if (typeof raw === 'object') return raw as NotifyPayload
  return {}
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ ok: false, error: 'Method not allowed' })
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim()
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim()

  if (!botToken || !chatId) {
    return res.status(500).json({
      ok: false,
      error: 'Missing TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID environment variables',
    })
  }

  const body = parseBody(req.body)
  const recipientName = String(body.recipientName || 'Người ấy').slice(0, 80)
  const senderName = String(body.senderName || 'Bạn').slice(0, 80)
  const answer = String(body.answer || 'Đồng ý ☕').slice(0, 80)
  const dodges = Number.isFinite(Number(body.dodges))
    ? Math.max(0, Math.floor(Number(body.dodges)))
    : 0
  const answeredAt = String(
    body.answeredAt ||
      new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
  ).slice(0, 80)

  const message = [
    `🎄 <b>Tin vui Giáng sinh cho ${escapeHtml(senderName)}!</b>`,
    ``,
    `👤 Người nhận: <b>${escapeHtml(recipientName)}</b>`,
    `💌 Trả lời: <b>${escapeHtml(answer)}</b>`,
    `😆 Số lần đuổi nút né: <b>${dodges}</b>`,
    `🕒 Thời gian: ${escapeHtml(answeredAt)}`,
  ].join('\n')

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    })

    const tgData = (await tgRes.json().catch(() => null)) as {
      ok?: boolean
      description?: string
    } | null

    if (!tgRes.ok || !tgData?.ok) {
      console.error('[api/notify] Telegram error:', tgRes.status, tgData)
      return res.status(502).json({
        ok: false,
        error: 'Failed to send Telegram message',
        status: tgRes.status,
        description: tgData?.description ?? null,
      })
    }

    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('[api/notify] fetch error:', err)
    return res.status(500).json({
      ok: false,
      error: 'Failed to reach Telegram API',
    })
  }
}
