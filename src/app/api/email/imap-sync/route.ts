import crypto from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { isInternalMemberSession } from '@/lib/supabase/auth-guards'

export const dynamic = 'force-dynamic'

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8')
  const bufB = Buffer.from(b, 'utf8')
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB)
}

const BLOCKED_ATTACHMENT_EXTS = new Set(['exe', 'bat', 'cmd', 'sh', 'msi', 'dmg', 'app', 'scr', 'vbs', 'ps1'])
const MAX_EMAIL_ATTACHMENT_BYTES = 15 * 1024 * 1024 // 15 MB

async function uploadParsedAttachments(
  supabase: any,
  msgKey: string,
  rawAttachments: any[] | undefined
): Promise<Array<{ filename: string; contentType: string; size: number; storagePath: string }>> {
  if (!Array.isArray(rawAttachments) || rawAttachments.length === 0) return []
  const safeKey = msgKey.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || `msg_${Date.now()}`
  const uploaded: Array<{ filename: string; contentType: string; size: number; storagePath: string }> = []

  for (let idx = 0; idx < rawAttachments.length; idx++) {
    const att = rawAttachments[idx]
    if (!att || !att.content) continue
    const buf = Buffer.isBuffer(att.content) ? att.content : Buffer.from(att.content)
    const size = buf.length
    if (size <= 0 || size > MAX_EMAIL_ATTACHMENT_BYTES) continue

    const rawName = (att.filename || `allegato_${idx + 1}`).toString().trim()
    const ext = (rawName.split('.').pop() || '').toLowerCase()
    if (ext && BLOCKED_ATTACHMENT_EXTS.has(ext)) continue

    const cleanName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || `file_${idx + 1}`
    const storagePath = `email-attachments/${safeKey}/${idx + 1}_${cleanName}`
    const contentType = (att.contentType || 'application/octet-stream').toString()

    try {
      const { error: uploadErr } = await supabase.storage
        .from('team-files')
        .upload(storagePath, buf, { contentType, upsert: true })
      if (!uploadErr) {
        uploaded.push({ filename: rawName, contentType, size, storagePath })
      }
    } catch (err: any) {
      console.warn('[IMAP Sync] Errore upload allegato:', rawName, err?.message)
    }
  }
  return uploaded
}

export async function GET(request: NextRequest) {
  return handleImapSync(request)
}

export async function POST(request: NextRequest) {
  return handleImapSync(request)
}

async function handleImapSync(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization') || ''
    const cronSecret = (process.env.CRON_SECRET || '').trim()
    const url = new URL(request.url)
    const tokenQuery = url.searchParams.get('token') || ''

    const isCronAuthorized =
      Boolean(cronSecret) &&
      (safeEqual(authHeader, `Bearer ${cronSecret}`) || safeEqual(tokenQuery, cronSecret))
    const isInternalUser = await isInternalMemberSession()

    if (!isCronAuthorized && !isInternalUser) {
      return NextResponse.json({ error: 'Non autorizzato' }, { status: 401 })
    }

    let accounts: any[] = []

    // Prova a leggere accounts dal body se presente (solo da POST autenticato come membro interno)
    if (request.method === 'POST' && isInternalUser === true) {
      try {
        const body = await request.json()
        if (body?.accounts && Array.isArray(body.accounts) && body.accounts.length > 0) {
          accounts = body.accounts
        }
      } catch {
        // Nessun body JSON fornito, userà le impostazioni salvate su DB
      }
    }

    const supabase = createAdminClient()

    // Se non ci sono accounts nel body, recuperali dal database (knowledge_items con category='system_imap_config')
    if (!accounts || accounts.length === 0) {
      const { data: dbItem } = await supabase
        .from('knowledge_items')
        .select('content')
        .eq('category', 'system_imap_config')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (dbItem && dbItem.content) {
        try {
          const parsed = JSON.parse(dbItem.content)
          if (Array.isArray(parsed)) {
            accounts = parsed
          }
        } catch {}
      }
    }

    const configuredAccounts = accounts.filter(
      (a: any) => a && a.email && typeof a.password === 'string' && a.password.trim().length > 0
    )

    if (configuredAccounts.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Nessun account IMAP con password configurata trovato su DB o nel body.',
          syncedCount: 0,
        },
        { status: 400 }
      )
    }

    // Caricamento dinamico server-side di imapflow e mailparser
    const { ImapFlow } = await import('imapflow')
    const { simpleParser } = await import('mailparser')

    let totalNewEmails = 0
    const syncResults: { email: string; count: number; error?: string }[] = []

    for (const acc of configuredAccounts) {
      if (!acc.email || !acc.password) {
        continue
      }

      const client = new ImapFlow({
        host: 'imaps.aruba.it',
        port: 993,
        secure: true,
        auth: {
          user: acc.email.trim(),
          pass: acc.password.trim(),
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        logger: false,
      })
      client.on('error', (e: Error) => console.error(`[IMAP] ${acc.email}:`, e.message))

      let accountCount = 0

      try {
        await client.connect()

        const lock = await client.getMailboxLock('INBOX')

        try {
          const status = client.mailbox
          const totalMessages = (status && typeof status === 'object' && 'exists' in status) ? Number((status as any).exists) : 0

          if (totalMessages > 0) {
            const fromSeq = Math.max(1, totalMessages - 29)
            const range = `${fromSeq}:*`

            for await (const message of client.fetch(range, { source: true, uid: true, envelope: true })) {
              if (!message.source) continue

              try {
                const parsed = await simpleParser(message.source)
                const msgId = parsed.messageId || `aruba_${acc.email}_${message.uid}`

                // 1. Controlla se è già presente in emails (anche se in stato 'trash')
                let existing: any = null
                const { data: exWithAtt, error: exErr } = await (supabase as any)
                  .from('emails')
                  .select('id, attachments')
                  .eq('message_id', msgId)
                  .maybeSingle()
                if (exErr && String(exErr.message || '').includes('attachments')) {
                  const { data: exFallback } = await supabase
                    .from('emails')
                    .select('id')
                    .eq('message_id', msgId)
                    .maybeSingle()
                  existing = exFallback
                } else {
                  existing = exWithAtt
                }

                // 2. Controlla se è stata eliminata definitivamente in passato (blacklist anti-reimport)
                const { data: isDeletedForever } = await supabase
                  .from('deleted_email_identifiers')
                  .select('message_id')
                  .eq('message_id', msgId)
                  .maybeSingle()

                if (!existing && !isDeletedForever) {
                  const fromStr = parsed.from?.text || parsed.from?.value?.[0]?.address || 'Sconosciuto'
                  const toList: string[] = [acc.email]
                  if (parsed.to) {
                    const toAddresses = Array.isArray(parsed.to) ? parsed.to : [parsed.to]
                    toAddresses.forEach((t) => {
                      t.value?.forEach((v) => {
                        if (v.address && !toList.includes(v.address)) {
                          toList.push(v.address)
                        }
                      })
                    })
                  }

                  const createdAt = parsed.date ? parsed.date.toISOString() : new Date().toISOString()
                  const uploadedAttachments = await uploadParsedAttachments(
                    supabase,
                    `${acc.email}_${message.uid}`,
                    parsed.attachments
                  )

                  const baseRow = {
                    direction: 'inbound',
                    from_address: fromStr,
                    to_address: toList,
                    subject: parsed.subject || '(Nessun oggetto)',
                    body_html: parsed.html || null,
                    body_text: parsed.text || '',
                    status: 'received',
                    message_id: msgId,
                    created_at: createdAt,
                  }

                  const { error: insErr } = await (supabase as any).from('emails').insert({
                    ...baseRow,
                    attachments: uploadedAttachments,
                  })
                  if (insErr && String(insErr.message || '').includes('attachments')) {
                    await (supabase as any).from('emails').insert(baseRow)
                  }

                  accountCount++
                  totalNewEmails++
                } else if (
                  existing?.id &&
                  !exErr &&
                  (!Array.isArray(existing.attachments) || existing.attachments.length === 0) &&
                  Array.isArray(parsed.attachments) &&
                  parsed.attachments.length > 0
                ) {
                  // Backfill allegati per email già sincronizzate prima della migrazione
                  const uploadedAttachments = await uploadParsedAttachments(
                    supabase,
                    `${acc.email}_${message.uid}`,
                    parsed.attachments
                  )
                  if (uploadedAttachments.length > 0) {
                    await (supabase as any)
                      .from('emails')
                      .update({ attachments: uploadedAttachments })
                      .eq('id', existing.id)
                  }
                }
              } catch (parseErr: any) {
                console.error(`Errore parsing messaggio ${message.uid} per ${acc.email}:`, parseErr.message)
              }
            }
          }

          syncResults.push({ email: acc.email, count: accountCount })
        } finally {
          lock.release()
        }

        await client.logout()
      } catch (err: any) {
        console.error(`[IMAP Sync] Errore connessione Aruba per ${acc.email}:`, err.message)
        syncResults.push({ email: acc.email, count: 0, error: err.message || 'Errore di autenticazione IMAP' })
      }
    }

    return NextResponse.json({
      success: true,
      syncedCount: totalNewEmails,
      details: syncResults,
    })
  } catch (error: any) {
    console.error('Errore API IMAP sync:', error)
    return NextResponse.json({ error: error.message || 'Errore interno server' }, { status: 500 })
  }
}
