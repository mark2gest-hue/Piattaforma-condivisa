import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { createAdminClient } from '@/lib/supabase/server'
import { getAllPushSubscriptions, sendWebPushNotification } from '@/lib/web-push'
import { sendEmailWithFallback } from '@/lib/email-sender'

const CHANNELS_LOCAL_FILE = path.join(process.cwd(), '.chat-channels.json')
const COLLABORATORS_LOCAL_FILE = path.join(process.cwd(), '.chat-collaborators.json')
const LOCAL_SUPPORT_FILE = path.join(process.cwd(), '.support-tickets.json')

const PREVIEW_STUDENT_CODES = new Set(['DEMO2026', 'SUPERADMIN', 'TEAM-PREVIEW'])
const DM_CHANNEL_PREFIX_RE = /^dm[:_-]/i

// Anti-replay store in-memory: jti -> exp (Unix seconds)
const usedJtiStore = new Map<string, number>()

export interface AiubotBridgeTokenPayload {
  user_id: string
  capability: string
  scope: string
  action: string
  body_sha256: string
  jti: string
  exp: number
}

export type BridgeServiceError = {
  ok: false
  status: 400 | 401 | 403 | 404 | 500
  code: string
  error: string
}

export type BridgeVerifyResult =
  | { ok: true; payload: AiubotBridgeTokenPayload }
  | BridgeServiceError

export interface BridgeActorProfile {
  id: string
  full_name: string
  email: string
  role: string
  isCollaborator: boolean
}

export interface BridgeChannelSummary {
  name: string
  desc: string
  is_private: boolean
}

export interface BridgeChatMessageDTO {
  id: string
  channel: string
  sender_name: string
  is_student: boolean
  content: string
  created_at: string
}

export type SupportCategory = 'tecnico' | 'didattica' | 'commerciale'
export type SupportTicketStatus = 'open' | 'pending' | 'resolved'

export interface SupportMessageItem {
  id: string
  ticket_id: string
  sender_type: 'student' | 'staff' | 'system'
  sender_id: string
  sender_name: string
  content: string
  attachments?: any[]
  created_at: string
}

export interface SupportTicketItem {
  id: string
  requester_type: 'student' | 'b2b'
  student_id: string
  student_code: string
  requester_name: string
  requester_email: string
  company_name?: string | null
  course_id?: string | null
  lesson_id?: number | null
  lesson_title?: string | null
  category: SupportCategory
  subject: string
  status: SupportTicketStatus
  priority: string
  assigned_to?: string | null
  assigned_name?: string | null
  last_message_at: string
  student_last_read_at?: string | null
  staff_last_read_at?: string | null
  created_at: string
  updated_at: string
  messages: SupportMessageItem[]
}

interface CustomChannelRecord {
  id: string
  name: string
  desc: string
  isPrivate: boolean
  memberIds: string[]
  createdBy?: string
  createdAt?: string
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex')
}

function normalizeBase64Url(input: string): string {
  return input.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function purgeExpiredJtis(nowSec: number): void {
  for (const [jti, expAt] of usedJtiStore.entries()) {
    if (expAt <= nowSec) {
      usedJtiStore.delete(jti)
    }
  }
}

export function verifyAiubotBridgeToken(
  token: string | null | undefined,
  rawBody: string,
  expectedAction: string,
  expectedCap: string,
  expectedScope: string
): BridgeVerifyResult {
  const secret = (process.env.PLATFORM_BRIDGE_HMAC_SECRET || '').trim()
  if (!secret || secret.length < 32) {
    return {
      ok: false,
      status: 500,
      code: 'bridge_misconfigured',
      error: 'PLATFORM_BRIDGE_HMAC_SECRET missing or too short',
    }
  }

  const nowSec = Math.floor(Date.now() / 1000)
  purgeExpiredJtis(nowSec)

  if (!token || typeof token !== 'string') {
    return {
      ok: false,
      status: 401,
      code: 'missing_token',
      error: 'Missing bridge authorization token',
    }
  }

  const parts = token.trim().split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_token_format',
      error: 'Invalid bridge token format',
    }
  }

  const [payloadB64, sigB64] = parts

  let providedSig: Buffer
  try {
    providedSig = Buffer.from(normalizeBase64Url(sigB64), 'base64url')
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'invalid_signature',
      error: 'Malformed token signature',
    }
  }

  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64, 'utf8').digest()
  if (
    providedSig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(providedSig, expectedSig)
  ) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_signature',
      error: 'Invalid bridge token signature',
    }
  }

  let parsed: any
  try {
    const jsonRaw = Buffer.from(normalizeBase64Url(payloadB64), 'base64url').toString('utf8')
    parsed = JSON.parse(jsonRaw)
  } catch {
    return {
      ok: false,
      status: 401,
      code: 'invalid_payload',
      error: 'Invalid bridge token payload',
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_payload',
      error: 'Bridge token payload must be a JSON object',
    }
  }

  const userId = typeof parsed.user_id === 'string' ? parsed.user_id.trim() : ''
  const capability = typeof parsed.capability === 'string' ? parsed.capability.trim() : ''
  const scope = typeof parsed.scope === 'string' ? parsed.scope.trim() : ''
  const action = typeof parsed.action === 'string' ? parsed.action.trim() : ''
  const bodySha = typeof parsed.body_sha256 === 'string' ? parsed.body_sha256.trim().toLowerCase() : ''
  const jti = typeof parsed.jti === 'string' ? parsed.jti.trim() : ''
  const exp = parsed.exp

  if (!userId || !jti || typeof exp !== 'number' || !Number.isFinite(exp)) {
    return {
      ok: false,
      status: 401,
      code: 'invalid_claims',
      error: 'Missing required token claims',
    }
  }

  if (exp <= nowSec || exp - nowSec > 65) {
    return {
      ok: false,
      status: 401,
      code: 'token_expired',
      error: 'Bridge token expired or TTL exceeds allowed window',
    }
  }

  if (capability !== expectedCap || scope !== expectedScope || action !== expectedAction) {
    return {
      ok: false,
      status: 403,
      code: 'forbidden_capability',
      error: 'Token capability, scope or action mismatch',
    }
  }

  const expectedBodySha = sha256Hex(rawBody)
  const actualBodyBuf = Buffer.from(bodySha, 'utf8')
  const expectedBodyBuf = Buffer.from(expectedBodySha, 'utf8')
  if (
    actualBodyBuf.length !== expectedBodyBuf.length ||
    !crypto.timingSafeEqual(actualBodyBuf, expectedBodyBuf)
  ) {
    return {
      ok: false,
      status: 401,
      code: 'body_hash_mismatch',
      error: 'Request body digest mismatch',
    }
  }

  if (usedJtiStore.has(jti)) {
    return {
      ok: false,
      status: 401,
      code: 'replay_detected',
      error: 'Bridge token jti already consumed',
    }
  }

  usedJtiStore.set(jti, exp)

  return {
    ok: true,
    payload: {
      user_id: userId,
      capability,
      scope,
      action,
      body_sha256: bodySha,
      jti,
      exp,
    },
  }
}

function readLocalCollaboratorIds(): Set<string> {
  try {
    if (!fs.existsSync(COLLABORATORS_LOCAL_FILE)) return new Set()
    const raw = fs.readFileSync(COLLABORATORS_LOCAL_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? new Set(parsed.filter((id): id is string => typeof id === 'string' && id.length > 0))
      : new Set()
  } catch {
    return new Set()
  }
}

function readLocalCustomChannels(): CustomChannelRecord[] {
  try {
    if (!fs.existsSync(CHANNELS_LOCAL_FILE)) return []
    const raw = fs.readFileSync(CHANNELS_LOCAL_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function resolveActorProfile(
  userId: string
): Promise<{ ok: true; actor: BridgeActorProfile } | BridgeServiceError> {
  const cleanUserId = (userId || '').trim()
  if (!cleanUserId) {
    return { ok: false, status: 403, code: 'actor_forbidden', error: 'Actor user_id missing' }
  }

  const admin = createAdminClient()
  const { data: profile, error: profErr } = await (admin.from('profiles') as any)
    .select('id, full_name, email, role, is_active, is_agent')
    .eq('id', cleanUserId)
    .maybeSingle()

  if (profErr || !profile || profile.is_active === false || profile.is_agent === true) {
    return {
      ok: false,
      status: 403,
      code: 'actor_forbidden',
      error: 'Utente non attivo o non autorizzato',
    }
  }

  let authMetaRole: string | undefined
  try {
    const { data: authData } = await admin.auth.admin.getUserById(cleanUserId)
    authMetaRole = authData?.user?.user_metadata?.role
  } catch {
    // Continua con le altre fonti se getUserById non disponibile
  }

  const localCollaboratorIds = readLocalCollaboratorIds()
  const isCollaborator =
    profile.role === 'collaborator' ||
    authMetaRole === 'collaborator' ||
    localCollaboratorIds.has(cleanUserId)

  const fullName =
    (typeof profile.full_name === 'string' && profile.full_name.trim()) ||
    (typeof profile.email === 'string' && profile.email.split('@')[0]) ||
    'Team'

  return {
    ok: true,
    actor: {
      id: profile.id,
      full_name: fullName,
      email: typeof profile.email === 'string' ? profile.email : '',
      role: isCollaborator ? 'collaborator' : profile.role || 'member',
      isCollaborator,
    },
  }
}

async function buildAllowedChannelsMap(
  actor: BridgeActorProfile
): Promise<Map<string, CustomChannelRecord>> {
  const admin = createAdminClient()
  const merged = new Map<string, CustomChannelRecord>()

  for (const ch of readLocalCustomChannels()) {
    if (ch?.name) {
      merged.set(ch.name, {
        id: ch.id,
        name: ch.name,
        desc: ch.desc || '',
        isPrivate: Boolean(ch.isPrivate),
        memberIds: Array.isArray(ch.memberIds) ? ch.memberIds : [],
        createdBy: ch.createdBy,
        createdAt: ch.createdAt,
      })
    }
  }

  try {
    const { data } = await (admin.from('chat_channels') as any).select('*')
    if (Array.isArray(data)) {
      for (const row of data) {
        if (!row?.name) continue
        merged.set(row.name, {
          id: row.id,
          name: row.name,
          desc: row.description || '',
          isPrivate: Boolean(row.is_private),
          memberIds: Array.isArray(row.member_ids) ? row.member_ids : [],
          createdBy: row.created_by,
          createdAt: row.created_at,
        })
      }
    }
  } catch {
    // Tabella chat_channels non ancora disponibile sul DB remoto
  }

  const allowlist = new Map<string, CustomChannelRecord>()

  if (!actor.isCollaborator) {
    allowlist.set('community-studenti', {
      id: 'system-community-studenti',
      name: 'community-studenti',
      desc: 'Community Corsisti AIutiamoci',
      isPrivate: false,
      memberIds: [],
    })
  }

  for (const ch of merged.values()) {
    const name = (ch.name || '').trim()
    if (!name || name === 'generale' || DM_CHANNEL_PREFIX_RE.test(name)) {
      continue
    }

    if (ch.isPrivate) {
      const isMember = ch.memberIds.includes(actor.id) || ch.createdBy === actor.id
      if (isMember) {
        allowlist.set(name, ch)
      }
    } else if (!actor.isCollaborator) {
      allowlist.set(name, ch)
    }
  }

  return allowlist
}

export async function listChannelsForUser(
  actor: BridgeActorProfile
): Promise<{ ok: true; channels: BridgeChannelSummary[] }> {
  const allowlist = await buildAllowedChannelsMap(actor)
  const channels: BridgeChannelSummary[] = Array.from(allowlist.values()).map((ch) => ({
    name: ch.name,
    desc: ch.desc,
    is_private: ch.isPrivate,
  }))
  return { ok: true, channels }
}

export async function readChannelMessagesForUser(
  actor: BridgeActorProfile,
  channel: string,
  limit = 15
): Promise<{ ok: true; channel: string; messages: BridgeChatMessageDTO[] } | BridgeServiceError> {
  const cleanChannel = typeof channel === 'string' ? channel.trim() : ''
  if (!cleanChannel || DM_CHANNEL_PREFIX_RE.test(cleanChannel)) {
    return {
      ok: false,
      status: 403,
      code: 'channel_forbidden',
      error: 'Canale non consentito',
    }
  }

  const allowlist = await buildAllowedChannelsMap(actor)
  if (!allowlist.has(cleanChannel)) {
    return {
      ok: false,
      status: 403,
      code: 'channel_forbidden',
      error: 'Accesso al canale non autorizzato',
    }
  }

  const parsedLimit = Number(limit)
  const safeLimit = Math.min(20, Math.max(1, Number.isFinite(parsedLimit) ? Math.floor(parsedLimit) : 15))

  const admin = createAdminClient()
  const { data, error } = await (admin.from('messages') as any)
    .select('id, channel, content, attachments, is_system, created_at, sender:profiles(id, full_name)')
    .eq('channel', cleanChannel)
    .order('created_at', { ascending: false })
    .limit(safeLimit)

  if (error) {
    return {
      ok: false,
      status: 500,
      code: 'db_error',
      error: error.message || 'Errore lettura messaggi canale',
    }
  }

  const chronological = Array.isArray(data) ? [...data].reverse() : []
  const messages: BridgeChatMessageDTO[] = chronological.map((row: any) => {
    const att = Array.isArray(row.attachments) ? row.attachments : []
    const meta = att.find((a: any) => a && a.type === '__chat_meta__')
    const isStudent = Boolean(meta?.sender_student_id)
    const senderObj = Array.isArray(row.sender) ? row.sender[0] : row.sender
    const senderName = isStudent
      ? (typeof meta?.sender_name === 'string' && meta.sender_name.trim()) || 'Studente'
      : (typeof senderObj?.full_name === 'string' && senderObj.full_name.trim()) ||
        (typeof meta?.sender_name === 'string' && meta.sender_name.trim()) ||
        (row.is_system ? 'Sistema' : 'Team')

    return {
      id: row.id,
      channel: row.channel,
      sender_name: senderName,
      is_student: isStudent,
      content: row.content || '',
      created_at: row.created_at,
    }
  })

  return { ok: true, channel: cleanChannel, messages }
}

export async function replyChannelAsUser(
  actor: BridgeActorProfile,
  channel: string,
  content: string
): Promise<{ ok: true; message: BridgeChatMessageDTO } | BridgeServiceError> {
  const cleanChannel = typeof channel === 'string' ? channel.trim() : ''
  if (!cleanChannel || DM_CHANNEL_PREFIX_RE.test(cleanChannel)) {
    return {
      ok: false,
      status: 403,
      code: 'channel_forbidden',
      error: 'Canale non consentito',
    }
  }

  const allowlist = await buildAllowedChannelsMap(actor)
  const targetChannel = allowlist.get(cleanChannel)
  if (!targetChannel) {
    return {
      ok: false,
      status: 403,
      code: 'channel_forbidden',
      error: 'Accesso al canale non autorizzato',
    }
  }

  const cleanContent = typeof content === 'string' ? content.trim() : ''
  if (!cleanContent || cleanContent.length > 4000) {
    return {
      ok: false,
      status: 400,
      code: 'invalid_content',
      error: 'Il messaggio deve avere tra 1 e 4000 caratteri',
    }
  }

  const admin = createAdminClient()
  const { data: inserted, error: insertErr } = await (admin.from('messages') as any)
    .insert({
      channel: cleanChannel,
      sender_id: actor.id,
      content: cleanContent,
      is_system: false,
      attachments: [],
    })
    .select('id, channel, content, created_at')
    .single()

  if (insertErr || !inserted) {
    return {
      ok: false,
      status: 500,
      code: 'db_error',
      error: insertErr?.message || 'Errore invio messaggio in chat',
    }
  }

  // Invio Web Push mirato nel rispetto rigoroso di canali pubblici vs privati
  try {
    const subs = await getAllPushSubscriptions(actor.id)
    if (subs.length > 0) {
      let pushTargets = [] as typeof subs

      if (targetChannel.isPrivate) {
        const allowedRecipients = new Set<string>([
          ...(targetChannel.memberIds || []),
          ...(targetChannel.createdBy ? [targetChannel.createdBy] : []),
        ])
        allowedRecipients.delete(actor.id)
        pushTargets = subs.filter((s) => s.user_id && allowedRecipients.has(s.user_id))
      } else {
        const localCollaboratorIds = readLocalCollaboratorIds()
        const { data: profiles } = await (admin.from('profiles') as any)
          .select('id, role, is_active, is_agent')

        const internalUserIds = new Set<string>()
        if (Array.isArray(profiles)) {
          for (const p of profiles) {
            if (
              p?.id &&
              p.id !== actor.id &&
              p.is_active !== false &&
              p.is_agent !== true &&
              p.role !== 'collaborator' &&
              !localCollaboratorIds.has(p.id)
            ) {
              internalUserIds.add(p.id)
            }
          }
        }

        pushTargets = subs.filter(
          (s) =>
            s.user_id &&
            !s.user_id.startsWith('student-') &&
            internalUserIds.has(s.user_id)
        )
      }

      if (pushTargets.length > 0) {
        const pushTitle = targetChannel.isPrivate
          ? `🔒 #${cleanChannel} — ${actor.full_name}`
          : `💬 #${cleanChannel} — ${actor.full_name}`
        await Promise.allSettled(
          pushTargets.map((sub) => {
            const isStudentSub = Boolean(sub.user_id && sub.user_id.startsWith('student-'))
            return sendWebPushNotification(sub, {
              title: pushTitle,
              body: cleanContent.slice(0, 180),
              url: isStudentSub
                ? `/corsi?channel=${encodeURIComponent(cleanChannel)}`
                : `/chat?channel=${encodeURIComponent(cleanChannel)}`,
              tag: `chat-${cleanChannel}`,
            })
          })
        )
      }
    }
  } catch (pushErr) {
    console.warn('[aiubot-bridge] Web Push chat warning:', pushErr)
  }

  return {
    ok: true,
    message: {
      id: inserted.id,
      channel: inserted.channel,
      sender_name: actor.full_name,
      is_student: false,
      content: inserted.content,
      created_at: inserted.created_at,
    },
  }
}

function readLocalTickets(): SupportTicketItem[] {
  try {
    if (!fs.existsSync(LOCAL_SUPPORT_FILE)) return []
    const raw = fs.readFileSync(LOCAL_SUPPORT_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalTickets(tickets: SupportTicketItem[]): void {
  try {
    fs.writeFileSync(LOCAL_SUPPORT_FILE, JSON.stringify(tickets, null, 2), 'utf8')
  } catch (err) {
    console.warn('[aiubot-bridge] Impossibile scrivere .support-tickets.json:', err)
  }
}

function upsertLocalTicket(ticket: SupportTicketItem): void {
  const list = readLocalTickets()
  const idx = list.findIndex((t) => t.id === ticket.id)
  if (idx >= 0) {
    list[idx] = ticket
  } else {
    list.unshift(ticket)
  }
  writeLocalTickets(list)
}

function mergeTicketLists(
  localList: SupportTicketItem[],
  dbRows: any[],
  dbMessages: any[]
): SupportTicketItem[] {
  const map = new Map<string, SupportTicketItem>()

  for (const t of localList) {
    map.set(t.id, {
      ...t,
      messages: Array.isArray(t.messages) ? [...t.messages] : [],
    })
  }

  const msgsByTicket = new Map<string, SupportMessageItem[]>()
  for (const m of dbMessages) {
    if (!m?.ticket_id) continue
    const arr = msgsByTicket.get(m.ticket_id) || []
    arr.push({
      id: m.id,
      ticket_id: m.ticket_id,
      sender_type: m.sender_type || 'student',
      sender_id: m.sender_id || '',
      sender_name: m.sender_name || 'Utente',
      content: m.content || '',
      attachments: Array.isArray(m.attachments) ? m.attachments : [],
      created_at: m.created_at || new Date().toISOString(),
    })
    msgsByTicket.set(m.ticket_id, arr)
  }

  for (const row of dbRows) {
    const existingLocal = map.get(row.id)
    const msgMap = new Map<string, SupportMessageItem>()
    for (const lm of existingLocal?.messages || []) {
      msgMap.set(lm.id, lm)
    }
    for (const dm of msgsByTicket.get(row.id) || []) {
      msgMap.set(dm.id, dm)
    }
    const mergedMsgs = Array.from(msgMap.values()).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )

    map.set(row.id, {
      id: row.id,
      requester_type: row.requester_type || 'student',
      student_id: row.student_id,
      student_code: row.student_code,
      requester_name: row.requester_name,
      requester_email: row.requester_email,
      company_name: row.company_name || null,
      course_id: row.course_id || null,
      lesson_id: row.lesson_id ?? null,
      lesson_title: row.lesson_title || null,
      category: row.category || 'tecnico',
      subject: row.subject,
      status: row.status || 'open',
      priority: row.priority || 'normal',
      assigned_to: row.assigned_to || null,
      assigned_name: row.assigned_name || null,
      last_message_at: row.last_message_at || row.created_at,
      student_last_read_at: row.student_last_read_at || null,
      staff_last_read_at: row.staff_last_read_at || null,
      created_at: row.created_at,
      updated_at: row.updated_at || row.created_at,
      messages: mergedMsgs,
    })
  }

  return Array.from(map.values())
    .filter((t) => !PREVIEW_STUDENT_CODES.has((t.student_code || '').trim().toUpperCase()))
    .sort(
      (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
    )
}

async function loadMergedStaffTickets(): Promise<SupportTicketItem[]> {
  const localTickets = readLocalTickets()
  let dbRows: any[] = []
  let dbMessages: any[] = []

  try {
    const admin = createAdminClient()
    const { data: tData } = await (admin.from('support_tickets') as any)
      .select('*')
      .order('last_message_at', { ascending: false })

    if (Array.isArray(tData) && tData.length > 0) {
      dbRows = tData
      const ids = tData.map((t: any) => t.id)
      const { data: mData } = await (admin.from('support_messages') as any)
        .select('*')
        .in('ticket_id', ids)
        .order('created_at', { ascending: true })
      if (Array.isArray(mData)) {
        dbMessages = mData
      }
    }
  } catch {
    // Fallback su store locale
  }

  return mergeTicketLists(localTickets, dbRows, dbMessages)
}

export async function listTicketsForStaff(
  actor: BridgeActorProfile,
  limit = 20
): Promise<{ ok: true; tickets: any[] } | BridgeServiceError> {
  if (actor.isCollaborator) {
    return {
      ok: false,
      status: 403,
      code: 'collaborator_forbidden',
      error: 'Accesso ai ticket negato ai collaboratori esterni',
    }
  }

  const parsedLimit = Number(limit)
  const safeLimit = Math.min(50, Math.max(1, Number.isFinite(parsedLimit) ? Math.floor(parsedLimit) : 20))

  const allTickets = await loadMergedStaffTickets()
  const activeTickets = allTickets
    .filter((t) => t.status === 'open' || t.status === 'pending')
    .slice(0, safeLimit)
    .map((t) => {
      const nonSystemLast =
        [...(t.messages || [])].reverse().find((m) => m.sender_type !== 'system') ||
        t.messages?.[t.messages.length - 1] ||
        null

      return {
        id: t.id,
        requester_type: t.requester_type,
        student_code: t.student_code,
        requester_name: t.requester_name,
        company_name: t.company_name || null,
        category: t.category,
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        assigned_to: t.assigned_to || null,
        assigned_name: t.assigned_name || null,
        last_message_at: t.last_message_at,
        created_at: t.created_at,
        message_count: (t.messages || []).length,
        last_message: nonSystemLast
          ? {
              sender_type: nonSystemLast.sender_type,
              sender_name: nonSystemLast.sender_name,
              content: nonSystemLast.content,
              created_at: nonSystemLast.created_at,
            }
          : null,
      }
    })

  return { ok: true, tickets: activeTickets }
}

export async function readTicketForStaff(
  actor: BridgeActorProfile,
  ticketId: string
): Promise<{ ok: true; ticket: SupportTicketItem } | BridgeServiceError> {
  if (actor.isCollaborator) {
    return {
      ok: false,
      status: 403,
      code: 'collaborator_forbidden',
      error: 'Accesso ai ticket negato ai collaboratori esterni',
    }
  }

  const cleanId = typeof ticketId === 'string' ? ticketId.trim() : ''
  if (!cleanId) {
    return { ok: false, status: 400, code: 'invalid_ticket_id', error: 'ticket_id mancante' }
  }

  const allTickets = await loadMergedStaffTickets()
  const ticket = allTickets.find((t) => t.id === cleanId)
  if (!ticket) {
    return { ok: false, status: 404, code: 'ticket_not_found', error: 'Ticket non trovato' }
  }

  return {
    ok: true,
    ticket: {
      ...ticket,
      messages: (ticket.messages || []).slice(-15),
    },
  }
}

export async function replyTicketAsStaff(
  actor: BridgeActorProfile,
  ticketId: string,
  content: string,
  nextStatus: 'pending' | 'resolved' = 'pending'
): Promise<
  { ok: true; ticket: SupportTicketItem; message: SupportMessageItem } | BridgeServiceError
> {
  if (actor.isCollaborator) {
    return {
      ok: false,
      status: 403,
      code: 'collaborator_forbidden',
      error: 'Accesso ai ticket negato ai collaboratori esterni',
    }
  }

  const cleanId = typeof ticketId === 'string' ? ticketId.trim() : ''
  if (!cleanId) {
    return { ok: false, status: 400, code: 'invalid_ticket_id', error: 'ticket_id mancante' }
  }

  const resolvedStatus = nextStatus === undefined ? 'pending' : nextStatus
  if (resolvedStatus !== 'pending' && resolvedStatus !== 'resolved') {
    return {
      ok: false,
      status: 400,
      code: 'invalid_status',
      error: 'Stato consentito solo pending o resolved',
    }
  }

  const cleanContent = typeof content === 'string' ? content.trim() : ''
  if (!cleanContent || cleanContent.length > 4000) {
    return {
      ok: false,
      status: 400,
      code: 'invalid_content',
      error: 'Il testo della risposta deve avere tra 1 e 4000 caratteri',
    }
  }

  const allTickets = await loadMergedStaffTickets()
  const targetTicket = allTickets.find((t) => t.id === cleanId)
  if (!targetTicket) {
    return { ok: false, status: 404, code: 'ticket_not_found', error: 'Ticket non trovato' }
  }

  const nowIso = new Date().toISOString()
  const messageId = crypto.randomUUID()

  const newMessage: SupportMessageItem = {
    id: messageId,
    ticket_id: cleanId,
    sender_type: 'staff',
    sender_id: actor.id,
    sender_name: actor.full_name,
    content: cleanContent,
    attachments: [],
    created_at: nowIso,
  }

  const updatedTicket: SupportTicketItem = {
    ...targetTicket,
    status: resolvedStatus,
    assigned_to: targetTicket.assigned_to || actor.id,
    assigned_name: targetTicket.assigned_name || actor.full_name,
    last_message_at: nowIso,
    staff_last_read_at: nowIso,
    updated_at: nowIso,
    messages: [...(targetTicket.messages || []), newMessage],
  }

  upsertLocalTicket(updatedTicket)

  try {
    const admin = createAdminClient()
    await (admin.from('support_messages') as any).insert({
      id: messageId,
      ticket_id: cleanId,
      sender_type: 'staff',
      sender_id: actor.id,
      sender_name: actor.full_name,
      content: cleanContent,
      attachments: [],
      created_at: nowIso,
    })

    await (admin.from('support_tickets') as any)
      .update({
        status: resolvedStatus,
        assigned_to: updatedTicket.assigned_to,
        assigned_name: updatedTicket.assigned_name,
        last_message_at: nowIso,
        staff_last_read_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', cleanId)
  } catch {
    // Fallback locale attivo
  }

  // Web Push allo studente
  try {
    const allSubs = await getAllPushSubscriptions()
    const studentTargets = allSubs.filter(
      (s) =>
        s.user_id &&
        (s.user_id === targetTicket.student_id ||
          s.user_id === `student-${targetTicket.student_code}`)
    )

    if (studentTargets.length > 0) {
      await Promise.allSettled(
        studentTargets.map((sub) =>
          sendWebPushNotification(sub, {
            title: `🛟 Risposta Assistenza: ${targetTicket.subject}`,
            body: `${actor.full_name}: ${cleanContent.slice(0, 150)}`,
            url: `/corsi?support=${encodeURIComponent(targetTicket.id)}`,
            tag: `support-reply-${targetTicket.id}`,
          })
        )
      )
    }
  } catch (pushErr) {
    console.warn('[aiubot-bridge] Web Push ticket warning:', pushErr)
  }

  // Email diretta cookie-free allo studente via sendEmailWithFallback
  if (
    targetTicket.requester_email &&
    targetTicket.requester_email.includes('@') &&
    !targetTicket.requester_email.endsWith('.local')
  ) {
    const emailBody = `Ciao ${targetTicket.requester_name},\n\nhai ricevuto una nuova risposta dal team AIutiamoci alla tua richiesta di assistenza:\n\n📌 Oggetto: ${targetTicket.subject}\n👤 Risposta di ${actor.full_name}:\n\n"${cleanContent}"\n\n👉 Accedi alla piattaforma per leggere tutta la conversazione e rispondere:\nhttps://aiutiamoci.cloud/corsi?support=${encodeURIComponent(targetTicket.id)}\n\nA presto,\nTeam AIutiamoci`

    await sendEmailWithFallback({
      from: 'AIutiamoci <info@aiutiamoci.cloud>',
      to: targetTicket.requester_email,
      subject: `🛟 Risposta al tuo ticket: ${targetTicket.subject}`,
      text: emailBody,
    }).catch((e) => console.warn('[aiubot-bridge] Invio email ticket fallito:', e))
  }

  return { ok: true, ticket: updatedTicket, message: newMessage }
}
