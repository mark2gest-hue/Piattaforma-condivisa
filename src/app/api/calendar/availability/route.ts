import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

// Orari lavorativi standard disponibili per meeting di live chat / demo
const DEFAULT_BUSINESS_HOURS = [
  '09:00', '09:45', '10:30', '11:15', '12:00',
  '14:00', '14:45', '15:30', '16:15', '17:00', '17:45'
]

// Origini consentite per prenotazioni cross-origin (CORS strict)
const ALLOWED_ORIGINS = new Set<string>([
  'https://aiutiamoci.cloud',
  'https://www.aiutiamoci.cloud',
  'https://mark2.cloud',
  'https://www.mark2.cloud',
  'https://impresa.aiutiamoci.cloud',
  ...(process.env.NODE_ENV !== 'production'
    ? ['http://localhost:3000', 'http://localhost:3002', 'http://127.0.0.1:3000']
    : []),
])

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('origin') || ''
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://aiutiamoci.cloud'
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
const RATE_LIMIT_MAX_REQUESTS = 5
const bookingRateLimitMap = new Map<string, { count: number; resetAt: number }>()

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim()
    if (firstIp) return firstIp
  }
  return 'unknown'
}

function checkBookingRateLimit(ip: string): boolean {
  const now = Date.now()
  if (bookingRateLimitMap.size > 500) {
    for (const [key, entry] of bookingRateLimitMap.entries()) {
      if (entry.resetAt <= now) {
        bookingRateLimitMap.delete(key)
      }
    }
  }
  const existing = bookingRateLimitMap.get(ip)
  if (!existing || existing.resetAt <= now) {
    bookingRateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return true
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false
  }
  existing.count += 1
  return true
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCorsHeaders(request),
  })
}

/**
 * GET /api/calendar/availability?date=YYYY-MM-DD
 * Restituisce gli slot disponibili per la data richiesta escludendo quelli già occupati in calendar_events.
 */
export async function GET(request: Request) {
  const corsHeaders = getCorsHeaders(request)
  try {
    const { searchParams } = new URL(request.url)
    const dateStr = searchParams.get('date')

    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return NextResponse.json(
        { error: 'Parametro date obbligatorio nel formato YYYY-MM-DD' },
        { status: 400, headers: corsHeaders }
      )
    }

    const targetDate = new Date(`${dateStr}T00:00:00Z`)
    const dayOfWeek = targetDate.getUTCDay()

    // Escludi weekend (0 = Domenica, 6 = Sabato)
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return NextResponse.json(
        {
          date: dateStr,
          isWeekend: true,
          slots: [],
          message: 'Fine settimana: il servizio live chat è attivo da Lunedì a Venerdì.',
        },
        { headers: corsHeaders }
      )
    }

    const supabaseAdmin = createAdminClient()

    // 1. Cerca eventi già fissati per questa data
    const { data: existingEvents, error: dbError } = await supabaseAdmin
      .from('calendar_events')
      .select('event_time, title')
      .eq('event_date', dateStr)

    if (dbError) {
      console.error('Errore query calendar_events:', dbError.message)
    }

    const bookedTimes = new Set<string>()
    if (existingEvents) {
      existingEvents.forEach(ev => {
        if (ev.event_time) {
          bookedTimes.add(ev.event_time.trim())
        }
      })
    }

    // 2. Filtra gli slot disponibili
    const availableSlots = DEFAULT_BUSINESS_HOURS.map(time => ({
      time,
      available: !bookedTimes.has(time),
    }))

    return NextResponse.json(
      {
        date: dateStr,
        isWeekend: false,
        allSlots: DEFAULT_BUSINESS_HOURS,
        availableSlots: availableSlots.filter(s => s.available).map(s => s.time),
        slots: availableSlots,
      },
      { headers: corsHeaders }
    )
  } catch (err: any) {
    console.error('Errore availability calendar:', err)
    return NextResponse.json(
      { error: err?.message || 'Errore interno' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/**
 * POST /api/calendar/availability
 * Prenota un appuntamento inserendolo in calendar_events e sincronizzandolo come lead in Call Fissata nel CRM (/clienti).
 */
export async function POST(request: Request) {
  const corsHeaders = getCorsHeaders(request)
  try {
    const clientIp = getClientIp(request)
    if (!checkBookingRateLimit(clientIp)) {
      return NextResponse.json(
        { error: 'Troppe richieste di prenotazione. Riprova tra qualche minuto.' },
        { status: 429, headers: corsHeaders }
      )
    }

    const body = await request.json()
    const {
      name,
      email,
      phone = '',
      company = '',
      date,
      time,
      notes = '',
      callType = 'business', // 'business' | 'academy'
    } = body ?? {}

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof date !== 'string' ||
      typeof time !== 'string'
    ) {
      return NextResponse.json(
        { error: 'I campi Nome, Email, Data e Orario sono obbligatori.' },
        { status: 400, headers: corsHeaders }
      )
    }

    const cleanName = name.trim().slice(0, 120)
    const cleanEmail = email.trim().toLowerCase()
    const cleanDate = date.trim()
    const cleanTime = time.trim()
    const cleanPhone = (typeof phone === 'string' ? phone.trim() : '').slice(0, 40)
    const cleanCompany = (typeof company === 'string' ? company.trim() : '').slice(0, 120)
    const cleanNotes = (typeof notes === 'string' ? notes.trim() : '').slice(0, 1000)

    if (!cleanName || !cleanEmail || !cleanDate || !cleanTime) {
      return NextResponse.json(
        { error: 'I campi Nome, Email, Data e Orario sono obbligatori.' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      return NextResponse.json(
        { error: 'Formato data non valido (richiesto YYYY-MM-DD).' },
        { status: 400, headers: corsHeaders }
      )
    }

    const targetDate = new Date(`${cleanDate}T00:00:00Z`)
    if (
      Number.isNaN(targetDate.getTime()) ||
      targetDate.toISOString().slice(0, 10) !== cleanDate
    ) {
      return NextResponse.json(
        { error: 'Data non valida.' },
        { status: 400, headers: corsHeaders }
      )
    }

    const dayOfWeek = targetDate.getUTCDay()
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return NextResponse.json(
        { error: 'Le prenotazioni sono disponibili solo da Lunedì a Venerdì.' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!DEFAULT_BUSINESS_HOURS.includes(cleanTime)) {
      return NextResponse.json(
        { error: 'Orario selezionato non valido.' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { error: 'Indirizzo email non valido.' },
        { status: 400, headers: corsHeaders }
      )
    }

    const supabaseAdmin = createAdminClient()

    // 1. Controllo preventivo anti-conflitto / accavallamento
    const { data: conflict } = await supabaseAdmin
      .from('calendar_events')
      .select('id, title')
      .eq('event_date', cleanDate)
      .eq('event_time', cleanTime)
      .maybeSingle()

    if (conflict) {
      return NextResponse.json(
        {
          error: 'Lo slot selezionato è già stato prenotato da un altro utente. Scegli un altro orario.',
          conflict: true,
        },
        { status: 409, headers: corsHeaders }
      )
    }

    // 2. Meet URL dedicato in base al tipo di call
    const normalizedCallType = callType === 'academy' ? 'academy' : 'business'
    const meetUrl = normalizedCallType === 'academy'
      ? 'https://meet.google.com/wsv-bqxm-bvr'
      : 'https://meet.google.com/yme-pyws-osa'

    const callTypeLabel = normalizedCallType === 'academy' ? 'Orientamento Academy Corsi AI' : 'Consulenza B2B & Automazione AI'

    const description = `Call: ${callTypeLabel}\n` +
      `Referente: ${cleanName} (${cleanCompany || 'Privato / PMI'})\n` +
      `Email: ${cleanEmail} | Tel: ${cleanPhone || 'N/D'}\n` +
      `Note: ${cleanNotes || 'Prenotazione diretta da https://aiutiamoci.cloud/prenota'}\n` +
      `[MEET: ${meetUrl}]`

    // 3. Inserimento in calendar_events
    const { data: newEvent, error: insertError } = await supabaseAdmin
      .from('calendar_events')
      .insert({
        title: `📞 Call (${normalizedCallType === 'academy' ? 'Academy' : 'B2B'}): ${cleanName} ${cleanCompany ? `[${cleanCompany}]` : ''}`.trim(),
        description,
        event_date: cleanDate,
        event_time: cleanTime,
        category: 'meeting',
      })
      .select()
      .single()

    if (insertError) {
      console.error('Errore inserimento calendar_events:', insertError.message)
      return NextResponse.json(
        { error: `Errore salvataggio calendario: ${insertError.message}` },
        { status: 500, headers: corsHeaders }
      )
    }

    // 4. Sincronizzazione automatica CRM (public.clients) -> Spostamento istantaneo in "Call Fissata"
    try {
      const parts = cleanName.split(/\s+/)
      const firstName = parts[0] || 'Contatto'
      const lastName = parts.slice(1).join(' ') || ''
      const dealValue = 0
      const clientCategory: 'academy' | 'business' = normalizedCallType === 'academy' ? 'academy' : 'business'

      const crmNotes = `[STAGE:call_fissata|VAL:${dealValue}]\n📅 Call fissata per il ${cleanDate} alle ${cleanTime} (${callTypeLabel}). ${cleanNotes ? 'Argomento: ' + cleanNotes : ''}`.trim()

      const { data: existingClient } = await (supabaseAdmin
        .from('clients') as any)
        .select('id, first_name, last_name, phone, company, status, notes')
        .eq('email', cleanEmail)
        .maybeSingle()

      if (existingClient) {
        const oldMatch =
          typeof existingClient.notes === 'string'
            ? existingClient.notes.match(/^\[STAGE:([a-z_]+)\|VAL:([0-9.]+)\]\s*/i)
            : null
        const preservedVal = oldMatch ? parseFloat(oldMatch[2]) || 0 : 0
        const strippedNotes =
          oldMatch && typeof existingClient.notes === 'string'
            ? existingClient.notes.replace(oldMatch[0], '').trim()
            : (existingClient.notes || '').trim()
        const callHeader = `[STAGE:call_fissata|VAL:${preservedVal}]\n📅 Call fissata per il ${cleanDate} alle ${cleanTime} (${callTypeLabel}). ${cleanNotes ? 'Argomento: ' + cleanNotes : ''}`.trim()
        const updatedNotes = strippedNotes
          ? `${callHeader}\n---\n${strippedNotes}`
          : callHeader

        await (supabaseAdmin
          .from('clients') as any)
          .update({
            first_name: existingClient.first_name || firstName,
            last_name: existingClient.last_name || lastName || undefined,
            phone: existingClient.phone || cleanPhone || undefined,
            company: existingClient.company || cleanCompany || undefined,
            status: existingClient.status === 'active' ? 'active' : 'prospect',
            notes: updatedNotes,
          })
          .eq('id', existingClient.id)
      } else {
        await (supabaseAdmin
          .from('clients') as any)
          .insert({
            first_name: firstName,
            last_name: lastName,
            email: cleanEmail,
            phone: cleanPhone || null,
            company: cleanCompany || null,
            category: clientCategory,
            status: 'prospect',
            notes: crmNotes,
          })
      }
    } catch (crmErr: any) {
      console.error('Errore sync CRM lead (non bloccante per la prenotazione):', crmErr?.message)
    }

    return NextResponse.json(
      {
        success: true,
        eventId: newEvent?.id,
        meetUrl,
        date: cleanDate,
        time: cleanTime,
        callType: normalizedCallType,
        callTypeLabel,
        message: 'Appuntamento fissato con successo nel calendario del team.',
      },
      { headers: corsHeaders }
    )
  } catch (err: any) {
    console.error('Errore booking calendar:', err)
    return NextResponse.json(
      { error: err?.message || 'Errore interno' },
      { status: 500, headers: corsHeaders }
    )
  }
}
