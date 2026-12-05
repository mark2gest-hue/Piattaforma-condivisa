'use server'

import { createClient, createAdminClient } from '@/lib/supabase/server'
import { requireAdmin, requireInternalMember } from '@/lib/supabase/auth-guards'
import { autoIndexToSecondBrain } from '@/app/actions/knowledge'
import { sendSystemSharedEmail } from '@/lib/shared-email-service'

export async function sendSharedEmail(formData: {
  to: string
  subject: string
  body: string
  from?: string
  threadId?: string
  attachments?: {
    filename: string
    content: string // Base64 encoded string
    contentType?: string
  }[]
}) {
  try {
    const { user } = await requireInternalMember()
    return await sendSystemSharedEmail(formData, user.id)
  } catch (error: any) {
    console.error('Errore server in sendSharedEmail:', error)
    return { success: false, error: error.message || 'Errore interno del server' }
  }
}

export async function updateEmailStatus(emailId: string, status: 'received' | 'read' | 'archived') {
  try {
    await requireInternalMember()
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', emailId)

    if (error) throw error
    return { success: true }
  } catch (err: any) {
    console.error('Errore updateEmailStatus:', err)
    return { success: false, error: err.message }
  }
}

export async function moveToTrash(emailId: string) {
  try {
    await requireInternalMember()
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status: 'trash', updated_at: new Date().toISOString() })
      .eq('id', emailId)

    if (error) throw error
    return { success: true }
  } catch (err: any) {
    console.error('Errore moveToTrash:', err)
    return { success: false, error: err.message }
  }
}

export async function moveToTrashBulk(emailIds: string[]) {
  try {
    await requireInternalMember()
    if (!emailIds || emailIds.length === 0) return { success: true, count: 0 }
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status: 'trash', updated_at: new Date().toISOString() })
      .in('id', emailIds)

    if (error) throw error
    return { success: true, count: emailIds.length }
  } catch (err: any) {
    console.error('Errore moveToTrashBulk:', err)
    return { success: false, error: err.message }
  }
}

export async function restoreFromTrash(emailId: string) {
  return updateEmailStatus(emailId, 'read')
}

export async function restoreFromTrashBulk(emailIds: string[]) {
  try {
    await requireInternalMember()
    if (!emailIds || emailIds.length === 0) return { success: true, count: 0 }
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status: 'read', updated_at: new Date().toISOString() })
      .in('id', emailIds)

    if (error) throw error
    return { success: true, count: emailIds.length }
  } catch (err: any) {
    console.error('Errore restoreFromTrashBulk:', err)
    return { success: false, error: err.message }
  }
}

/**
 * Eliminazione Definitiva (Hard-Delete):
 * 1. Salva i message_id in deleted_email_identifiers (blacklist anti-reimport)
 * 2. Si connette alle caselle Aruba IMAP per rimuovere fisicamente i messaggi
 * 3. Cancella le righe dalla tabella emails
 */
export async function permanentlyDeleteEmails(emailIds: string[]): Promise<{ success: boolean; count?: number; error?: string }> {
  try {
    await requireAdmin()
    if (!emailIds || emailIds.length === 0) return { success: true, count: 0 }
    const supabase = await createClient()

    // 1. Recupera le email da eliminare per avere i message_id e gli account associati
    const { data: emailsToDelete, error: fetchErr } = await supabase
      .from('emails')
      .select('id, message_id, to_address, from_address')
      .in('id', emailIds)

    if (fetchErr) throw fetchErr

    const validEmails = emailsToDelete || []
    const messageIds = validEmails.map((e) => e.message_id).filter(Boolean) as string[]

    // 2. Inserisci i message_id nella tabella blacklist anti-reimport
    if (messageIds.length > 0) {
      const recordsToBlacklist = messageIds.map((msgId) => ({
        message_id: msgId,
        deleted_at: new Date().toISOString(),
      }))
      await (supabase as any)
        .from('deleted_email_identifiers')
        .upsert(recordsToBlacklist, { onConflict: 'message_id' })
    }

    // 3. Prova a cancellare fisicamente i messaggi dai server IMAP di Aruba
    try {
      const imapConfigRes = await getImapAccountsConfig()
      const accounts = imapConfigRes.accounts || []

      if (accounts.length > 0 && messageIds.length > 0) {
        const { ImapFlow } = await import('imapflow')

        for (const acc of accounts) {
          if (!acc.email || !acc.password) continue

          const client = new ImapFlow({
            host: 'imaps.aruba.it',
            port: 993,
            secure: true,
            auth: {
              user: acc.email.trim(),
              pass: acc.password.trim(),
            },
            connectionTimeout: 8000,
            greetingTimeout: 8000,
            socketTimeout: 10000,
            logger: false,
          })

          try {
            await client.connect()
            const lock = await client.getMailboxLock('INBOX')

            try {
              for (const emailItem of validEmails) {
                if (!emailItem.message_id) continue

                // Cerca per message-id header su IMAP
                const searchCriteria: any = {
                  header: { 'message-id': emailItem.message_id }
                }

                // Cerca messaggi corrispondenti
                const uids = await client.search(searchCriteria)
                if (uids && uids.length > 0) {
                  // Contrassegna come Deleted ed esegui expunge
                  await client.messageDelete(uids)
                }
              }
            } finally {
              lock.release()
            }

            await client.logout()
          } catch (imapErr: any) {
            console.warn(`[Hard-Delete IMAP] Errore rimozione da server Aruba per ${acc.email}:`, imapErr.message)
          }
        }
      }
    } catch (e: any) {
      console.warn('[Hard-Delete IMAP] Modulo ImapFlow non eseguito o errore generico:', e.message)
    }

    // 4. Cancella definitivamente le righe dalla tabella emails di Supabase
    const { error: delErr } = await supabase
      .from('emails')
      .delete()
      .in('id', emailIds)

    if (delErr) throw delErr

    return { success: true, count: validEmails.length }
  } catch (err: any) {
    console.error('Errore permanentlyDeleteEmails:', err)
    return { success: false, error: err.message }
  }
}

// Retrocompatibilità per codice esistente
export async function deleteSharedEmail(emailId: string) {
  return moveToTrash(emailId)
}

export async function deleteSharedEmailsBulk(emailIds: string[]) {
  return moveToTrashBulk(emailIds)
}

export async function markEmailsAsReadBulk(emailIds: string[]) {
  try {
    await requireInternalMember()
    if (!emailIds || emailIds.length === 0) return { success: true, count: 0 }
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status: 'read', updated_at: new Date().toISOString() })
      .in('id', emailIds)

    if (error) throw error
    return { success: true, count: emailIds.length }
  } catch (err: any) {
    console.error('Errore markEmailsAsReadBulk:', err)
    return { success: false, error: err.message }
  }
}

export async function archiveSharedEmail(emailId: string) {
  return updateEmailStatus(emailId, 'archived')
}

export async function unarchiveSharedEmail(emailId: string) {
  return updateEmailStatus(emailId, 'read')
}

export async function archiveEmailsBulk(emailIds: string[]) {
  try {
    await requireInternalMember()
    if (!emailIds || emailIds.length === 0) return { success: true, count: 0 }
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status: 'archived', updated_at: new Date().toISOString() })
      .in('id', emailIds)

    if (error) throw error
    return { success: true, count: emailIds.length }
  } catch (err: any) {
    console.error('Errore archiveEmailsBulk:', err)
    return { success: false, error: err.message }
  }
}

export async function unarchiveEmailsBulk(emailIds: string[]) {
  try {
    await requireInternalMember()
    if (!emailIds || emailIds.length === 0) return { success: true, count: 0 }
    const supabase = await createClient()
    const { error } = await (supabase as any)
      .from('emails')
      .update({ status: 'read', updated_at: new Date().toISOString() })
      .in('id', emailIds)

    if (error) throw error
    return { success: true, count: emailIds.length }
  } catch (err: any) {
    console.error('Errore unarchiveEmailsBulk:', err)
    return { success: false, error: err.message }
  }
}

export interface EmailAIAnalysis {
  category: 'urgente' | 'supporto' | 'commerciale' | 'informativo' | 'spam'
  priority: 1 | 2 | 3 | 4 | 5
  summary: string
  suggestedReply: string
  autoReplyCandidate: boolean
  sentiment: 'positivo' | 'neutro' | 'critico' | 'urgente'
  confidence: number
}

export async function analyzeEmailWithAI(emailData: {
  emailId: string
  subject: string
  body: string
  fromAddress: string
  toAddress?: string
}): Promise<{ success: boolean; analysis?: EmailAIAnalysis; error?: string }> {
  try {
    await requireInternalMember()
    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.GOOGLE_AI_API_KEY
    if (!apiKey) {
      return {
        success: false,
        error: 'GEMINI_API_KEY non trovata nelle variabili d\'ambiente. Se l\'hai appena aggiunta su Vercel, esegui un Redeploy del progetto.',
      }
    }

    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(apiKey)

    const candidateModels = [
      'gemini-2.0-flash',
      'gemini-1.5-flash-latest',
      'gemini-1.5-flash',
      'gemini-1.5-pro-latest',
      'gemini-pro',
    ]

    const prompt = `
Sei un agente AI avanzato per la gestione della posta aziendale del team "aiutiamoci" e "Mar2" (domini aiutiamoci.cloud e mar2.cloud).
Il tuo compito è analizzare con precisione l'email ricevuta, categorizzarla, valutare la priorità, scrivere un riassunto sintetico ed elaborare una bozza di risposta professionale, cordiale e puntuale in lingua italiana.

Dati dell'email:
- ID: ${emailData.emailId || 'N/A'}
- Mittente: ${emailData.fromAddress || 'Sconosciuto'}
- Destinatario: ${emailData.toAddress || 'Team'}
- Oggetto: ${emailData.subject || '(Nessun oggetto)'}
- Contenuto:
"""
${emailData.body || '(Nessun testo)'}
"""

Regole di output JSON:
1. "category": uno tra "urgente", "supporto", "commerciale", "informativo", "spam".
2. "priority": numero intero da 1 (massima urgenza/bloccante) a 5 (bassa priorità/informativo).
3. "summary": riassunto chiaro e conciso in 1-2 frasi in italiano.
4. "suggestedReply": bozza di risposta pronta all'uso a nome del Team (firmata "Il Team aiutiamoci.cloud" o "Il Team di Supporto"). Se spam o notifica automatica, stringa vuota "".
5. "autoReplyCandidate": boolean (true solo per conferme/ricezioni standard semplici o FAQ ovvie; false se richiede valutazione umana).
6. "sentiment": uno tra "positivo", "neutro", "critico", "urgente".
7. "confidence": intero da 0 a 100.

Rispondi ESCLUSIVAMENTE con un JSON valido (senza markdown o altro testo):
{
  "category": "urgente",
  "priority": 1,
  "summary": "...",
  "suggestedReply": "...",
  "autoReplyCandidate": false,
  "sentiment": "neutro",
  "confidence": 95
}
`

    let responseText = ''
    let lastError: any = null

    for (const modelName of candidateModels) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
          },
        })
        const result = await model.generateContent(prompt)
        responseText = result.response.text()
        if (responseText) break
      } catch (err: any) {
        lastError = err
        // Try fallback without responseMimeType if not supported
        try {
          const fallbackModel = genAI.getGenerativeModel({ model: modelName })
          const result = await fallbackModel.generateContent(prompt)
          responseText = result.response.text()
          if (responseText) break
        } catch (subErr) {
          lastError = subErr
        }
      }
    }

    if (!responseText) {
      throw lastError || new Error('Nessun modello Gemini disponibile per generare la risposta')
    }

    // Pulizia da blocchi markdown ```json se presenti
    const cleanJson = responseText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim()

    const parsedData: EmailAIAnalysis = JSON.parse(cleanJson)

    // Inserimento automatico nel Secondo Cervello per ricerca e consultazione
    autoIndexToSecondBrain({
      title: `[Email] ${emailData.subject || 'Senza Oggetto'} (${emailData.fromAddress || 'Mittente'})`,
      category: 'copywriting',
      description: `Analisi AI Email: Categoria ${parsedData.category.toUpperCase()} • Priorità ${parsedData.priority}/5`,
      content: `### ✉️ Email Ricevuta
**Da:** ${emailData.fromAddress}
**A:** ${emailData.toAddress || 'Team'}
**Oggetto:** ${emailData.subject}

**Testo originale:**
${emailData.body}

---
### 🎯 Sintesi AI
${parsedData.summary}

### 💡 Bozza di Risposta Consigliata
${parsedData.suggestedReply}`,
      tags: ['email', 'posta', parsedData.category, `priorita-${parsedData.priority}`],
    }).catch((e) => console.warn('Errore auto-index email:', e))

    return {
      success: true,
      analysis: parsedData,
    }
  } catch (error: any) {
    console.error('Errore in analyzeEmailWithAI:', error)
    return {
      success: false,
      error: error.message || 'Errore durante l\'analisi AI dell\'email con Gemini',
    }
  }
}

export async function getImapAccountsConfig(): Promise<{ success: boolean; accounts?: any[]; error?: string }> {
  try {
    await requireInternalMember()
    const supabase = await createClient()

    // Cerchiamo la configurazione nel DB per categoria univoca di sistema
    const { data } = await supabase
      .from('knowledge_items')
      .select('content')
      .eq('category', 'system_imap_config')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (data && data.content) {
      try {
        const parsed = JSON.parse(data.content)
        if (Array.isArray(parsed)) {
          return { success: true, accounts: parsed }
        }
      } catch {}
    }

    return { success: true, accounts: [] }
  } catch (err: any) {
    console.error('Errore getImapAccountsConfig:', err)
    return { success: false, error: err.message }
  }
}

export async function saveImapAccountsConfig(accounts: any[]): Promise<{ success: boolean; error?: string }> {
  try {
    await requireInternalMember()
    const supabase = await createClient()

    // Cerchiamo se esiste già un record
    const { data: existing } = await supabase
      .from('knowledge_items')
      .select('id')
      .eq('category', 'system_imap_config')
      .limit(1)
      .maybeSingle()

    const payload = {
      title: 'Configurazione Caselle IMAP Aruba (Sistema)',
      category: 'system_imap_config',
      tags: ['system', 'imap', 'aruba'],
      description: 'Credenziali caselle di posta sincronizzate per n8n e cron background',
      content: JSON.stringify(accounts),
    }

    let error: any = null
    if (existing?.id) {
      const res = await supabase.from('knowledge_items').update(payload).eq('id', existing.id)
      error = res.error
    } else {
      const res = await supabase.from('knowledge_items').insert(payload)
      error = res.error
    }

    if (error) {
      console.warn('Avviso salvataggio imap config su DB:', error.message)
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err: any) {
    console.error('Errore saveImapAccountsConfig:', err)
    return { success: false, error: err.message }
  }
}

/**
 * Genera un Signed URL temporaneo (5 minuti) per scaricare un allegato email salvato su Storage.
 * Riservato esclusivamente ai membri interni del team.
 */
export async function getEmailAttachmentDownloadUrlAction(
  storagePath: string,
  filename?: string
): Promise<{ success: boolean; signedUrl?: string; error?: string }> {
  try {
    await requireInternalMember()
    const cleanPath = (storagePath || '').trim()
    if (!cleanPath.startsWith('email-attachments/') || cleanPath.includes('..')) {
      return { success: false, error: 'Percorso allegato non valido.' }
    }

    const admin = createAdminClient()
    const { data, error } = await admin.storage
      .from('team-files')
      .createSignedUrl(cleanPath, 300, { download: filename || true })

    if (error || !data?.signedUrl) {
      return { success: false, error: error?.message || 'Impossibile generare il link di download.' }
    }

    return { success: true, signedUrl: data.signedUrl }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Errore download allegato.' }
  }
}


