'use server'

import fs from 'fs'
import path from 'path'
import os from 'os'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin, requireInternalMember } from '@/lib/supabase/auth-guards'
import { KnowledgeItem, DEFAULT_KNOWLEDGE_ITEMS } from '@/lib/knowledge-data'

export type { KnowledgeItem }

// 1. Leggi tutti i Knowledge Items
export async function getKnowledgeItemsAction(category?: string, search?: string) {
  try {
    await requireInternalMember()
    if (category === 'system_imap_config') {
      return { success: true, items: [] }
    }

    let items = [...DEFAULT_KNOWLEDGE_ITEMS]

    // Prova a recuperare da Supabase DB se disponibile
    try {
      const supabase = createAdminClient()
      let query = supabase
        .from('knowledge_items')
        .select('*')
        .neq('category', 'system_imap_config')
        .order('created_at', { ascending: false })

      if (category && category !== 'all') {
        query = query.eq('category', category)
      }

      if (search && search.trim()) {
        query = query.ilike('title', `%${search.trim()}%`)
      }

      const { data, error } = await query
      if (!error && data && data.length > 0) {
        return { success: true, items: data }
      }
    } catch {
      // DB in fase di boot/schema, usa il catalogo nativo
    }

    // Filtra sul catalogo nativo
    if (category && category !== 'all') {
      items = items.filter((i) => i.category === category)
    }
    if (search && search.trim()) {
      const s = search.toLowerCase().trim()
      items = items.filter(
        (i) => i.title.toLowerCase().includes(s) || i.content.toLowerCase().includes(s) || i.tags.some((t) => t.toLowerCase().includes(s))
      )
    }

    return { success: true, items }
  } catch {
    return { success: false, items: [] }
  }
}

export async function autoIndexToSecondBrain(payload: {
  title: string
  category?: KnowledgeItem['category'] | string
  content: string
  description?: string
  tags?: string[]
  lesson_id?: number | null
}): Promise<{ success: boolean; item?: any; error?: string }> {
  try {
    const supabase = createAdminClient()
    const { data, error } = await (supabase
      .from('knowledge_items') as any)
      .insert({
        title: payload.title.trim(),
        category: payload.category || 'course_notes',
        content: payload.content.trim(),
        description: payload.description?.trim() || null,
        tags: payload.tags || ['piattaforma', 'auto-indicizzato'],
        lesson_id: payload.lesson_id || null,
        is_featured: false,
      })
      .select('*')
      .single()

    if (error) {
      console.warn('[Second Brain Ingestion Warning]:', error.message)
      return { success: false, error: error.message }
    }
    return { success: true, item: data }
  } catch (err: any) {
    console.warn('[Second Brain Ingestion Error]:', err.message)
    return { success: false, error: err.message }
  }
}

// 2b. Crea un nuovo Prompt / Nota da interfaccia utente
export async function createKnowledgeItemAction(payload: {
  title: string
  category: KnowledgeItem['category']
  content: string
  description?: string
  tags?: string[]
  lesson_id?: number | null
}): Promise<{ success: boolean; item?: any; error?: string }> {
  try {
    await requireInternalMember()
    if ((payload.category as string) === 'system_imap_config') {
      return { success: false, error: 'Categoria riservata non consentita' }
    }
    return await autoIndexToSecondBrain(payload)
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// 3. Elimina un Knowledge Item
export async function deleteKnowledgeItemAction(id: string) {
  try {
    await requireAdmin()
    const supabase = createAdminClient()
    const { error } = await supabase.from('knowledge_items').delete().eq('id', id)
    if (error) return { success: false, error: error.message }
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// 4. Esporta l'intero Vault per Obsidian (Struttura File Markdown Interconnessi)
export async function generateObsidianVaultBundleAction() {
  try {
    await requireInternalMember()
    const itemsRes = await getKnowledgeItemsAction('all')
    const items = itemsRes.items || DEFAULT_KNOWLEDGE_ITEMS

    // File structure ready to be exported / downloaded as zip
    const vaultFiles: Array<{ path: string; content: string }> = []

    // 1. Dashboard Principale Obsidian
    vaultFiles.push({
      path: '00_Dashboard_Cervello.md',
      content: `# 🧠 Secondo Cervello & Knowledge Base — Aiutiamoci Cloud

Benvenuto nel tuo **Vault Obsidian Interconnesso**.
Tutti i file sono in formato Markdown puro con collegamenti bidirezionali (\`[[wikilinks]]\`).

---

## 📚 Cartelle del Vault:
- [[01_Prompt_Library]]: Formule RCCF, Copywriting, Excel e Prompt Visivi.
- [[02_Corsi_AI_Start]]: Tutte le 20 lezioni video con punti chiave ed esercizi.
- [[03_Skills_&_Agenti]]: Template di istruzioni di sistema per bot e automazioni.

---

## 🔗 Mappa dei Corsi:
${Array.from({ length: 20 }, (_, i) => `- [[Lezione_${String(i + 1).padStart(2, '0')}]]`).join('\n')}

---
*Generato automaticamente da [aiutiamoci.cloud](https://aiutiamoci.cloud)*
`,
    })

    // 2. Prompt Library Files
    items.forEach((item: KnowledgeItem) => {
      const sanitizedTitle = item.title.replace(/[^a-zA-Z0-9_\-]/g, '_').replace(/_+/g, '_').slice(0, 50)
      const folderMap: Record<string, string> = {
        prompting: '01_Prompt_Library/Prompting',
        copywriting: '01_Prompt_Library/Copywriting',
        excel_data: '01_Prompt_Library/Excel_e_Dati',
        visual_media: '01_Prompt_Library/Immagini_e_Slide',
        agents_workflows: '03_Skills_&_Agenti',
        course_notes: '02_Corsi_AI_Start',
      }
      const folder = folderMap[item.category] || '01_Prompt_Library'

      vaultFiles.push({
        path: `${folder}/${sanitizedTitle}.md`,
        content: `---
title: "${item.title}"
category: "${item.category}"
tags: [${(item.tags || []).map((t: string) => `"${t}"`).join(', ')}]
${item.lesson_id ? `lesson: [[Lezione_${String(item.lesson_id).padStart(2, '0')}]]` : ''}
created: "${new Date().toISOString()}"
---

# ${item.title}

${item.description ? `> **Descrizione**: ${item.description}\n` : ''}

${item.content}

---
*Torna alla [[00_Dashboard_Cervello]]*
`,
      })
    })

    return { success: true, files: vaultFiles }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}


// 5. Sincronizza direttamente il Vault Locale Obsidian sul filesystem Mac (e iCloud)
export async function syncLocalObsidianVaultAction() {
  try {
    await requireInternalMember()
    if (process.env.NODE_ENV === 'production') {
      return { success: false, error: 'Sync locale Obsidian disponibile solo in ambiente di sviluppo' }
    }
    const bundleRes = await generateObsidianVaultBundleAction()
    if (!bundleRes.success || !bundleRes.files) {
      return { success: false, error: bundleRes.error || "Impossibile generare il bundle del Vault" }
    }

    const primaryDir = "/Users/marco/Sviluppo/KnowledgeBase/07_Secondo_Cervello_Aiutiamoci"
    const fallbackDir = path.join(os.homedir(), "Library/Mobile Documents/iCloud~md~obsidian/Documents/KnowledgeBase/07_Secondo_Cervello_Aiutiamoci")

    let targetDir = primaryDir
    if (!fs.existsSync("/Users/marco/Sviluppo/KnowledgeBase") && fs.existsSync(path.dirname(fallbackDir))) {
      targetDir = fallbackDir
    }

    fs.mkdirSync(targetDir, { recursive: true })

    let count = 0
    for (const file of bundleRes.files) {
      const fullPath = path.join(targetDir, file.path)
      fs.mkdirSync(path.dirname(fullPath), { recursive: true })
      fs.writeFileSync(fullPath, file.content, "utf-8")
      count++
    }

    return { success: true, count, targetDir }
  } catch (error: any) {
    console.error("Errore syncLocalObsidianVaultAction:", error)
    return { success: false, error: error.message }
  }
}
