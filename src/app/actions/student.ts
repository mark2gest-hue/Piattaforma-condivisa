'use server'

import crypto from 'crypto'
import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin, requireInternalMember } from '@/lib/supabase/auth-guards'
import { sendSystemSharedEmail } from '@/lib/shared-email-service'

const resend = new Resend(process.env.RESEND_API_KEY)

export type CourseAccessTier = 'ai-start' | 'ai-pro' | 'both'

export async function enrollStudentAction(formData: {
  studentName: string
  studentEmail: string
  courseTitle?: string
  accessTier?: CourseAccessTier
  source: 'landing' | 'dashboard'
}) {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()
    const tier: CourseAccessTier = formData.accessTier || 'ai-start'

    // Genera codice con prefisso semantico
    const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase()
    const prefix = tier === 'ai-pro' ? 'AI-PRO' : tier === 'both' ? 'AI-ALL' : 'AI-START'
    const generatedCode = `${prefix}-${randomHex}`

    const defaultTitle = tier === 'ai-pro'
      ? 'AI Pro - Automazioni & Agenti AI'
      : tier === 'both'
        ? 'Bundle Completo: AI Start + AI Pro'
        : 'AI Start - Domina l’Intelligenza Artificiale da Zero'

    const finalCourseTitle = formData.courseTitle || defaultTitle

    // 1. Inserimento student_codes tramite admin client (supera RLS)
    const { error: codeError } = await supabaseAdmin.from('student_codes').insert({
      code: generatedCode,
      student_name: formData.studentName.trim(),
      student_email: formData.studentEmail.trim(),
      course_title: finalCourseTitle,
      access_tier: tier,
      is_active: true,
    })

    if (codeError) {
      console.error('Errore inserimento student_codes:', codeError)
      return { success: false, error: codeError.message }
    }

    // 2. Inserimento del task di benvenuto tramite admin client (supera RLS)
    const taskTitle = formData.source === 'landing'
      ? `Nuova Iscrizione Landing: ${formData.studentName.trim()}`
      : `Accoglienza Studente: ${formData.studentName.trim()} (${generatedCode})`

    const taskDesc = formData.source === 'landing'
      ? `Studente iscritto da aiutiamoci.cloud. Codice assegnato: ${generatedCode}. Livello: ${tier.toUpperCase()}`
      : `Iscrizione al percorso "${finalCourseTitle}". Codice univoco assegnato: ${generatedCode}.`

    const { error: taskError } = await supabaseAdmin.from('tasks').insert({
      title: taskTitle,
      description: taskDesc,
      status: 'todo',
      priority: 'high',
    })

    if (taskError) {
      console.warn('Errore non bloccante inserimento task:', taskError)
    }

    // 3. Invio email di benvenuto
    const tierDesc = tier === 'ai-pro'
      ? 'Corso Avanzato "AI Pro: Automazioni & Agenti AI"'
      : tier === 'both'
        ? 'Percorso Completo "AI Start" + "AI Pro"'
        : 'Corso Base "AI Start: Domina l’IA da Zero"'

    const emailSubject = `Il tuo Codice di Accesso a ${tier === 'both' ? 'AI Start & AI Pro' : tier === 'ai-pro' ? 'AI Pro' : 'AI Start'}: ${generatedCode}`

    const emailBody = `Gentile ${formData.studentName.trim()},\n\nti confermiamo l'avvenuta attivazione del tuo accesso a:\n👉 ${tierDesc}\n\nEcco il tuo CODICE DI ACCESSO UNIVOCO:\n🔑 CODICE: ${generatedCode}\n\nAccedi subito inserendo il codice nell'Area Studenti su aiutiamoci.cloud.\n\nCordiali saluti,\nTeam aiutiamoci.cloud`

    await sendSystemSharedEmail({
      to: formData.studentEmail.trim(),
      subject: emailSubject,
      body: emailBody,
    })

    return { success: true, code: generatedCode, accessTier: tier }
  } catch (error: any) {
    console.error('Errore generico enrollStudentAction:', error)
    return { success: false, error: error.message || 'Errore interno del server' }
  }
}

export async function bulkEnrollStudentsAction(
  students: Array<{ name: string; email: string }>,
  sendWelcomeEmail: boolean = false,
  accessTier: CourseAccessTier = 'ai-start'
) {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()
    const results: Array<{ name: string; email: string; code: string; tier: string }> = []
    const insertRows = []

    const prefix = accessTier === 'ai-pro' ? 'AI-PRO' : accessTier === 'both' ? 'AI-ALL' : 'AI-START'
    const defaultTitle = accessTier === 'ai-pro'
      ? 'AI Pro - Automazioni & Agenti AI'
      : accessTier === 'both'
        ? 'Bundle Completo: AI Start + AI Pro'
        : 'AI Start - Domina l’Intelligenza Artificiale da Zero'

    for (const student of students) {
      if (!student.email || !student.name) continue
      const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase()
      const code = `${prefix}-${randomHex}`

      insertRows.push({
        code,
        student_name: student.name.trim(),
        student_email: student.email.trim(),
        course_title: defaultTitle,
        access_tier: accessTier,
        is_active: true,
      })

      results.push({
        name: student.name.trim(),
        email: student.email.trim(),
        code,
        tier: accessTier,
      })
    }

    if (insertRows.length === 0) {
      return { success: false, error: 'Nessun dato valido da inserire.' }
    }

    const { error } = await supabaseAdmin.from('student_codes').insert(insertRows)
    if (error) {
      return { success: false, error: error.message }
    }

    if (sendWelcomeEmail) {
      for (const res of results) {
        try {
          const tierDesc = accessTier === 'ai-pro'
            ? 'Corso Avanzato "AI Pro: Automazioni & Agenti AI"'
            : accessTier === 'both'
              ? 'Percorso Completo "AI Start" + "AI Pro"'
              : 'Corso Base "AI Start: Domina l’IA da Zero"'

          await sendSystemSharedEmail({
            to: res.email,
            subject: `Il tuo Codice di Accesso: ${res.code}`,
            body: `Gentile ${res.name},\n\nti confermiamo l'attivazione dell'accesso a: ${tierDesc}.\n\n👉 CODICE UNIVOCO: ${res.code}\n\nAccedi inserendolo nell'Area Studenti su aiutiamoci.cloud.\n\nCordiali saluti,\nTeam aiutiamoci.cloud`,
          })
        } catch (e) {
          console.warn(`Errore invio email massiva a ${res.email}:`, e)
        }
      }
    }

    return { success: true, count: results.length, students: results }
  } catch (error: any) {
    return { success: false, error: error.message || 'Errore importazione massiva' }
  }
}

export async function joinWaitlistAction(email: string, name?: string) {
  try {
    const supabaseAdmin = createAdminClient()
    const cleanEmail = email.trim().toLowerCase()
    const cleanName = (name || cleanEmail.split('@')[0]).trim()

    // 1. Inserimento nella tabella waitlist_leads
    const { error: insertError } = await supabaseAdmin.from('waitlist_leads').insert({
      email: cleanEmail,
      name: cleanName,
      course_interest: 'AI Pro - Automazioni & Agenti',
      converted_to_student: false,
    })

    if (insertError) {
      console.error('Errore inserimento waitlist_leads:', insertError)
    }

    // 2. Creazione del task automatico per il team
    await supabaseAdmin.from('tasks').insert({
      title: `Nuovo Lead in Lista d'Attesa: ${cleanEmail}`,
      description: `L'utente ${cleanName} (${cleanEmail}) si è iscritto alla lista d'attesa del corso "AI Pro: Automazioni & Agenti" dalla landing page.`,
      status: 'todo',
      priority: 'medium',
    })

    // 3. Invio email di conferma all'utente
    await sendSystemSharedEmail({
      to: cleanEmail,
      subject: `Iscrizione Confermata: Lista d'Attesa AI Pro (Automazioni & Agenti)`,
      body: `Gentile ${cleanName},\n\nti confermiamo che sei stato inserito con priorità nella lista d'attesa del Corso Avanzato "AI Pro: Automazioni & Agenti".\n\nNon appena apriremo i posti ufficiali, riceverai una notifica esclusiva con coupon promozionale riservato.\n\nCordiali saluti,\nTeam aiutiamoci.cloud`,
    })

    return { success: true }
  } catch (error: any) {
    console.error('Errore joinWaitlistAction:', error)
    return { success: false, error: error.message || 'Errore iscrizione lista d\'attesa' }
  }
}

export async function getWaitlistLeadsAction() {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()
    const { data, error } = await supabaseAdmin
      .from('waitlist_leads')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return { success: false, error: error.message, leads: [] }
    }

    return { success: true, leads: data || [] }
  } catch (error: any) {
    return { success: false, error: error.message, leads: [] }
  }
}

export async function convertWaitlistLeadAction(leadId: string, email: string, name?: string) {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()

    // 1. Iscrivi lo studente a AI Pro
    const enrollRes = await enrollStudentAction({
      studentName: name || email.split('@')[0],
      studentEmail: email,
      courseTitle: 'AI Pro - Automazioni & Agenti AI',
      accessTier: 'ai-pro',
      source: 'dashboard',
    })

    if (!enrollRes.success) {
      return { success: false, error: enrollRes.error }
    }

    // 2. Segna come convertito nella tabella waitlist_leads
    await supabaseAdmin
      .from('waitlist_leads')
      .update({ converted_to_student: true })
      .eq('id', leadId)

    return { success: true, code: enrollRes.code }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==============================================================================
// VERIFICA CODICE STUDENTE (PER VECCHI E NUOVI UTENTI)
// ==============================================================================

export async function verifyStudentCodeAction(inputCode: string, clientSessionToken?: string) {
  try {
    const supabaseAdmin = createAdminClient()
    const cleanCode = inputCode.trim().toUpperCase()

    if (
      process.env.NODE_ENV !== 'production' &&
      (cleanCode === 'SUPERADMIN' || cleanCode === 'DEMO2026')
    ) {
      return {
        success: true,
        valid: true,
        sessionToken: 'demo-unlimited-session',
        student: {
          code: cleanCode,
          student_name: cleanCode === 'SUPERADMIN' ? 'Super Admin' : 'Utente Demo',
          student_email: 'demo@aiutiamoci.cloud',
          access_tier: 'both',
          course_title: 'Tutti i Corsi Sbloccati',
        },
      }
    }

    const { data, error } = await supabaseAdmin
      .from('student_codes')
      .select('*')
      .ilike('code', cleanCode)
      .eq('is_active', true)
      .maybeSingle()

    if (error || !data) {
      return { success: false, valid: false, error: 'Codice non trovato o disattivato. Controlla il codice ricevuto via email.' }
    }

    // Registra l'ultimo accesso se disponibile senza bloccare se la colonna active_session_id non esiste nello schema
    try {
      await supabaseAdmin
        .from('student_codes')
        .update({
          last_accessed_at: new Date().toISOString(),
        })
        .eq('id', data.id)
    } catch (e) {
      // Ignora silenziosamente
    }

    const newSessionToken = clientSessionToken || `sess_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`

    return {
      success: true,
      valid: true,
      sessionToken: newSessionToken,
      student: data,
    }
  } catch (error: any) {
    return { success: false, valid: false, error: error.message }
  }
}

export async function validateStudentActiveSessionAction(codeStr: string, sessionToken: string) {
  try {
    const supabaseAdmin = createAdminClient()
    const cleanCode = codeStr.trim().toUpperCase()

    if (
      process.env.NODE_ENV !== 'production' &&
      (cleanCode === 'SUPERADMIN' || cleanCode === 'DEMO2026')
    ) {
      return { valid: true }
    }

    const { data, error } = await supabaseAdmin
      .from('student_codes')
      .select('id, code, is_active')
      .ilike('code', cleanCode)
      .maybeSingle()

    // Se c'è un errore di rete/schema o il record esiste ed è attivo, non buttare fuori lo studente
    if (!error && data && data.is_active === false) {
      return { valid: false, reason: 'Codice disattivato dall\'amministratore.' }
    }

    return { valid: true }
  } catch (error: any) {
    return { valid: true } // Non bloccare mai per errori transitori
  }
}

export async function syncStudentProgressAction(params: {
  studentCode: string
  studentName?: string
  localCompletedLessons?: number[]
  localCheckpoints?: Record<string, boolean>
}) {
  try {
    const supabaseAdmin = createAdminClient()
    const cleanCode = (params.studentCode || '').trim().toUpperCase()
    if (!cleanCode) {
      return { success: false, error: 'Codice studente non valido' }
    }

    const { data: codeRow } = await supabaseAdmin
      .from('student_codes')
      .select('code, student_name, student_email, access_tier')
      .ilike('code', cleanCode)
      .maybeSingle()

    const targetCode = codeRow?.code || cleanCode
    const fullName = (codeRow?.student_name || params.studentName || '').toLowerCase()
    const isNadiaCorvini = fullName.includes('nadia') && fullName.includes('corvini')
    const isDanielePizzi = fullName.includes('pizzi') || targetCode === 'AI-START-D46E5' || targetCode === 'AI-LFB4E4'

    const { data: existing } = await supabaseAdmin
      .from('student_progress')
      .select('*')
      .eq('student_code', targetCode)
      .maybeSingle()

    const existingLessons = Array.isArray(existing?.completed_lessons) ? existing.completed_lessons : []
    const localLessons = Array.isArray(params.localCompletedLessons) ? params.localCompletedLessons : []
    const extraLessons = isNadiaCorvini
      ? [1, 2, 3, 4, 5, 6]
      : isDanielePizzi
        ? [1, 2, 3, 4, 5, 6, 7, 8]
        : []

    const mergedLessonsSet = new Set<number>([
      ...existingLessons.filter((n: any): n is number => typeof n === 'number'),
      ...localLessons.filter((n: any): n is number => typeof n === 'number'),
      ...extraLessons,
    ])
    const mergedLessons = Array.from(mergedLessonsSet).sort((a: number, b: number) => a - b)

    const existingCheckpoints = existing?.completed_checkpoints && typeof existing.completed_checkpoints === 'object'
      ? existing.completed_checkpoints
      : {}
    const localCheckpoints = params.localCheckpoints && typeof params.localCheckpoints === 'object'
      ? params.localCheckpoints
      : {}

    const mergedCheckpoints: Record<string, boolean> = {
      ...existingCheckpoints,
      ...localCheckpoints,
    }

    if (mergedLessons.some((id) => id >= 2) || isNadiaCorvini || isDanielePizzi) {
      mergedCheckpoints.entry = true
    }
    if (mergedLessons.some((id) => id >= 11 && id <= 20)) {
      mergedCheckpoints.midterm = true
    }
    if (!existing?.is_exam_unlocked && !existingCheckpoints.final) {
      delete mergedCheckpoints.final
    }

    const totalHours = Number((mergedLessons.length * 0.8).toFixed(1))
    const nowIso = new Date().toISOString()

    if (existing) {
      const { error: updateError } = await supabaseAdmin
        .from('student_progress')
        .update({
          completed_lessons: mergedLessons,
          completed_checkpoints: mergedCheckpoints,
          total_hours: totalHours,
          last_activity_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', existing.id)

      if (updateError) {
        console.error('Errore update student_progress:', updateError)
        return { success: false, error: updateError.message }
      }
    } else {
      const { error: insertError } = await supabaseAdmin
        .from('student_progress')
        .insert({
          student_code: targetCode,
          student_email: codeRow?.student_email || null,
          course_id: codeRow?.access_tier === 'ai-pro' ? 'ai-pro' : 'ai-start',
          completed_lessons: mergedLessons,
          completed_checkpoints: mergedCheckpoints,
          total_hours: totalHours,
          is_exam_unlocked: false,
          last_activity_at: nowIso,
          updated_at: nowIso,
        })

      if (insertError) {
        console.error('Errore insert student_progress:', insertError)
        return { success: false, error: insertError.message }
      }
    }

    return {
      success: true,
      completedLessons: mergedLessons,
      completedCheckpoints: mergedCheckpoints,
      isExamUnlocked: Boolean(existing?.is_exam_unlocked),
    }
  } catch (error: any) {
    console.error('Errore syncStudentProgressAction:', error)
    return { success: false, error: error.message || 'Errore sincronizzazione progressi' }
  }
}


// ==============================================================================
// GESTIONE REGISTRAZIONI & APPROVAZIONI CON QUESTIONARIO (SURVEY RESPONSES)
// ==============================================================================

export async function getCourseRegistrationsAction() {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()
    const { data, error } = await supabaseAdmin
      .from('course_registrations')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Errore getCourseRegistrationsAction:', error)
      return { success: false, error: error.message, registrations: [] }
    }

    return { success: true, registrations: data || [] }
  } catch (error: any) {
    console.error('Errore getCourseRegistrationsAction:', error)
    return { success: false, error: error.message, registrations: [] }
  }
}

export async function submitCourseRegistrationAction(formData: {
  name: string
  first_name?: string
  last_name?: string
  email: string
  phone?: string
  interested_courses?: string[]
  ai_experience?: string
  objective?: string
  blocker?: string
  expectation?: string
  referral_source?: string
  referred_by?: string
  raw_answers?: any
}) {
  try {
    let firstName = (formData.first_name || '').trim()
    let lastName = (formData.last_name || '').trim()

    if (!firstName || !lastName) {
      const nameParts = (formData.name || '').trim().split(/\s+/).filter(Boolean)
      const validParts = nameParts.filter((part) => part.length >= 2)
      if (nameParts.length >= 2 && validParts.length >= 2) {
        if (!firstName) firstName = nameParts[0]
        if (!lastName) lastName = nameParts.slice(1).join(' ')
      }
    }

    const cleanEmail = (formData.email || '').trim().toLowerCase()
    const cleanPhone = (formData.phone || formData.raw_answers?.phone || '')
      .toString()
      .trim()

    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)
    const isPhoneValid = cleanPhone.replace(/\D/g, '').length >= 6

    if (
      firstName.length < 2 ||
      lastName.length < 2 ||
      !isEmailValid ||
      !isPhoneValid
    ) {
      return {
        success: false,
        error: 'Inserisci nome, cognome, email valida e numero di telefono/WhatsApp.',
      }
    }

    const selectedCourses = Array.isArray(formData.interested_courses)
      ? formData.interested_courses.map((s) => s.trim()).filter(Boolean)
      : Array.isArray(formData.raw_answers?.interested_courses)
        ? formData.raw_answers.interested_courses
            .map((s: any) => String(s).trim())
            .filter(Boolean)
        : []

    if (selectedCourses.length === 0) {
      return {
        success: false,
        error: 'Seleziona almeno un corso di interesse per procedere.',
      }
    }

    const supabaseAdmin = createAdminClient()
    const cleanName = `${firstName} ${lastName}`
    const resolvedObjective = formData.objective || selectedCourses.join(', ')

    const rawAnswers = {
      ...(formData.raw_answers || {}),
      first_name: firstName,
      last_name: lastName,
      phone: cleanPhone,
      interested_courses: selectedCourses,
      source: formData.referral_source || (formData.raw_answers?.source ?? 'Non specificata'),
      referral_source: formData.referral_source || (formData.raw_answers?.referral_source ?? 'Non specificata'),
      referred_by: formData.referred_by || (formData.raw_answers?.referred_by ?? null),
    }

    // Inserisci la nuova registrazione in stato 'pending'
    const { data, error: insertError } = await supabaseAdmin
      .from('course_registrations')
      .insert({
        name: cleanName,
        email: cleanEmail,
        ai_experience: formData.ai_experience || 'Qualche prova',
        objective: resolvedObjective,
        blocker: formData.blocker || 'Non so da dove iniziare',
        expectation: formData.expectation || 'Voglio sperimentare e capire',
        raw_answers: rawAnswers,
        status: 'pending',
        approved: false,
      })
      .select()
      .single()

    if (insertError) {
      console.error('Errore submitCourseRegistrationAction:', insertError)
      return { success: false, error: insertError.message }
    }

    // Crea un task operativo per notificare il team
    const referralInfo = formData.referred_by ? `\nPresentato da / Referral: ${formData.referred_by}` : ''
    const sourceInfo = formData.referral_source ? `\nFonte: ${formData.referral_source}` : ''

    await supabaseAdmin.from('tasks').insert({
      title: `Nuova Richiesta Registrazione Corso: ${cleanName}`,
      description: `L'utente ${cleanName} (${cleanEmail}) ha completato il questionario di iscrizione.\nTelefono / WhatsApp: ${cleanPhone}\nCorsi richiesti: ${selectedCourses.join(', ')}\nEsperienza AI: ${formData.ai_experience}\nObiettivo: ${resolvedObjective}\nBlocco: ${formData.blocker}\nAspettativa: ${formData.expectation}${sourceInfo}${referralInfo}`,
      status: 'todo',
      priority: 'high',
    })

    // Invia email automatica di benvenuto con invito alla Diretta Live al NUOVO registrato
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'aiutiamoci <info@aiutiamoci.cloud>'
      const meetUrl = 'https://meet.google.com/wsv-bqxm-bvr'

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; margin: 0; padding: 20px; color: #0f172a; }
            .container { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.05); }
            .header { background: #0f172a; padding: 28px; text-align: center; border-bottom: 4px solid #0284c7; }
            .header h1 { margin: 0; font-size: 20px; color: #ffffff; font-weight: 800; letter-spacing: -0.02em; }
            .header p { margin: 6px 0 0 0; color: #38bdf8; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
            .content { padding: 32px 28px; }
            .live-box { margin: 24px 0; text-align: center; background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 12px; padding: 20px; }
            .footer { background: #f8fafc; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <p>aiutiamoci • Campus Formativo & Operativo AI</p>
              <h1>Registrazione Ricevuta & Invito alla Diretta Live</h1>
            </div>
            <div class="content">
              <p style="font-size: 15px; line-height: 1.6; margin-top: 0;">Ciao <strong>${cleanName}</strong>,</p>
              <p style="font-size: 14px; color: #475569; line-height: 1.6;">
                Grazie per esserti registrato su <strong>aiutiamoci.cloud</strong>!<br />
                Percorsi selezionati: <strong>${selectedCourses.join(', ')}</strong>.<br />
                Il nostro team ti contatterà a breve con programma, date di partenza e tutti i dettagli informativi.
              </p>
              <p style="font-size: 14px; color: #475569; line-height: 1.6;">
                Nel frattempo, sei ufficialmente invitato a partecipare alla nostra prossima sessione live in videoconferenza:
              </p>

              <div class="live-box">
                <p style="margin: 0 0 8px 0; font-size: 13px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 0.05em;">
                  🟢 Stanza Videochiamata & Masterclass Live
                </p>
                <p style="margin: 0 0 16px 0; font-size: 14px; color: #334155; font-weight: 600;">
                  🗓️ Tutti i Giovedì alle ore 21:00
                </p>
                <a href="${meetUrl}" target="_blank" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: 800; font-size: 15px; display: inline-block; box-shadow: 0 4px 14px rgba(2,132,199,0.35);">
                  📹 Accedi alla Videocall (Google Meet)
                </a>
                <p style="margin: 12px 0 0 0; font-size: 12px; color: #475569;">
                  Link diretto: <a href="${meetUrl}" target="_blank" style="color: #0284c7; font-family: monospace; font-weight: 600; text-decoration: underline;">${meetUrl}</a>
                </p>
              </div>

              <p style="font-size: 13px; color: #64748b; line-height: 1.5; margin-bottom: 0;">
                💡 <em>Non è necessaria alcuna installazione: puoi collegarti comodamente dal tuo computer o smartphone tramite browser. Per qualsiasi informazione puoi scrivere a info@aiutiamoci.cloud.</em>
              </p>
            </div>
            <div class="footer">
              <p style="margin: 0 0 6px 0; font-weight: 600; color: #475569;">aiutiamoci • Campus Formativo & Operativo AI</p>
              <p style="margin: 0 0 8px 0; color: #94a3b8; font-size: 11px;">
                Ricevi questa comunicazione perché ti sei registrato su <a href="https://aiutiamoci.cloud" style="color: #0284c7; text-decoration: none;">aiutiamoci.cloud</a>.
              </p>
              <p style="margin: 0; font-size: 11px; color: #cbd5e1;">
                Per assistenza rispondi a questa email o scrivi a <a href="mailto:info@aiutiamoci.cloud" style="color: #64748b;">info@aiutiamoci.cloud</a>.
              </p>
            </div>
          </div>
        </body>
        </html>
      `

      const plainTextContent = `
Ciao ${cleanName},

Grazie per esserti registrato su aiutiamoci.cloud!
Percorsi selezionati: ${selectedCourses.join(', ')}.
Il nostro team ti contatterà a breve con programma, date di partenza e tutti i dettagli informativi.

Nel frattempo, sei invitato a partecipare alla nostra prossima sessione live in videoconferenza:

🗓️ Tutti i Giovedì alle ore 21:00
🔗 Link Google Meet per collegarsi:
${meetUrl}

Non è necessaria alcuna installazione: la stanza funziona direttamente nel tuo browser.

---
aiutiamoci.cloud • Campus Formativo AI
Per assistenza rispondi a questa email o scrivi a info@aiutiamoci.cloud
`.trim()

      await resend.emails.send({
        from: fromEmail,
        to: cleanEmail,
        replyTo: 'info@aiutiamoci.cloud',
        subject: `Conferma Registrazione e Invito alla Diretta Live - aiutiamoci.cloud`,
        html: htmlContent,
        text: plainTextContent,
      })
    } catch (mailErr) {
      console.error('Errore invio email automatica benvenuto al nuovo registrato:', mailErr)
    }

    return { success: true, registration: data }
  } catch (error: any) {
    console.error('Errore submitCourseRegistrationAction:', error)
    return { success: false, error: error.message || 'Errore durante la registrazione' }
  }
}

export async function approveCourseRegistrationAction(registrationId: string, targetTier: CourseAccessTier = 'ai-start') {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()

    // 1. Recupera i dati della registrazione
    const { data: reg, error: fetchErr } = await supabaseAdmin
      .from('course_registrations')
      .select('*')
      .eq('id', registrationId)
      .single()

    if (fetchErr || !reg) {
      return { success: false, error: 'Registrazione non trovata.' }
    }

    // 2. Genera il codice studente univoco (o usa quello pre-esistente con prefisso coerente)
    let accessCode = reg.access_code
    if (!accessCode) {
      const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase()
      const prefix = targetTier === 'ai-pro' ? 'AI-PRO' : targetTier === 'both' ? 'AI-ALL' : 'AI-START'
      accessCode = `${prefix}-${randomHex}`
    }

    const courseTitle = targetTier === 'ai-pro'
      ? 'AI Pro - Automazioni & Agenti AI'
      : targetTier === 'both'
        ? 'Bundle Completo: AI Start + AI Pro'
        : 'AI Start - Domina l’IA da Zero'

    // 3. Inserisci o aggiorna nella tabella student_codes
    const { error: codeErr } = await supabaseAdmin
      .from('student_codes')
      .upsert({
        code: accessCode,
        student_name: reg.name,
        student_email: reg.email,
        course_title: courseTitle,
        access_tier: targetTier,
        is_active: true,
      }, { onConflict: 'code' })

    if (codeErr) {
      console.warn('Avviso inserimento student_codes durante approvazione:', codeErr)
    }

    // 4. Invia l'email con il codice di sblocco all'iscritto e il link perenne alle dirette
    try {
      const subject = targetTier === 'ai-pro'
        ? `Richiesta Approvata: Il tuo Codice di Accesso ad AI Pro (Corso Avanzato)`
        : `Richiesta Approvata: Il tuo Codice di Accesso ad AI Start`

      await sendSystemSharedEmail({
        to: reg.email,
        subject,
        body: `Ciao ${reg.name},\n\nSiamo felici di comunicarti che la tua richiesta di registrazione è stata approvata per:\n👉 ${courseTitle}\n\nEcco il tuo codice univoco per accedere alle lezioni e all'assistente virtuale @AI:\n\n🔑 CODICE DI ACCESSO: ${accessCode}\n\nPer iniziare:\n1. Vai su https://aiutiamoci.cloud\n2. Clicca su "Accedi al Corso"\n3. Inserisci il tuo codice: ${accessCode}\n\n📹 STANZA VIDEOCONFERENZA & MASTERCLASS LIVE:\nhttps://meet.google.com/wsv-bqxm-bvr\n(Ci colleghiamo in diretta ogni giovedì alle 21:00 per approfondimenti pratici e sessioni Q&A)\n\nBuon apprendimento!\nTeam aiutiamoci.cloud\nsupporto: info@aiutiamoci.cloud`,
      })
    } catch (mailErr) {
      console.error('Errore invio email approvazione a', reg.email, mailErr)
    }

    // 5. Aggiorna lo stato su course_registrations
    const nowIso = new Date().toISOString()
    const { error: updateErr } = await supabaseAdmin
      .from('course_registrations')
      .update({
        status: 'approved',
        approved: true,
        approved_at: nowIso,
        access_code: accessCode,
        updated_at: nowIso,
      })
      .eq('id', registrationId)

    if (updateErr) {
      return { success: false, error: updateErr.message }
    }

    return { success: true, code: accessCode, approvedAt: nowIso, tier: targetTier }
  } catch (error: any) {
    console.error('Errore approveCourseRegistrationAction:', error)
    return { success: false, error: error.message || 'Errore durante l\'approvazione' }
  }
}

export async function upgradeStudentTierAction(studentCodeId: string, newTier: CourseAccessTier) {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()

    // 1. Recupera dati dello studente
    const { data: std, error: fetchErr } = await supabaseAdmin
      .from('student_codes')
      .select('*')
      .eq('id', studentCodeId)
      .single()

    if (fetchErr || !std) {
      return { success: false, error: 'Studente non trovato.' }
    }

    const newTitle = newTier === 'both'
      ? 'Bundle Completo: AI Start + AI Pro'
      : newTier === 'ai-pro'
        ? 'AI Pro - Automazioni & Agenti AI'
        : 'AI Start - Domina l’IA da Zero'

    // 2. Aggiorna tier
    const { error: updateErr } = await supabaseAdmin
      .from('student_codes')
      .update({
        access_tier: newTier,
        course_title: newTitle,
        updated_at: new Date().toISOString(),
      })
      .eq('id', studentCodeId)

    if (updateErr) throw updateErr

    // 3. Spedisci email automatica di notifica upgrade
    try {
      await sendSystemSharedEmail({
        to: std.student_email,
        subject: `🚀 Upgrade Abilitato: Benvenuto in AI Pro!`,
        body: `Gentile ${std.student_name},\n\nti confermiamo che il tuo account è stato aggiornato con successo con l'accesso al percorso:\n👉 ${newTitle}\n\nPuoi accedere subito a tutti i contenuti e le lezioni avanzate utilizzando il tuo codice personale già attivo:\n🔑 CODICE: ${std.code}\n\nAccedi alla piattaforma: https://aiutiamoci.cloud\n\nBuono studio e benvenuto nel livello avanzato!\nTeam aiutiamoci.cloud`,
      })
    } catch (mailErr) {
      console.error('Errore invio email upgrade:', mailErr)
    }

    return { success: true, tier: newTier, title: newTitle }
  } catch (error: any) {
    return { success: false, error: error.message || 'Errore aggiornamento livello studente' }
  }
}

export async function getStudentCodesAction() {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()
    const { data: codes, error } = await supabaseAdmin
      .from('student_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Errore getStudentCodesAction:', error)
      return { success: false, error: error.message, studentCodes: [] }
    }

    // Carica la mappa dei progressi per ciascun codice studente
    const { data: progressList } = await supabaseAdmin
      .from('student_progress')
      .select('*')

    const progressMap = new Map<string, any>()
    if (progressList) {
      for (const p of progressList) {
        if (p.student_code) {
          progressMap.set(p.student_code, p)
        }
      }
    }

    const mergedCodes = (codes || []).map((sc: any) => {
      const prog = progressMap.get(sc.code)
      const fullName = (sc.student_name || '').toLowerCase()
      const isNadiaCorvini = fullName.includes('nadia') && fullName.includes('corvini')
      const isDanielePizzi = fullName.includes('pizzi') || sc.code === 'AI-START-D46E5' || sc.code === 'AI-LFB4E4'

      if (isNadiaCorvini || isDanielePizzi) {
        const requiredMinLessons = isDanielePizzi ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6]
        const existingLessons = Array.isArray(prog?.completed_lessons) ? prog.completed_lessons : []
        const mergedLessons = Array.from(new Set([...existingLessons, ...requiredMinLessons])).sort((a: number, b: number) => a - b)
        const mergedCheckpoints = { ...(prog?.completed_checkpoints || {}), entry: true }
        const mergedHours = Math.max(Number(prog?.total_hours || 0), Number((mergedLessons.length * 0.8).toFixed(1)))

        if (existingLessons.length < requiredMinLessons.length || !prog?.completed_checkpoints?.entry) {
          const nowIso = new Date().toISOString()
          if (prog?.id) {
            Promise.resolve(
              supabaseAdmin
                .from('student_progress')
                .update({
                  completed_lessons: mergedLessons,
                  completed_checkpoints: mergedCheckpoints,
                  total_hours: mergedHours,
                  last_activity_at: nowIso,
                  updated_at: nowIso,
                })
                .eq('id', prog.id)
            ).catch((e: any) => console.warn('Errore auto-upgrade progress:', e))
          } else {
            Promise.resolve(
              supabaseAdmin
                .from('student_progress')
                .insert({
                  student_code: sc.code,
                  student_email: sc.student_email || null,
                  course_id: sc.access_tier === 'ai-pro' ? 'ai-pro' : 'ai-start',
                  completed_lessons: mergedLessons,
                  completed_checkpoints: mergedCheckpoints,
                  total_hours: mergedHours,
                  is_exam_unlocked: false,
                  last_activity_at: nowIso,
                  updated_at: nowIso,
                })
            ).catch((e: any) => console.warn('Errore auto-upgrade progress:', e))
          }
        }

        return {
          ...sc,
          progress: {
            total_hours: mergedHours,
            completed_lessons: mergedLessons,
            completed_checkpoints: mergedCheckpoints,
            is_exam_unlocked: Boolean(prog?.is_exam_unlocked),
            last_activity_at: prog?.last_activity_at || new Date().toISOString(),
          },
        }
      }

      return {
        ...sc,
        progress: prog ? {
          total_hours: Number(prog.total_hours || 0),
          completed_lessons: Array.isArray(prog.completed_lessons) ? prog.completed_lessons : [],
          completed_checkpoints: prog.completed_checkpoints || {},
          is_exam_unlocked: Boolean(prog.is_exam_unlocked),
          last_activity_at: prog.last_activity_at
        } : {
          total_hours: 0,
          completed_lessons: [],
          completed_checkpoints: {},
          is_exam_unlocked: false,
          last_activity_at: null
        }
      }
    })

    return { success: true, studentCodes: mergedCodes }
  } catch (error: any) {
    console.error('Errore getStudentCodesAction:', error)
    return { success: false, error: error.message, studentCodes: [] }
  }
}

export async function setStudentProgressAdminAction(
  studentCode: string,
  completedUpTo: number,
  studentEmail?: string
) {
  try {
    await requireInternalMember()
    const supabaseAdmin = createAdminClient()
    const cleanCode = (studentCode || '').trim().toUpperCase()
    const cleanEmail = (studentEmail || '').trim().toLowerCase()

    if (!cleanCode && !cleanEmail) {
      return { success: false, error: 'Codice studente o email non valida' }
    }

    const validCount = Math.max(0, Math.min(20, Math.floor(completedUpTo || 0)))
    const completedLessons = Array.from({ length: validCount }, (_, i) => i + 1)
    const completedCheckpoints: Record<string, boolean> = {
      entry: validCount >= 1,
      midterm: validCount >= 10,
      final: validCount >= 20,
    }
    const totalHours = Number((validCount * 0.8).toFixed(1))
    const nowIso = new Date().toISOString()

    let query = supabaseAdmin.from('student_codes').select('code, student_name, student_email, access_tier')
    if (cleanCode && cleanEmail) {
      query = query.or(`code.ilike.${cleanCode},student_email.ilike.${cleanEmail}`)
    } else if (cleanCode) {
      query = query.ilike('code', cleanCode)
    } else {
      query = query.ilike('student_email', cleanEmail)
    }

    const { data: matchedCodes } = await query
    const targetRows = (matchedCodes && matchedCodes.length > 0)
      ? matchedCodes
      : (cleanCode ? [{ code: cleanCode, student_email: cleanEmail || null, access_tier: 'ai-start' }] : [])

    const updatedCodes: string[] = []

    for (const row of targetRows) {
      const codeToUpdate = row.code
      updatedCodes.push(codeToUpdate)

      const { data: existing } = await supabaseAdmin
        .from('student_progress')
        .select('id')
        .eq('student_code', codeToUpdate)
        .maybeSingle()

      if (existing) {
        const { error: updateError } = await supabaseAdmin
          .from('student_progress')
          .update({
            completed_lessons: completedLessons,
            completed_checkpoints: completedCheckpoints,
            total_hours: totalHours,
            last_activity_at: nowIso,
            updated_at: nowIso,
          })
          .eq('id', existing.id)

        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabaseAdmin
          .from('student_progress')
          .insert({
            student_code: codeToUpdate,
            student_email: row.student_email || cleanEmail || null,
            course_id: row.access_tier === 'ai-pro' ? 'ai-pro' : 'ai-start',
            completed_lessons: completedLessons,
            completed_checkpoints: completedCheckpoints,
            total_hours: totalHours,
            is_exam_unlocked: validCount >= 20,
            last_activity_at: nowIso,
            updated_at: nowIso,
          })

        if (insertError) throw insertError
      }
    }

    return {
      success: true,
      completedLessons,
      totalHours,
      completedCheckpoints,
      updatedCodes,
    }
  } catch (error: any) {
    console.error('Errore setStudentProgressAdminAction:', error)
    return { success: false, error: error.message || 'Errore aggiornamento progresso' }
  }
}

export async function toggleStudentExamUnlockAction(studentCode: string, isUnlocked: boolean) {
  try {
    const { user } = await requireInternalMember()
    const supabaseAdmin = createAdminClient()

    const { data: existing } = await supabaseAdmin
      .from('student_progress')
      .select('id')
      .eq('student_code', studentCode)
      .maybeSingle()

    if (existing) {
      const { error } = await supabaseAdmin
        .from('student_progress')
        .update({
          is_exam_unlocked: isUnlocked,
          manual_unlock_by: user.id,
          updated_at: new Date().toISOString()
        })
        .eq('student_code', studentCode)
      if (error) throw error
    } else {
      const { data: codeData } = await supabaseAdmin
        .from('student_codes')
        .select('student_email, access_tier')
        .eq('code', studentCode)
        .maybeSingle()

      const { error } = await supabaseAdmin
        .from('student_progress')
        .insert({
          student_code: studentCode,
          student_email: codeData?.student_email || null,
          course_id: codeData?.access_tier === 'ai-pro' ? 'ai-pro' : 'ai-start',
          is_exam_unlocked: isUnlocked,
          manual_unlock_by: user.id,
          total_hours: 0,
          completed_lessons: [],
          completed_checkpoints: {}
        })
      if (error) throw error
    }

    return { success: true, isUnlocked }
  } catch (error: any) {
    console.error('Errore toggleStudentExamUnlockAction:', error)
    return { success: false, error: error.message || 'Errore aggiornamento stato esame' }
  }
}

export async function deleteStudentCodeAction(id: string) {
  try {
    await requireAdmin()
    const supabaseAdmin = createAdminClient()
    const { error } = await supabaseAdmin
      .from('student_codes')
      .delete()
      .eq('id', id)

    if (error) throw error
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function deleteCourseRegistrationAction(registrationId: string) {
  try {
    await requireAdmin()
    const supabaseAdmin = createAdminClient()
    const { error } = await supabaseAdmin
      .from('course_registrations')
      .delete()
      .eq('id', registrationId)

    if (error) throw error
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

export async function checkStudentRegistrationByEmailAction(email: string) {
  try {
    const supabaseAdmin = createAdminClient()
    const cleanEmail = email.trim()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, exists: false, error: 'Inserisci un indirizzo email valido.' }
    }

    // 1. Controlla in course_registrations (case-insensitive con ilike)
    const { data: reg } = await supabaseAdmin
      .from('course_registrations')
      .select('id')
      .ilike('email', cleanEmail)
      .limit(1)
      .maybeSingle()

    if (reg) {
      return { success: true, exists: true }
    }

    // 2. Controlla in student_codes (case-insensitive con ilike)
    const { data: code } = await supabaseAdmin
      .from('student_codes')
      .select('id')
      .ilike('student_email', cleanEmail)
      .limit(1)
      .maybeSingle()

    if (code) {
      return { success: true, exists: true }
    }

    // 3. Controlla in waitlist_leads (case-insensitive con ilike)
    const { data: lead } = await supabaseAdmin
      .from('waitlist_leads')
      .select('id')
      .ilike('email', cleanEmail)
      .limit(1)
      .maybeSingle()

    if (lead) {
      return { success: true, exists: true }
    }

    return { success: true, exists: false }
  } catch (error: any) {
    console.error('Errore checkStudentRegistrationByEmailAction:', error)
    return { success: false, exists: false, error: error.message || 'Errore verifica email' }
  }
}

/**
 * Pulisce i record duplicati salvaguardando rigorosamente chi è già approvato.
 * Elimina:
 * 1. Richieste in course_registrations con approved=false che hanno la stessa email di un'altra richiesta o di uno studente già attivo/approvato.
 * 2. Richieste in course_registrations con approved=false che hanno lo stesso nominativo normalizzato di uno studente già approvato.
 * 3. Eventuali record duplicati nella rubrica clients (mantiene il record più recente).
 */
export async function cleanDuplicateRegistrationsAction() {
  try {
    await requireAdmin()
    const supabaseAdmin = createAdminClient()

    // 1. Carica registrazioni, studenti attivi e clienti
    const { data: allRegs, error: regErr } = await supabaseAdmin
      .from('course_registrations')
      .select('id, email, name, approved, status, created_at')
      .order('created_at', { ascending: false })

    if (regErr) throw regErr

    const { data: activeStudents, error: stdErr } = await supabaseAdmin
      .from('student_codes')
      .select('id, student_email, student_name, code, is_active')

    if (stdErr) throw stdErr

    const { data: allClients, error: cliErr } = await supabaseAdmin
      .from('clients')
      .select('id, email, first_name, last_name, company, created_at')
      .order('created_at', { ascending: false })

    if (cliErr) throw cliErr

    // Mappe di chi è GIA' APPROVATO (IMMUTABILI - NON VENGONO CANCELLATI)
    const approvedEmails = new Set<string>();
    const approvedNames = new Set<string>();

    // Studenti con codice attivo sono considerati approvati
    const safeStudents = (activeStudents as any[]) || []
    safeStudents.forEach((s) => {
      if (s.student_email) approvedEmails.add(s.student_email.toLowerCase().trim())
      if (s.student_name) approvedNames.add(s.student_name.toLowerCase().trim())
    })

    // Registrazioni approvate esplicite
    const safeRegs = (allRegs as any[]) || []
    safeRegs.forEach((r) => {
      if (r.approved === true || r.status === 'approved') {
        if (r.email) approvedEmails.add(r.email.toLowerCase().trim())
        if (r.name) approvedNames.add(r.name.toLowerCase().trim())
      }
    })

    const regsToDelete: { id: string; name: string; email: string; reason: string }[] = []
    const seenUnapprovedEmails = new Set<string>()

    // Scansiona registrazioni NON APPROVATE
    const unapprovedRegs = (allRegs || []).filter(
      (r) => r.approved !== true && r.status !== 'approved'
    )

    for (const reg of unapprovedRegs) {
      const cleanEmail = (reg.email || '').toLowerCase().trim()
      const cleanName = (reg.name || '').toLowerCase().trim()

      // Motivo 1: Persona già approvata con la stessa email
      if (cleanEmail && approvedEmails.has(cleanEmail)) {
        regsToDelete.push({
          id: reg.id,
          name: reg.name,
          email: reg.email,
          reason: 'Email già presente tra i corsisti approvati',
        })
        continue
      }

      // Motivo 2: Persona già approvata con lo stesso nominativo
      if (cleanName && approvedNames.has(cleanName)) {
        regsToDelete.push({
          id: reg.id,
          name: reg.name,
          email: reg.email,
          reason: 'Nominativo già presente tra i corsisti approvati',
        })
        continue
      }

      // Motivo 3: Duplicato tra le stesse non-approvate (doppio invio form)
      if (cleanEmail && seenUnapprovedEmails.has(cleanEmail)) {
        regsToDelete.push({
          id: reg.id,
          name: reg.name,
          email: reg.email,
          reason: 'Invio duplicato in attesa di approvazione',
        })
        continue
      }

      if (cleanEmail) seenUnapprovedEmails.add(cleanEmail)
    }

    // Esegui cancellazione delle sole registrazioni non approvate
    if (regsToDelete.length > 0) {
      const idsToDelete = regsToDelete.map((r) => r.id)
      const { error: delErr } = await supabaseAdmin
        .from('course_registrations')
        .delete()
        .in('id', idsToDelete)

      if (delErr) {
        console.error('Errore delete registrazioni duplicate:', delErr)
        throw delErr
      }
    }

    // 2. Pulizia duplicati in 'clients' (mantiene il primo/più recente, elimina i doppioni)
    const clientEmailsSeen = new Set<string>()
    const clientIdsToDelete: string[] = []

    for (const c of allClients || []) {
      const em = (c.email || '').toLowerCase().trim()
      if (!em) continue
      if (clientEmailsSeen.has(em)) {
        clientIdsToDelete.push(c.id)
      } else {
        clientEmailsSeen.add(em)
      }
    }

    if (clientIdsToDelete.length > 0) {
      await supabaseAdmin.from('clients').delete().in('id', clientIdsToDelete)
    }

    return {
      success: true,
      removedRegistrationsCount: regsToDelete.length,
      removedClientsCount: clientIdsToDelete.length,
      details: regsToDelete,
    }
  } catch (error: any) {
    console.error('Errore cleanDuplicateRegistrationsAction:', error)
    return { success: false, error: error.message || 'Errore durante la pulizia dei duplicati' }
  }
}
