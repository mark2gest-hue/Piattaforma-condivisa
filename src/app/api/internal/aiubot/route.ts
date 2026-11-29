import { NextResponse } from 'next/server'
import {
  verifyAiubotBridgeToken,
  resolveActorProfile,
  listChannelsForUser,
  readChannelMessagesForUser,
  replyChannelAsUser,
  listTicketsForStaff,
  readTicketForStaff,
  replyTicketAsStaff,
} from '@/lib/aiubot-bridge-service'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const ACTION_CAPABILITY_MAP: Record<string, { capability: string; scope: string }> = {
  health: { capability: 'platform:chat', scope: 'read' },
  chat_channels: { capability: 'platform:chat', scope: 'read' },
  chat_messages: { capability: 'platform:chat', scope: 'read' },
  chat_reply: { capability: 'platform:chat', scope: 'write' },
  tickets_list: { capability: 'platform:tickets', scope: 'read' },
  ticket_read: { capability: 'platform:tickets', scope: 'read' },
  ticket_reply: { capability: 'platform:tickets', scope: 'write' },
}

function extractBridgeToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization') || ''
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim()
  }
  const altToken =
    request.headers.get('x-yah-bridge-token') ||
    request.headers.get('x-aiubot-token') ||
    request.headers.get('x-bridge-token')
  return altToken ? altToken.trim() : null
}

export async function GET(request: Request) {
  const token = extractBridgeToken(request)
  const auth = verifyAiubotBridgeToken(token, '', 'health', 'platform:chat', 'read')
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, code: auth.code, error: auth.error },
      { status: auth.status }
    )
  }

  return NextResponse.json({ ok: true, service: 'platform-aiubot-bridge' })
}

export async function POST(request: Request) {
  let rawBody = ''
  try {
    rawBody = await request.text()
  } catch {
    return NextResponse.json(
      { ok: false, code: 'invalid_body', error: 'Unable to read request body' },
      { status: 400 }
    )
  }

  let body: Record<string, any>
  try {
    const parsed = JSON.parse(rawBody)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, code: 'invalid_json', error: 'Body must be a JSON object' },
        { status: 400 }
      )
    }
    body = parsed
  } catch {
    return NextResponse.json(
      { ok: false, code: 'invalid_json', error: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const action = typeof body.action === 'string' ? body.action.trim() : ''
  const mapping = ACTION_CAPABILITY_MAP[action]
  if (!mapping) {
    return NextResponse.json(
      { ok: false, code: 'unknown_action', error: 'Unsupported bridge action' },
      { status: 400 }
    )
  }

  const token = extractBridgeToken(request)
  const auth = verifyAiubotBridgeToken(
    token,
    rawBody,
    action,
    mapping.capability,
    mapping.scope
  )
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, code: auth.code, error: auth.error },
      { status: auth.status }
    )
  }

  if (action === 'health') {
    return NextResponse.json({ ok: true, service: 'platform-aiubot-bridge' })
  }

  const actorRes = await resolveActorProfile(auth.payload.user_id)
  if (!actorRes.ok) {
    return NextResponse.json(
      { ok: false, code: actorRes.code, error: actorRes.error },
      { status: actorRes.status }
    )
  }

  const actor = actorRes.actor

  switch (action) {
    case 'chat_channels': {
      const res = await listChannelsForUser(actor)
      return NextResponse.json(res)
    }

    case 'chat_messages': {
      const res = await readChannelMessagesForUser(actor, body.channel, body.limit)
      if (!res.ok) {
        return NextResponse.json(
          { ok: false, code: res.code, error: res.error },
          { status: res.status }
        )
      }
      return NextResponse.json(res)
    }

    case 'chat_reply': {
      const res = await replyChannelAsUser(actor, body.channel, body.content)
      if (!res.ok) {
        return NextResponse.json(
          { ok: false, code: res.code, error: res.error },
          { status: res.status }
        )
      }
      return NextResponse.json(res)
    }

    case 'tickets_list': {
      const res = await listTicketsForStaff(actor, body.limit)
      if (!res.ok) {
        return NextResponse.json(
          { ok: false, code: res.code, error: res.error },
          { status: res.status }
        )
      }
      return NextResponse.json(res)
    }

    case 'ticket_read': {
      const ticketId = body.ticket_id ?? body.ticketId
      const res = await readTicketForStaff(actor, ticketId)
      if (!res.ok) {
        return NextResponse.json(
          { ok: false, code: res.code, error: res.error },
          { status: res.status }
        )
      }
      return NextResponse.json(res)
    }

    case 'ticket_reply': {
      const ticketId = body.ticket_id ?? body.ticketId
      const res = await replyTicketAsStaff(actor, ticketId, body.content, body.status)
      if (!res.ok) {
        return NextResponse.json(
          { ok: false, code: res.code, error: res.error },
          { status: res.status }
        )
      }
      return NextResponse.json(res)
    }

    default:
      return NextResponse.json(
        { ok: false, code: 'unknown_action', error: 'Unsupported bridge action' },
        { status: 400 }
      )
  }
}
