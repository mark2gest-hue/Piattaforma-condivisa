'use server'

import fs from 'node:fs'
import path from 'node:path'
import { requireInternalMember, isInternalMemberSession } from '@/lib/supabase/auth-guards'
import { resolveStudentIdentityByCode } from '@/lib/student-identity'

export interface MeetRecordingItem {
  id: string
  title: string
  date: string
  videoUrl: string
  description?: string
  order: number
}

interface MeetRecordingsStore {
  items: MeetRecordingItem[]
  deletedIds: string[]
}

const STORE_PATH = path.join(process.cwd(), '.meet-recordings.json')

function readStore(): MeetRecordingsStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { items: [], deletedIds: [] }
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      items: Array.isArray(parsed?.items) ? parsed.items : [],
      deletedIds: Array.isArray(parsed?.deletedIds) ? parsed.deletedIds : [],
    }
  } catch (err) {
    console.warn('[meet-recordings] Errore lettura store:', err)
    return { items: [], deletedIds: [] }
  }
}

function writeStore(store: MeetRecordingsStore): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8')
}

export async function getMeetRecordingsAction(studentCode?: string) {
  try {
    const isStaff = await isInternalMemberSession()
    const studentIdentity = !isStaff && studentCode ? await resolveStudentIdentityByCode(studentCode) : null
    if (!isStaff && !studentIdentity) {
      return {
        success: false,
        error: 'Accesso non autorizzato',
        items: [] as MeetRecordingItem[],
        deletedIds: [] as string[],
      }
    }

    const store = readStore()
    return {
      success: true,
      items: store.items,
      deletedIds: store.deletedIds,
    }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Errore caricamento registrazioni Meet',
      items: [] as MeetRecordingItem[],
      deletedIds: [] as string[],
    }
  }
}

export async function addMeetRecordingAction(input: {
  title: string
  date?: string
  videoUrl: string
  description?: string
}): Promise<
  | { success: true; item: MeetRecordingItem; items: MeetRecordingItem[]; deletedIds: string[] }
  | { success: false; error: string }
> {
  try {
    await requireInternalMember()

    const title = (input.title || '').trim()
    const videoUrl = (input.videoUrl || '').trim()
    const description = (input.description || '').trim()
    const date = (input.date || '').trim() || new Date().toLocaleDateString('it-IT')

    if (!title) {
      return { success: false, error: 'Inserisci un titolo per la registrazione.' }
    }
    if (!/^(\/|https?:\/\/)/i.test(videoUrl)) {
      return { success: false, error: 'URL video non valido (deve iniziare con https://, http:// o /).' }
    }

    const store = readStore()
    const item: MeetRecordingItem = {
      id: `m-${Date.now()}`,
      title,
      date,
      videoUrl,
      description,
      order: store.items.length + 1,
    }

    store.items = [item, ...store.items]
    writeStore(store)

    return {
      success: true,
      item,
      items: store.items,
      deletedIds: store.deletedIds,
    }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Errore salvataggio registrazione Meet',
    }
  }
}

export async function deleteMeetRecordingAction(id: string): Promise<
  | { success: true; items: MeetRecordingItem[]; deletedIds: string[] }
  | { success: false; error: string }
> {
  try {
    await requireInternalMember()

    const cleanId = (id || '').trim()
    if (!cleanId) {
      return { success: false, error: 'ID registrazione mancante.' }
    }

    const store = readStore()
    store.items = store.items.filter((m) => m.id !== cleanId)
    if (!store.deletedIds.includes(cleanId)) {
      store.deletedIds.push(cleanId)
    }
    writeStore(store)

    return {
      success: true,
      items: store.items,
      deletedIds: store.deletedIds,
    }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Errore eliminazione registrazione Meet',
    }
  }
}
