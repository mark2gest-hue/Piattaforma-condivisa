import { createAdminClient } from '@/lib/supabase/server'
import { sendEmailWithFallback } from '@/lib/email-sender'

export interface SharedEmailPayload {
  to: string
  subject: string
  body: string
  from?: string
  threadId?: string
  attachments?: { filename: string; content: string; contentType?: string }[]
}

export async function sendSystemSharedEmail(
  formData: SharedEmailPayload,
  createdByUserId?: string | null
) {
  try {
    const supabaseAdmin = createAdminClient()

    const chosenFrom = formData.from || process.env.RESEND_FROM_EMAIL || 'aiutiamoci Impresa <impresa@aiutiamoci.cloud>'
    const isImpresa = chosenFrom.includes('impresa@') || chosenFrom.includes('mark2.cloud') || chosenFrom.includes('mar2.cloud')

    const replyToAddress = chosenFrom.includes('impresa@') ? 'impresa@aiutiamoci.cloud' : isImpresa ? 'info@mark2.cloud' : 'info@aiutiamoci.cloud'
    const headerTitle = isImpresa ? 'aiutiamoci Impresa • Soluzioni AI per PMI' : 'aiutiamoci • Campus Formativo AI'
    const footerText = isImpresa
      ? `aiutiamoci Impresa • Divisione Consulenza & Sviluppo AI<br>Per assistenza o informazioni contatta <a href="mailto:${replyToAddress}" style="color: #0284c7;">${replyToAddress}</a>.`
      : 'Ricevi questa email dalla piattaforma aiutiamoci.cloud.<br>Per assistenza rispondi direttamente a questa email o contatta info@aiutiamoci.cloud.'
    const accentColor = isImpresa ? '#0ea5e9' : '#0284c7'

    console.log(`[Resend] Invio email da: ${chosenFrom} (Reply-To: ${replyToAddress}) a: ${formData.to} | Oggetto: ${formData.subject} | Allegati: ${formData.attachments?.length || 0}`)

    // Generazione HTML formattato pulito per supporto multi-part (HTML + Plain Text)
    const formattedHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #0f172a; }
          .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; padding: 28px; }
          .header { font-size: 16px; font-weight: 800; color: #0f172a; margin-bottom: 20px; border-bottom: 2px solid ${accentColor}; padding-bottom: 12px; }
          .content { font-size: 14px; line-height: 1.6; color: #334155; white-space: pre-wrap; }
          .footer { margin-top: 28px; padding-top: 16px; border-top: 1px solid #f1f5f9; font-size: 12px; color: #94a3b8; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">${headerTitle}</div>
          <div class="content">${formData.body.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>
          <div class="footer">
            ${footerText}
          </div>
        </div>
      </body>
      </html>
    `

    // Invio con Dual-Engine Fallback (Resend primario -> Brevo automatico se quota superata o errore)
    const sendResult = await sendEmailWithFallback({
      from: chosenFrom,
      to: formData.to,
      replyTo: replyToAddress,
      subject: formData.subject,
      text: formData.body,
      html: formattedHtml,
      attachments: formData.attachments,
      headers: {
        'X-Entity-Ref-ID': `aiutiamoci-${Date.now()}`,
      },
    })

    if (!sendResult.success) {
      console.error('[Email Send Error (Entrambi i provider falliti)]:', sendResult.error)
      return { success: false, error: sendResult.error || 'Errore invio email' }
    }

    console.log(`[Email Success] Inviata tramite ${sendResult.provider} - ID: ${sendResult.messageId}`)

    // Salva l'email inviata nel database Supabase
    await (supabaseAdmin as any).from('emails').insert({
      direction: 'outbound',
      from_address: chosenFrom,
      to_address: [formData.to],
      subject: formData.subject,
      body_text: formData.body,
      status: 'sent',
      thread_id: formData.threadId || null,
      resend_id: sendResult.messageId,
      created_by: createdByUserId || null,
    })

    return { success: true, resendId: sendResult.messageId, provider: sendResult.provider }
  } catch (error: any) {
    console.error('Errore server in sendSystemSharedEmail:', error)
    return { success: false, error: error.message || 'Errore interno del server' }
  }
}
