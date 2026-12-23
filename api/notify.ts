import type { IncomingMessage, ServerResponse } from 'node:http'
import nodemailer from 'nodemailer'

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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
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

  const user = process.env.GMAIL_USER?.trim()
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim()
  const to = process.env.NOTIFY_EMAIL?.trim() || user

  if (!user || !pass || !to) {
    return res.status(500).json({
      ok: false,
      error: 'Missing GMAIL_USER / GMAIL_APP_PASSWORD environment variables',
    })
  }

  const body = parseBody(req.body)
  const recipientName = String(body.recipientName || 'Người ấy').slice(0, 80)
  const senderName = String(body.senderName || 'Bạn').slice(0, 80)
  const answer = String(body.answer || 'Đồng ý ☕').slice(0, 80)
  const dodges = Number.isFinite(Number(body.dodges)) ? Math.max(0, Math.floor(Number(body.dodges))) : 0
  const answeredAt = String(
    body.answeredAt ||
      new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
  ).slice(0, 80)

  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user, pass },
    })

    const safeRecipient = escapeHtml(recipientName)
    const safeSender = escapeHtml(senderName)
    const safeAnswer = escapeHtml(answer)
    const safeTime = escapeHtml(answeredAt)

    await transporter.sendMail({
      from: `"Giáng sinh 2026 🎄" <${user}>`,
      to,
      subject: `🎄 ${recipientName} đã bấm "${answer}"!`,
      text: [
        `Tin vui cho ${senderName}!`,
        ``,
        `${recipientName} đã bấm nút: ${answer}`,
        `Số lần đuổi nút né: ${dodges}`,
        `Thời gian: ${answeredAt}`,
      ].join('\n'),
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border-radius: 20px; background: #0e1f45; color: #ffffff; border: 1px solid rgba(255,255,255,0.22);">
          <h2 style="margin: 0 0 12px; color: #ffd166;">🎄 Tin vui Giáng sinh cho ${safeSender}!</h2>
          <p style="margin: 0 0 18px; color: #eef3f6; line-height: 1.5;">
            <strong>${safeRecipient}</strong> vừa xem hết trang web và đã bấm trả lời!
          </p>
          <table style="width: 100%; border-collapse: collapse; background: rgba(255,255,255,0.08); border-radius: 12px; overflow: hidden;">
            <tr>
              <td style="padding: 10px 14px; color: #9fc6e6; font-size: 13px;">Người nhận</td>
              <td style="padding: 10px 14px; color: #ffffff; font-weight: 600;">${safeRecipient}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; color: #9fc6e6; font-size: 13px;">Trả lời</td>
              <td style="padding: 10px 14px; color: #ffd166; font-weight: 700;">${safeAnswer}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; color: #9fc6e6; font-size: 13px;">Số lần đuổi nút né</td>
              <td style="padding: 10px 14px; color: #ffffff;">${dodges}</td>
            </tr>
            <tr>
              <td style="padding: 10px 14px; color: #9fc6e6; font-size: 13px;">Thời gian</td>
              <td style="padding: 10px 14px; color: #ffffff;">${safeTime}</td>
            </tr>
          </table>
        </div>
      `,
    })

    return res.status(200).json({ ok: true })
  } catch (err) {
    const e = err as { code?: string; responseCode?: number } | null
    console.error('[api/notify] sendMail error:', err)
    return res.status(500).json({
      ok: false,
      error: 'Failed to send email',
      code: e?.code ?? 'UNKNOWN',
      responseCode: e?.responseCode ?? null,
    })
  }
}
