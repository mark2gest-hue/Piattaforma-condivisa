'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  GraduationCap,
  BookOpen,
  Users,
  CheckCircle2,
  PlusCircle,
  Sparkles,
  Download,
  Mail,
  Send,
  Loader2,
  X,
  PlayCircle,
  Bot,
  Key,
  FileText,
  Lock,
  Unlock,
  Edit,
  Trash2,
  VideoIcon,
  ExternalLink,
  Plus,
  Save,
  Gift,
  Award,
  HelpCircle,
  TrendingUp,
  UserCheck,
  FileSpreadsheet,
  Share2,
  Clock,
  ClipboardList,
  RefreshCw,
  Copy,
  Check,
  Search,
  Sun,
  Moon,
  ChevronDown,
  MessageCircle,
  LifeBuoy,
  Bell,
  BellRing,
  Building2,
  Phone,
} from 'lucide-react'
import { useTheme } from '@/components/theme-provider'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import {
  playNotificationSound,
  getWebPushStatus,
  registerWebPushSubscription,
} from '@/lib/notifications'
import {
  getVapidPublicKeyAction,
  saveStudentPushSubscriptionAction,
} from '@/app/actions/notifications'
import { getStudentCommunityChatAction } from '@/app/actions/chat'
import { getStudentSupportTicketsAction } from '@/app/actions/support'
import { StudentCommunityModal } from '@/components/corsi/StudentCommunityModal'
import { StudentSupportModal } from '@/components/corsi/StudentSupportModal'
import { sendSharedEmail } from '../posta/actions'
import { encodeReferralCode } from '@/lib/referral-mask'
import {
  enrollStudentAction,
  bulkEnrollStudentsAction,
  getWaitlistLeadsAction,
  convertWaitlistLeadAction,
  getCourseRegistrationsAction,
  approveCourseRegistrationAction,
  deleteCourseRegistrationAction,
  getStudentCodesAction,
  deleteStudentCodeAction,
  verifyStudentCodeAction,
  validateStudentActiveSessionAction,
  upgradeStudentTierAction,
  toggleStudentExamUnlockAction,
  cleanDuplicateRegistrationsAction,
  syncStudentProgressAction,
  setStudentProgressAdminAction,
} from '@/app/actions/student'
import {
  CorporateCohort,
  CorporateCustomLesson,
  getCorporateCohortsAction,
  createCorporateCohortAction,
  generateCorporateStudentCodesAction,
  saveCorporateCustomLessonAction,
  deleteCorporateCustomLessonAction,
  getCorporateDetailsForStudentAction,
} from '@/app/actions/corporate-cohorts'
import {
  LESSON_SUMMARIES,
  CHECKPOINT_TESTS,
  LESSON_SUMMARIES_PRO,
  CHECKPOINT_TESTS_PRO,
  CheckpointTest,
  PRACTICAL_GUIDES,
  PracticalGuide,
} from '@/lib/course-data'
import { askStudentAiAction, generateLessonQuizAction, QuizQuestion } from '@/app/actions/ai'
import {
  getMeetRecordingsAction,
  addMeetRecordingAction,
  deleteMeetRecordingAction,
} from '@/app/actions/meet-recordings'
import { CourseRegistration } from '@/types/index'
import { StudentTasksZone } from '@/app/workshop-agenti/components/StudentTasksZone'
import versionData from '../../../../version.json'

interface StudentRegistration {
  id: string
  code: string
  studentName: string
  studentEmail: string
  courseTitle: string
  registeredAt: string
  status: 'enrolled' | 'completed' | 'in_progress'
  accessTier?: 'ai-start' | 'ai-pro' | 'both'
  progress?: {
    total_hours: number
    completed_lessons: number[]
    completed_checkpoints?: Record<string, any>
    is_exam_unlocked: boolean
    last_activity_at?: string | null
  }
}

interface WaitlistLead {
  id: string
  email: string
  name?: string
  course_interest: string
  converted_to_student: boolean
  created_at: string
}

interface Lesson {
  id: number
  title: string
  duration: string
  completed: boolean
  videoUrl?: string
  resourcesPdfUrl?: string
}

interface ZoomRecording {
  id: string
  title: string
  date: string
  videoUrl: string
  description?: string
  order: number
}

interface CourseResource {
  id: string
  title: string
  category: string
  description: string
  fileUrl: string
  fileSize?: string
  createdAt: string
}

export interface WeeklyPrompt {
  title: string
  prompt: string
  text?: string
  goal?: string
  expectedResult?: string
  explanation?: string
  notes?: string
}

export interface WeeklyUpdateItem {
  id: string
  title: string
  category: 'prompt_tutorial' | 'news' | 'agent_preview' | 'video' | 'News' | 'Tutorial' | 'Approfondimento' | 'Tool AI'
  type?: 'prompt_tutorial' | 'news' | 'agent_preview' | 'video'
  badge?: string
  badge_label?: string
  duration: string
  date: string
  summary?: string
  description?: string
  full_content?: string
  contentMarkdown?: string
  prompts?: WeeklyPrompt[]
  videoUrl?: string
  resourcesUrl?: string
  actionLabel?: string
  actionUrl?: string
}

export type BonusVideoItem = WeeklyUpdateItem

// Lista iniziale verificata per News generali, Tutorial Pratici con Prompt e Anteprime Agenti
const INITIAL_BONUS_VIDEOS: WeeklyUpdateItem[] = [
  {
    id: 'upd-1',
    title: 'Come Ottenere Risposte Perfette al Primo Tentativo: Il Framework RCCF',
    category: 'prompt_tutorial',
    badge_label: 'TUTORIAL PROMPT',
    duration: '5 min lettura',
    date: '05/10/2026',
    summary: 'La differenza tra un prompt generico che produce allucinazioni e un prompt professionale che genera un risultato impeccabile al primo colpo.',
    full_content: `Nel Corso Base abbiamo visto che i modelli IA danno il meglio solo quando ricevono un contesto chiaro e vincoli rigidi.

Il metodo più veloce per non sprecare tempo in correzioni è usare sempre i 4 pilastri del Framework RCCF:
1. **Ruolo (Role)**: Dichiara chi è l'IA (es. Direttore Commerciale B2B, Copywriter, Analista Dati).
2. **Contesto (Context)**: In che situazione aziendale ci troviamo? Chi è il destinatario?
3. **Compito (Constraint / Task)**: Cosa deve fare esattamente passo dopo passo?
4. **Formato (Format)**: Come deve restituire il risultato? (es. Tabella a 3 colonne, elenco puntato senza preamboli, massimo 120 parole).

Qui sotto trovi il prompt universale pronto da copiare e adattare alle tue esigenze quotidiane.`,
    prompts: [
      {
        title: 'Prompt Universale RCCF per Revisione Documenti & Email',
        prompt: `Agisci come un Direttore Commerciale B2B esperto in PMI italiane.

Ho preparato questa bozza di risposta per un cliente che richiede chiarimenti sui nostri tempi di consegna:
"""
[INCOLLA QUI IL TUO TESTO]
"""

Il tuo compito è revisionare il testo seguendo questi vincoli rigidi:
1. Tono professionale, empatico ma autorevole.
2. Riduci la lunghezza eliminando parole inutili e giri di parole.
3. Evidenzia la soluzione proposta nei primi due paragrafi.
4. Formato di output: restituisci prima la versione migliorata pronta all'invio, e sotto in 3 punti secchi le motivazioni dei cambiamenti apportati.`,
        notes: 'Incolla la bozza di testo al posto di [INCOLLA QUI IL TUO TESTO].',
      },
    ],
  },
  {
    id: 'upd-2',
    title: 'Ragionamento Ibrido e Contesti Estesi: Quando Conviene Attivare il Thinking',
    category: 'news',
    badge_label: 'NEWS AI',
    duration: '4 min lettura',
    date: '02/10/2026',
    summary: 'Analisi pratica sull\'uso delle catene di pensiero profondo (Extended Thinking) vs risposte standard a latenza zero per il lavoro aziendale.',
    full_content: `Le recenti evoluzioni dei modelli di punta hanno introdotto la possibilità di scegliere tra risposta immediata e ragionamento profondo (Reasoning / Extended Thinking).

### Quando conviene attivare il Thinking:
- **Analisi di Contratti o Normative**: Quando l'IA deve verificare clausole incrociate e non può permettersi sviste.
- **Formule e Fogli di Calcolo Complessi**: Quando deve combinare più condizioni logiche prima di scrivere la formula.
- **Piani Strategici Multi-Step**: Quando il task richiede di pianificare 5-10 azioni sequenziali.

### Quando NON serve (e fa perdere solo tempo):
- Scrittura di email brevi e messaggi operativi quotidiani.
- Riassunti di testi semplici e traduzioni standard.
- Brainstorming di titoli o bozze veloci.`,
  },
  {
    id: 'upd-3',
    title: 'Prompting per Fogli di Calcolo: Pulire e Formattare Dati CSV in 30 Secondi',
    category: 'prompt_tutorial',
    badge_label: 'TUTORIAL PROMPT',
    duration: '6 min lettura',
    date: '28/09/2026',
    summary: 'Come dare in pasto all\'IA elenchi caotici o estratti gestionali per ottenere tabelle pulite pronte da incollare in Excel.',
    full_content: `Uno dei compiti più noiosi in azienda è ripulire elenchi disordinati di contatti, indirizzi o codici articolo esportati dal gestionale.

Invece di perdere ore a sistemare celle a mano, possiamo chiedere al modello di normalizzare i dati con un vincolo di output Markdown o CSV pronto da copiare.`,
    prompts: [
      {
        title: 'Prompt per Normalizzazione Elenchi & Tabelle',
        prompt: `Agisci come Data Cleansing Specialist.

Ecco un elenco grezzo di contatti con dati disordinati:
"""
[INCOLLA QUI I TUOI DATI SPORCHI]
"""

Compito:
1. Separa i dati in 4 colonne: Nome e Cognome, Azienda, Email, Città/Provincia.
2. Correggi le maiuscole/minuscole nei nomi e normalizza i suffissi societari (es. Srl, SpA).
3. Se un campo manca, inserisci "N/D".
4. Restituisci il risultato ESCLUSIVAMENTE come tabella Markdown pronta da copiare e incollare direttamente in Excel/Fogli Google.`,
        notes: 'Incolla la tabella generata direttamente in Excel o Fogli Google con Ctrl+V / Cmd+V.',
      },
    ],
  },
  {
    id: 'upd-4',
    title: 'Dalla Singola Chat agli Agenti Autonomi: Come Funziona una Squadra AI',
    category: 'agent_preview',
    badge_label: 'ANTEPRIMA AGENTI',
    duration: '5 min lettura',
    date: '21/09/2026',
    summary: 'Cosa succede quando un modello smette di essere una chat passiva e comincia a coordinare ricerche, bozze e approvazioni in autonomia.',
    full_content: `Nel Corso Base impariamo a dialogare con l'IA "uno a uno": tu fai una domanda, l'IA risponde.

Nel **Corso Avanzato sugli Agenti AI**, il paradigma cambia radicalmente:
Non sei più tu a dover fare ogni singolo passaggio. Creiamo una **Squadra di Agenti Specializzati** che collaborano tra loro:

1. **Marco (Director)**: Riceve il tuo obiettivo (es. "Trova 5 hotel a Rimini per offerta software"), pianifica la strategia e assegna i compiti.
2. **Stefano (Scout)**: Naviga il web in autonomia, estrae i dati reali e verifica le email aziendali.
3. **Chiara (Copywriter)**: Scrive le bozze commerciali iper-personalizzate per ciascun contatto usando il framework RCCF.
4. **Lorenzo (Closer & Dispatch)**: Prepara l'invio e chiede la tua autorizzazione prima di registrare tutto sul CRM.

Questo è il futuro dell'automazione aziendale: **l'imprenditore guida e valida, la squadra esegue.**`,
  },
  {
    id: 'upd-5',
    title: 'Gestire Reclami e Richieste Difficili: Il Prompt "Cuscino & Soluzione"',
    category: 'prompt_tutorial',
    badge_label: 'TUTORIAL PROMPT',
    duration: '4 min lettura',
    date: '14/09/2026',
    summary: 'Tecnica di prompting per trasformare una situazione di tensione commerciale in un\'opportunità di fidelizzazione.',
    full_content: `Quando un cliente è scontento per un ritardo o un errore, la risposta d'impulso rischia di peggiorare le cose.

La tecnica del "Cuscino & Soluzione" consiste nel far riconoscere all'IA la frustrazione del cliente (il cuscino) per poi passare immediatamente a una proposta concreta e misurabile (la soluzione), senza scuse difensive.`,
    prompts: [
      {
        title: 'Prompt per Risposta a Reclamo Complesso',
        prompt: `Agisci come Responsabile Customer Success & Relazioni Clienti Senior.

Ho ricevuto questo reclamo da un cliente importante:
"""
[INCOLLA QUI IL RECLAMO DEL CLIENTE]
"""

La nostra posizione reale:
- Causa del problema: [es. ritardo fornitore esterno]
- Soluzione che possiamo offrire subito: [es. consegna parziale domani + sconto 10% sul prossimo ordine]

Scrivi una risposta email che:
1. Ringrazi il cliente per la segnalazione e riconosca il disagio senza usare toni burocratici o difensivi.
2. Presenti la soluzione con date e azioni certe.
3. Chiuda con un invito cordiale a una breve telefonata di allineamento.`,
        notes: 'Ottimo per disinnescare tensioni con clienti storici o ordini urgenti.',
      },
    ],
  },
]


// Elenco Completo Reale delle Registrazioni Zoom di Malaradio.com (Zoom 1 - 10 + Bonus 1 & 2)
const REAL_ZOOM_RECORDINGS: ZoomRecording[] = [
  {
    id: 'z-1',
    title: 'Lezione 1 e 2',
    date: '05/05/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom1/GMT20260505-182955_Recording_2560x1440.mp4',
    description: 'Introduzione ai concetti chiave ed impostazione dei primi prompt professionali.',
    order: 1,
  },
  {
    id: 'z-2',
    title: 'Lezione 3 e 4',
    date: '07/05/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom2/GMT20260507-182806_Recording_gallery_2560x1440.mp4',
    description: 'Gestione e risposte automatiche email commerciali e delegare le task noiose.',
    order: 2,
  },
  {
    id: 'z-3',
    title: 'Lezione 5 e 6',
    date: '19/05/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom4/GMT20260519-183538_Recording_gallery_1976x1112.mp4',
    description: 'Creazione contenuti, sintesi PDF lunghi ed analisi dati.',
    order: 3,
  },
  {
    id: 'z-4',
    title: 'Lezione 7 e 8',
    date: '12/05/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom3/GMT20260512-182902_Recording_gallery_1992x1120.mp4',
    description: 'Organizzazione del tempo e fogli di calcolo intelligenti.',
    order: 4,
  },
  {
    id: 'z-5',
    title: 'Lezione 9 e 10',
    date: '26/05/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom5/GMT20260526-183343_Recording_gallery_1920x1080.mp4',
    description: 'Chat continua con assistente @AI ed Agenti personalizzati.',
    order: 5,
  },
  {
    id: 'z-6',
    title: 'Lezione 11 e 12',
    date: '04/06/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom6/GMT20260604-183228_Recording_gallery_1976x1112.mp4',
    description: 'Automazioni senza codice, trascrizione vocali e verbali.',
    order: 6,
  },
  {
    id: 'z-7',
    title: 'Lezioni 13 e 14',
    date: '09/06/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom7/GMT20260609-182902_Recording_gallery_1920x1080.mp4',
    description: 'Generazione immagini, grafica e preventivi B2B in tempo reale.',
    order: 7,
  },
  {
    id: 'z-8',
    title: 'Lezione 15 e 16',
    date: '16/06/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom8/GMT20260616-182736_Recording_gallery_1920x1112.mp4',
    description: 'Cybersecurity, privacy dati aziendali ed integrazione workflow team.',
    order: 8,
  },
  {
    id: 'z-9',
    title: 'Lezioni 17 e 18',
    date: '23/06/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom9/GMT20260623-183430_Recording_gallery_1920x1080.mp4',
    description: 'Analisi dei clienti, sentiment analysis ed automazione offerte.',
    order: 9,
  },
  {
    id: 'z-10',
    title: 'Lezione 19 e 20',
    date: '02/07/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom10/GMT20260702-180514_Recording_gallery_1992x1120.mp4',
    description: 'Workflow avanzati e preparazione esame finale.',
    order: 10,
  },
  {
    id: 'z-11',
    title: 'Bonus',
    date: '07/07/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/ZoomFinale/GMT20260707-183529_Recording_1920x1120.mp4',
    description: 'Sessione finale Q&A e strategie pratiche sul campo.',
    order: 11,
  },
  {
    id: 'z-12',
    title: 'Bonus 2',
    date: '16/07/2026',
    videoUrl: 'https://www.malaradio.com/CorsoAI/RegistrazioniZoom/GMT20260716-172248_Recording_gallery_1920x1120.mp4',
    description: 'Approfondimento agenti avanzati e risorse extra.',
    order: 12,
  },
]

function getGoogleDriveEmbedUrl(url: string): string | null {
  const clean = (url || '').trim()
  const match =
    clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i) ||
    clean.match(/drive\.google\.com\/(?:open|uc)\?[^#]*\bid=([a-zA-Z0-9_-]+)/i)
  if (!match?.[1]) return null
  return `https://drive.google.com/file/d/${match[1]}/preview`
}

const INITIAL_MEET_RECORDINGS: ZoomRecording[] = [
  {
    id: 'm-1',
    title: 'Lezione 1 Live — Percorso Certificazione',
    date: '06/11/2026',
    videoUrl: 'https://aiutiamoci.cloud/videos/meet_live_01_certificazione.mp4?v=20261106',
    description: 'Prima sessione live Google Meet valida per il percorso di certificazione.',
    order: 1,
  },
  {
    id: 'm-2',
    title: 'Lezione 2 Live — Percorso Certificazione',
    date: '06/11/2026',
    videoUrl: 'https://aiutiamoci.cloud/videos/meet_live_02_certificazione.mp4?v=20261106',
    description: 'Seconda sessione live Google Meet valida per il percorso di certificazione.',
    order: 2,
  },
]

// Mappatura precisa dei 20 Moduli Video del Corso AI Start con gli URL MP4 Full HD 60fps serviti da VPS e dispense PDF locali ufficiali
const AI_START_LESSONS: Lesson[] = [
  { id: 1, title: '1 Benvenuti nel Futuro', duration: '14:53', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_01_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_01.pdf?v=20261115_base_v1' },
  { id: 2, title: '2 Breve Storia dell\'Evoluzione', duration: '11:56', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_02_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_02.pdf?v=20261115_base_v1' },
  { id: 3, title: '3 Sconfiggere il Foglio Bianco', duration: '14:37', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_03_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_03.pdf?v=20261115_base_v1' },
  { id: 4, title: '4 Il Linguaggio della Chiarezza', duration: '15:22', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_04_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_04.pdf?v=20261115_base_v1' },
  { id: 5, title: '5 La Formula Segreta RCCF', duration: '11:00', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_05_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_05.pdf?v=20261115_base_v1' },
  { id: 6, title: '6 Iterazione', duration: '14:40', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_06_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_06.pdf?v=20261115_base_v1' },
  { id: 7, title: '7 ChatGPT, Claude, Gemini, Perplexity', duration: '11:36', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_07_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_07.pdf?v=20261115_base_v1' },
  { id: 8, title: '8 Scrivere senza Sforzo', duration: '10:01', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_08_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_08.pdf?v=20261115_base_v1' },
  { id: 9, title: '9 Dipingere con le Parole', duration: '16:29', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_09_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_09.pdf?v=20261115_base_v1' },
  { id: 10, title: '10 Anatomia di un Prompt Visivo', duration: '13:05', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_10_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_10.pdf?v=20261115_base_v1' },
  { id: 11, title: '11 Presentazioni in 5 Minuti', duration: '09:23', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_11_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_11.pdf?v=20261115_base_v1' },
  { id: 12, title: '12 Analisi Dati per Excel', duration: '09:54', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_12_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_12.pdf?v=20261115_base_v1' },
  { id: 13, title: '13 L\'Agenda Intelligente', duration: '08:42', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_13_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_13.pdf?v=20261115_base_v1' },
  { id: 14, title: '14 Studiare e Imparare ELI5', duration: '13:41', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_14_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_14.pdf?v=20261115_base_v1' },
  { id: 15, title: '15 Allucinazioni: Quando l\'IA mente', duration: '12:33', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_15_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_15.pdf?v=20261115_base_v1' },
  { id: 16, title: '16 Privacy e Sicurezza', duration: '12:39', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_16_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_16.pdf?v=20261115_base_v1' },
  { id: 17, title: '17 Il Lavoro che Cambia', duration: '11:21', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_17_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_17.pdf?v=20261115_base_v1' },
  { id: 18, title: '18 Creare il proprio Workflow', duration: '14:20', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_18_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_18.pdf?v=20261115_base_v1' },
  { id: 19, title: '19 La Tua Nuova Superpotenza', duration: '14:21', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_19_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_19.pdf?v=20261115_base_v1' },
  { id: 20, title: '20 Riepilogo Corso AI', duration: '12:56', completed: false, videoUrl: 'https://aiutiamoci.cloud/videos/lesson_20_full_production.mp4?v=20261102_hq_v6', resourcesPdfUrl: '/dispense/DISPENSA_STUDENTE_MODULO_20.pdf?v=20261115_base_v1' },
]


// 20 Moduli Completi del Secondo Corso: AI Pro (Automazioni & Agenti Autonomi)
const AI_PRO_LESSONS: Lesson[] = [
  { id: 1, title: '1. Da Cartella Vuota al Primo Agente (Google Antigravity)', duration: '15:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_01.pdf?v=20261115_pro_v1' },
  { id: 2, title: '2. La Costituzione dell\'Agente: Regole, Memoria e AGENTS.md', duration: '14:30', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_02.pdf?v=20261115_pro_v1' },
  { id: 3, title: '3. Come Pensa un Agente: Thinking, File ed Error-Correction', duration: '16:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_03.pdf?v=20261115_pro_v1' },
  { id: 4, title: '4. Compiti Autonomi & Tool Isolati: Esecuzione Sicura', duration: '12:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_04.pdf?v=20261115_pro_v1' },
  { id: 101, title: '4A. Skills & Automazioni Ripetibili in Antigravity (SKILL.md)', duration: '18:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_4A.pdf?v=20261126_pro_v1' },
  { id: 102, title: '4B. Subagenti, Lavoro Parallelo & MCP Server nell\'IDE', duration: '20:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_4B.pdf?v=20261126_pro_v1' },
  { id: 103, title: '4C. Da Antigravity a n8n: Creare Agenti, Mini-App & Workflow JSON', duration: '19:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_4C.pdf?v=20261126_pro_v1' },
  { id: 5, title: '5. Cosa sono le API: Il Cameriere Digitale & Chat vs Backend', duration: '15:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_05.pdf?v=20261115_pro_v1' },
  { id: 6, title: '6. Google AI Studio: Generare la Prima Chiave Gratuita (Gemini 2.5 Flash)', duration: '18:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_06.pdf?v=20261115_pro_v1' },
  { id: 7, title: '7. OpenAI Platform: Limiti di Spesa (5€ Cap), Modelli & Playground', duration: '17:30', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_07.pdf?v=20261115_pro_v1' },
  { id: 8, title: '8. JSON & Risposte Strutturate: Costringere l\'AI a non Divagare', duration: '16:15', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_08.pdf?v=20261115_pro_v1' },
  { id: 104, title: '8A. Langflow Desktop: Scaricare, Chiave Unica & Primo Flusso Visuale', duration: '18:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_8A.pdf?v=20261126_pro_v1' },
  { id: 105, title: '8B. Langflow Desktop: Agente su PDF & Tool (Ponte verso n8n)', duration: '18:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_8B.pdf?v=20261126_pro_v1' },
  { id: 9, title: '9. Benvenuti in n8n: L\'Interfaccia Visuale, Trigger & Nodi', duration: '20:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_09.pdf?v=20261115_pro_v1' },
  { id: 10, title: '10. Il Primo Webhook: Ricevere Dati in Tempo Reale', duration: '15:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_10.pdf?v=20261115_pro_v1' },
  { id: 11, title: '11. Collegare l\'AI al Webhook: Elaborazione Dati Automatica', duration: '22:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_11.pdf?v=20261115_pro_v1' },
  { id: 12, title: '12. Fogli di Calcolo Automatici: Google Sheets & Excel senza Codice', duration: '19:30', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_12.pdf?v=20261115_pro_v1' },
  { id: 13, title: '13. Smistatore Email Intelligente: Triage della Posta & Filtro Lead', duration: '24:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_13.pdf?v=20261115_pro_v1' },
  { id: 14, title: '14. L\'Assistente Preventivi: Dal Listino Prezzi alla Proposta PDF', duration: '26:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_14.pdf?v=20261115_pro_v1' },
  { id: 15, title: '15. RAG Aziendale (Parte 1): Caricare Cataloghi, Manuali e Procedure', duration: '21:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_15.pdf?v=20261115_pro_v1' },
  { id: 16, title: '16. RAG Aziendale (Parte 2): Interrogazione PDF con Fonti e Citazioni', duration: '23:30', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_16.pdf?v=20261115_pro_v1' },
  { id: 17, title: '17. Human-in-the-Loop su Telegram: Approvazione Preventivi con Tasti OK/NO', duration: '25:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_17.pdf?v=20261115_pro_v1' },
  { id: 18, title: '18. Trascrizione Audio & Verbali di Riunione da Vocali WhatsApp', duration: '18:45', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_18.pdf?v=20261115_pro_v1' },
  { id: 19, title: '19. Sicurezza, Privacy Dati Aziendali & Gestione Errori (Fallback)', duration: '17:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_19.pdf?v=20261115_pro_v1' },
  { id: 20, title: '20. Deploy h24, Manutenzione Workflow & Certificazione AI Pro', duration: '30:00', completed: false, videoUrl: '', resourcesPdfUrl: '/dispense/DISPENSA_PRO_MODULO_20.pdf?v=20261115_pro_v1' },
]

function generateCertificateDataUrl(studentName: string, dateStr: string, certCode: string, courseTitleStr?: string): string {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = 1920
  canvas.height = 1080
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const isPro = certCode.includes('PRO') || (courseTitleStr && courseTitleStr.includes('Pro'))

  // Background - Dark luxury slate navy gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 1920, 1080)
  bgGrad.addColorStop(0, '#090d16')
  bgGrad.addColorStop(0.5, isPro ? '#1e1035' : '#0f172a')
  bgGrad.addColorStop(1, isPro ? '#3b0764' : '#1e1b4b')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 1920, 1080)

  // Outer Gold Border
  ctx.strokeStyle = '#eab308'
  ctx.lineWidth = 14
  ctx.strokeRect(40, 40, 1840, 1000)

  // Inner Subtle Gold Border
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.4)'
  ctx.lineWidth = 4
  ctx.strokeRect(60, 60, 1800, 960)

  // Header Institution
  ctx.fillStyle = '#94a3b8'
  ctx.font = 'bold 24px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('AIUTIAMOCI • PIATTAFORMA DI FORMAZIONE DIGITALE (AIUTIAMOCI.CLOUD)', 960, 140)

  // Certificate Title
  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 50px serif'
  ctx.fillText('ATTESTATO DI ECCELLENZA E COMPLETAMENTO', 960, 240)

  // Subtitle
  ctx.fillStyle = '#ca8a04'
  ctx.font = 'italic 26px serif'
  ctx.fillText('Si certifica con onore che il corsista', 960, 320)

  // Student Name
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 60px sans-serif'
  ctx.fillText(studentName.toUpperCase(), 960, 420)

  // Underline for name
  const nameWidth = ctx.measureText(studentName.toUpperCase()).width
  ctx.strokeStyle = '#eab308'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(960 - Math.max(300, nameWidth / 2 + 40), 450)
  ctx.lineTo(960 + Math.max(300, nameWidth / 2 + 40), 450)
  ctx.stroke()

  // Achievement Description
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '24px sans-serif'
  ctx.fillText(isPro ? 'ha completato con successo l’intero percorso avanzato di 20 Ore Certificate:' : 'ha completato con successo l’intero percorso formativo di 16 Ore Certificate (20 Moduli + Live):', 960, 530)

  // Course Name
  ctx.fillStyle = isPro ? '#c084fc' : '#60a5fa'
  ctx.font = 'bold 36px sans-serif'
  ctx.fillText(isPro ? 'AI PRO — AUTOMAZIONI AVANZATE & AGENTI INTELLIGENTI' : 'AI START — DOMINA L’INTELLIGENZA ARTIFICIALE DA ZERO', 960, 600)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '20px sans-serif'
  ctx.fillText(isPro ? 'Integrazione API • Agenti Autonomi • Automazione Processi Aziendali' : 'Prompt Engineering Avanzato • Flussi Operativi • Automazioni & Sicurezza Dati', 960, 650)

  // Seal / Badge
  ctx.fillStyle = 'rgba(234, 179, 8, 0.15)'
  ctx.beginPath()
  ctx.arc(960, 790, 70, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#eab308'
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.fillStyle = '#eab308'
  ctx.font = 'bold 18px sans-serif'
  ctx.fillText('VERIFIED', 960, 785)
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText('AIUTIAMOCI OFFICIAL', 960, 808)

  // Left Footer: Date
  ctx.textAlign = 'left'
  ctx.fillStyle = '#94a3b8'
  ctx.font = '18px sans-serif'
  ctx.fillText(`Data di Rilascio: ${dateStr}`, 140, 940)
  ctx.fillText(`Piattaforma: aiutiamoci.cloud`, 140, 970)

  // Right Footer: Certificate ID & Signature
  ctx.textAlign = 'right'
  ctx.fillStyle = '#94a3b8'
  ctx.font = '18px sans-serif'
  ctx.fillText(`Certificato ID: ${certCode}`, 1780, 940)
  ctx.fillStyle = '#eab308'
  ctx.font = 'bold 18px serif'
  ctx.fillText('Direzione Didattica & Formazione AI', 1780, 970)

  return canvas.toDataURL('image/png')
}


function CorsiInnerContent() {
  const searchParams = useSearchParams()
  const supabase = createClient()

  // Selettore Corso Attivo (AI Start vs AI Pro)
  const [selectedCourseId, setSelectedCourseId] = useState<'ai-start' | 'ai-pro'>('ai-start')

  // Lezioni attive AI Start (Corso Base)
  const [lessons, setLessons] = useState<Lesson[]>(AI_START_LESSONS)
  const [activeLesson, setActiveLesson] = useState<Lesson>(lessons[0])

  // Lezioni attive AI Pro (Corso Avanzato)
  const [lessonsPro, setLessonsPro] = useState<Lesson[]>(AI_PRO_LESSONS)
  const [activeLessonPro, setActiveLessonPro] = useState<Lesson>(lessonsPro[0])


  // Registrazioni Zoom Live
  const [zoomRecordings, setZoomRecordings] = useState<ZoomRecording[]>(REAL_ZOOM_RECORDINGS)
  const [activeZoomVideo, setActiveZoomVideo] = useState<ZoomRecording | null>(null)
  const [isAddZoomModalOpen, setIsAddZoomModalOpen] = useState(false)

  // Registrazioni Meet Live (Certificazione)
  const [meetRecordings, setMeetRecordings] = useState<ZoomRecording[]>(INITIAL_MEET_RECORDINGS)
  const [activeMeetVideo, setActiveMeetVideo] = useState<ZoomRecording | null>(null)
  const [isAddMeetModalOpen, setIsAddMeetModalOpen] = useState(false)
  const [meetTitleInput, setMeetTitleInput] = useState('')
  const [meetDateInput, setMeetDateInput] = useState('')
  const [meetUrlInput, setMeetUrlInput] = useState('')
  const [meetDescInput, setMeetDescInput] = useState('')

  // Video Bonus, News, Tutorial & Prompt Settimanali
  const [bonusVideos, setBonusVideos] = useState<BonusVideoItem[]>(INITIAL_BONUS_VIDEOS)
  const [activeBonusVideo, setActiveBonusVideo] = useState<BonusVideoItem | null>(null)
  const [copiedPromptKey, setCopiedPromptKey] = useState<string | null>(null)
  const [newsCategoryFilter, setNewsCategoryFilter] = useState<'all' | 'Tutorial' | 'News' | 'Approfondimento' | 'Tool AI'>('all')
  const [isGeneratingWeekly, setIsGeneratingWeekly] = useState(false)
  const [isAddBonusVideoModalOpen, setIsAddBonusVideoModalOpen] = useState(false)
  const [bonusTitleInput, setBonusTitleInput] = useState('')
  const [bonusCategoryInput, setBonusCategoryInput] = useState<'News' | 'Tutorial' | 'Approfondimento' | 'Tool AI'>('News')
  const [bonusUrlInput, setBonusUrlInput] = useState('')
  const [bonusDurationInput, setBonusDurationInput] = useState('15:00')
  const [bonusDescInput, setBonusDescInput] = useState('')
  const [bonusDateInput, setBonusDateInput] = useState('')
  const [bonusResUrlInput, setBonusResUrlInput] = useState('')

  // Risorse Bonus, PDF & Manuali Caricati
  const [resources, setResources] = useState<CourseResource[]>([])
  const [selectedGuide, setSelectedGuide] = useState<PracticalGuide | null>(null)
  const [isAddResourceModalOpen, setIsAddResourceModalOpen] = useState(false)
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null)
  const [resTitleInput, setResTitleInput] = useState('')
  const [resCategoryInput, setResCategoryInput] = useState('Manuali')
  const [resDescInput, setResDescInput] = useState('')
  const [resUrlInput, setResUrlInput] = useState('')
  const [resSizeInput, setResSizeInput] = useState('1.5 MB')

  // Form Aggiungi Registrazione Zoom
  const [zoomTitleInput, setZoomTitleInput] = useState('')
  const [zoomDateInput, setZoomDateInput] = useState('')
  const [zoomUrlInput, setZoomUrlInput] = useState('')
  const [zoomDescInput, setZoomDescInput] = useState('')
  const [zoomOrderInput, setZoomOrderInput] = useState<number>(zoomRecordings.length + 1)

  // Modal per inserire/modificare URL video custom della lezione
  const [isEditVideoModalOpen, setIsEditVideoModalOpen] = useState(false)
  const [customVideoUrlInput, setCustomVideoUrlInput] = useState('')

  // Stato Studente Loggato tramite Codice
  const { theme, setTheme } = useTheme()
  const [studentCodeInput, setStudentCodeInput] = useState('')
  const [activeStudent, setActiveStudent] = useState<{
    name: string
    code: string
    accessTier?: 'ai-start' | 'ai-pro' | 'both'
    sessionToken?: string
    cohortId?: string | null
  } | null>(null)
  const [isStudentExamUnlocked, setIsStudentExamUnlocked] = useState<boolean>(false)
  const [activeCorporateCohort, setActiveCorporateCohort] = useState<CorporateCohort | null>(null)
  const [corporateCustomLessons, setCorporateCustomLessons] = useState<CorporateCustomLesson[]>([])

  // Stato Admin B2B Cohorts
  const [corporateCohorts, setCorporateCohorts] = useState<CorporateCohort[]>([])
  const [loadingCohorts, setLoadingCohorts] = useState<boolean>(false)
  const [selectedCohortForManage, setSelectedCohortForManage] = useState<CorporateCohort | null>(null)
  const [isCreateCohortModalOpen, setIsCreateCohortModalOpen] = useState(false)
  const [isGenerateCodesModalOpen, setIsGenerateCodesModalOpen] = useState(false)
  const [isAddCustomLessonModalOpen, setIsAddCustomLessonModalOpen] = useState(false)
  const [cohortNameInput, setCohortNameInput] = useState('')
  const [cohortPrefixInput, setCohortPrefixInput] = useState('')
  const [cohortTrackInput, setCohortTrackInput] = useState<'ai-start' | 'ai-pro' | 'both' | 'custom_only'>('ai-start')
  const [cohortWelcomeInput, setCohortWelcomeInput] = useState('')
  const [cohortContactNameInput, setCohortContactNameInput] = useState('')
  const [cohortContactEmailInput, setCohortContactEmailInput] = useState('')
  const [genCodesCohort, setGenCodesCohort] = useState<CorporateCohort | null>(null)
  const [genCodesQtyInput, setGenCodesQtyInput] = useState<number>(10)
  const [genCodesTierInput, setGenCodesTierInput] = useState<'ai-start' | 'ai-pro' | 'both'>('ai-start')
  const [isGeneratingB2bCodes, setIsGeneratingB2bCodes] = useState(false)
  const [customLessonTitleInput, setCustomLessonTitleInput] = useState('')
  const [customLessonInstructorInput, setCustomLessonInstructorInput] = useState('')
  const [customLessonVideoUrlInput, setCustomLessonVideoUrlInput] = useState('')
  const [customLessonDurationInput, setCustomLessonDurationInput] = useState('15:00')
  const [customLessonDescInput, setCustomLessonDescInput] = useState('')
  const [customLessonPdfInput, setCustomLessonPdfInput] = useState('')
  const [isSavingCustomLesson, setIsSavingCustomLesson] = useState(false)
  const [isTeamMember, setIsTeamMember] = useState<boolean>(false)
  const [isHelpModalOpen, setIsHelpModalOpen] = useState<boolean>(false)
  const [authChecked, setAuthChecked] = useState<boolean>(false)

  // Fase 5: Community Studenti (#community-studenti), Assistenza 1-a-1 & Notifiche 3 Livelli
  const [isCommunityModalOpen, setIsCommunityModalOpen] = useState<boolean>(false)
  const [communityInitialView, setCommunityInitialView] = useState<'community' | 'dm'>('community')
  const [communityInitialChannel, setCommunityInitialChannel] = useState<string | null>(null)
  const [isSupportModalOpen, setIsSupportModalOpen] = useState<boolean>(false)
  const [supportInitialTicketId, setSupportInitialTicketId] = useState<string | null>(null)
  const [supportInitialCreateMode, setSupportInitialCreateMode] = useState<boolean>(false)
  const [unreadCommunityCount, setUnreadCommunityCount] = useState<number>(0)
  const [unreadSupportCount, setUnreadSupportCount] = useState<number>(0)
  const [studentPushStatus, setStudentPushStatus] = useState<'loading' | 'unsupported' | 'denied' | 'subscribed' | 'prompt'>('loading')
  const [isEnablingStudentPush, setIsEnablingStudentPush] = useState<boolean>(false)

  // Subtab Registro: 'registrations' | 'active' | 'pro_students' | 'waitlist' | 'b2b_cohorts'
  const [studentSubTab, setStudentSubTab] = useState<'registrations' | 'active' | 'pro_students' | 'waitlist' | 'b2b_cohorts'>('registrations')
  const [courseRegistrations, setCourseRegistrations] = useState<CourseRegistration[]>([])
  const [loadingRegistrations, setLoadingRegistrations] = useState<boolean>(false)
  const [copiedEmailKey, setCopiedEmailKey] = useState<string | null>(null)
  const [isApprovingId, setIsApprovingId] = useState<string | null>(null)
  const [regSearchQuery, setRegSearchQuery] = useState<string>('')
  const [regStatusFilter, setRegStatusFilter] = useState<'all' | 'pending' | 'approved'>('all')
  const [waitlistLeads, setWaitlistLeads] = useState<WaitlistLead[]>([])
  const [isConvertingLeadId, setIsConvertingLeadId] = useState<string | null>(null)


  // Controllo Accessi Granulare
  const hasCourseAccess = (courseId: 'ai-start' | 'ai-pro') => {
    if (isTeamMember) return true // Admin / Team ha sempre accesso
    if (!activeStudent) return false // Studente senza codice non ha accesso
    const tier = activeStudent.accessTier || (activeStudent.code.startsWith('AI-PRO-') ? 'ai-pro' : activeStudent.code.startsWith('AI-ALL-') ? 'both' : 'ai-start')
    if (tier === 'both') return true
    return tier === courseId
  }

  const hasAccessToCurrentCourse = () => hasCourseAccess(selectedCourseId)

  const [codeError, setCodeError] = useState('')
  const [isVerifyingCode, setIsVerifyingCode] = useState(false)

  // Registrazioni Studenti (Codici Attivi nel Database)
  const [registrations, setRegistrations] = useState<StudentRegistration[]>([])
  const [activeTierFilter, setActiveTierFilter] = useState<'all' | 'ai-start' | 'ai-pro' | 'both'>('all')
  const [activeSearchQuery, setActiveSearchQuery] = useState('')


  // Chat Studenti con Assistente @AI
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; sender: string; isAi: boolean; text: string; time: string }>>([
    {
      id: 'welcome-tutor',
      sender: 'Assistente @AI aiutiamoci',
      isAi: true,
      text: 'Ciao! Benvenuto nel percorso formativo. Durante la visione delle lezioni puoi chiedermi chiarimenti sui concetti, consigli sui prompt o spiegazioni pratiche. Come posso aiutarti?',
      time: 'Oggi',
    },
  ])
  const [chatInput, setChatInput] = useState('')
  const [isAiThinking, setIsAiThinking] = useState(false)

  const [activeTab, setActiveTab] = useState<'player' | 'news-tutorial' | 'meet' | 'zoom' | 'bonus' | 'tasks' | 'students' | 'login'>('player')
  const [isTabDropdownOpen, setIsTabDropdownOpen] = useState(false)
  const [isStudentSubTabDropdownOpen, setIsStudentSubTabDropdownOpen] = useState(false)

  // State 3 Test Checkpoint Obbligatori (AI Start) & 4 Test Checkpoint (AI Pro)
  const [activeCheckpointTest, setActiveCheckpointTest] = useState<CheckpointTest | null>(null)
  const [isCheckpointModalOpen, setIsCheckpointModalOpen] = useState(false)
  const [checkpointAnswers, setCheckpointAnswers] = useState<Record<number, number>>({})
  const [checkpointSubmitted, setCheckpointSubmitted] = useState(false)
  const [passedTests, setPassedTests] = useState<Record<'entry' | 'midterm' | 'final', boolean>>({
    entry: false,
    midterm: false,
    final: false,
  })
  const [passedTestsPro, setPassedTestsPro] = useState<Record<'pro_chk1' | 'pro_chk2' | 'pro_chk3' | 'pro_final', boolean>>({
    pro_chk1: false,
    pro_chk2: false,
    pro_chk3: false,
    pro_final: false,
  })

  // Sincronizzazione progressi studente e allineamento bidirezionale Supabase <-> localStorage
  const alignStudentProgress = async (code: string, name?: string) => {
    try {
      let localCompletedLessons: number[] = []
      let localCheckpoints: Record<string, boolean> = {}

      try {
        const savedLessonsRaw = localStorage.getItem('ti_aiuto_lessons_custom')
        if (savedLessonsRaw) {
          const parsed = JSON.parse(savedLessonsRaw)
          if (Array.isArray(parsed)) {
            localCompletedLessons = parsed.filter((l: any) => l.completed).map((l: any) => l.id)
          }
        }
      } catch (e) {}

      try {
        const savedTestsRaw = localStorage.getItem('ti_aiuto_checkpoint_tests')
        if (savedTestsRaw) {
          localCheckpoints = JSON.parse(savedTestsRaw) || {}
        }
      } catch (e) {}

      const res = await syncStudentProgressAction({
        studentCode: code,
        studentName: name,
        localCompletedLessons,
        localCheckpoints,
      })

      if (res.success && res.completedLessons) {
        const examUnlocked = Boolean((res as any).isExamUnlocked)
        setIsStudentExamUnlocked(examUnlocked)
        const completedSet = new Set(res.completedLessons)
        const updated = AI_START_LESSONS.map((official) => ({
          ...official,
          completed: completedSet.has(official.id),
        }))
        setLessons(updated)
        try {
          localStorage.setItem('ti_aiuto_lessons_custom', JSON.stringify(updated))
        } catch (e) {}

        if (res.completedCheckpoints) {
          setPassedTests((prev) => {
            const nextTests = { ...prev, ...res.completedCheckpoints }
            if (!res.completedCheckpoints?.final && !examUnlocked) {
              nextTests.final = false
            }
            try {
              localStorage.setItem('ti_aiuto_checkpoint_tests', JSON.stringify(nextTests))
            } catch (e) {}
            return nextTests
          })
        }

        const nextActive = updated.find((l) => !l.completed) || updated[updated.length - 1]
        if (nextActive) {
          setActiveLesson(nextActive)
        }
      }
    } catch (err) {
      console.warn('Errore alignStudentProgress:', err)
    }
  }

  // Caricamento persistente da localStorage all'avvio
  useEffect(() => {
    try {
      const savedRes = localStorage.getItem('ti_aiuto_course_resources')
      if (savedRes !== null) {
        const parsed = JSON.parse(savedRes)
        if (Array.isArray(parsed)) {
          setResources(parsed)
        }
      }

      const savedZoom = localStorage.getItem('ti_aiuto_zoom_recordings')
      if (savedZoom !== null) {
        const parsed = JSON.parse(savedZoom)
        if (Array.isArray(parsed)) {
          setZoomRecordings(parsed)
        }
      }

      let initialStudentCode: string | undefined
      try {
        const savedStudentRaw = localStorage.getItem('ti_aiuto_active_student')
        if (savedStudentRaw) {
          const parsedSavedStudent = JSON.parse(savedStudentRaw)
          if (parsedSavedStudent?.code) {
            initialStudentCode = parsedSavedStudent.code
          }
        }
      } catch {}

      // Caricamento Registrazioni Meet condivise dal server (con fallback a INITIAL_MEET_RECORDINGS)
      getMeetRecordingsAction(initialStudentCode)
        .then((res) => {
          if (res.success) {
            const deletedSet = new Set(res.deletedIds || [])
            const serverItems = res.items || []
            const existingIds = new Set(serverItems.map((m) => m.id))
            const missingInitial = INITIAL_MEET_RECORDINGS.filter(
              (m) => !deletedSet.has(m.id) && !existingIds.has(m.id)
            )
            setMeetRecordings([...serverItems, ...missingInitial])
          }
        })
        .catch(() => {
          const savedMeet = localStorage.getItem('ti_aiuto_meet_recordings')
          if (savedMeet !== null) {
            try {
              const parsedMeet = JSON.parse(savedMeet)
              if (Array.isArray(parsedMeet)) {
                const existingIds = new Set(parsedMeet.map((m: ZoomRecording) => m.id))
                const missingInitial = INITIAL_MEET_RECORDINGS.filter((m) => !existingIds.has(m.id))
                setMeetRecordings([...parsedMeet, ...missingInitial])
              }
            } catch {}
          }
        })

      // Caricamento news & prompt tutorial da Supabase con fallback a INITIAL_BONUS_VIDEOS
      ;(async () => {
        try {
          const { data, error } = await (supabase as any)
            .from('course_weekly_updates')
            .select('*')
            .order('date', { ascending: false })
          if (data && data.length > 0 && !error) {
            const mapped: BonusVideoItem[] = data.map((row: any) => ({
              id: row.id,
              title: row.title,
              category: row.category,
              type: row.type || 'prompt_tutorial',
              duration: row.duration || '5 min',
              description: row.description || '',
              date: row.date || '',
              videoUrl: row.video_url || undefined,
              resourcesUrl: row.resources_url || undefined,
              badge: row.badge || undefined,
              contentMarkdown: row.content_markdown || undefined,
              prompts: row.prompts || undefined,
              actionLabel: row.action_label || undefined,
              actionUrl: row.action_url || undefined,
            }))
            setBonusVideos(mapped)
            return
          }
        } catch (e) {}

        const savedBonusVideos = localStorage.getItem('ti_aiuto_bonus_videos')
        if (savedBonusVideos !== null) {
          try {
            const parsed = JSON.parse(savedBonusVideos)
            if (Array.isArray(parsed) && parsed.length > 0) {
              const merged = [...INITIAL_BONUS_VIDEOS]
              parsed.forEach((customItem: any) => {
                if (!merged.some((m) => m.id === customItem.id)) {
                  merged.push(customItem)
                }
              })
              setBonusVideos(merged)
              return
            }
          } catch (e) {}
        }
        setBonusVideos(INITIAL_BONUS_VIDEOS)
      })()


      // Lettura preventiva stato test checkpoint salvati
      let isEntryTestPassed = false
      try {
        const savedTestsRaw = localStorage.getItem('ti_aiuto_checkpoint_tests')
        if (savedTestsRaw) {
          const parsedTests = JSON.parse(savedTestsRaw)
          if (parsedTests && parsedTests.entry) isEntryTestPassed = true
        }
      } catch (e) {}

      const savedLessons = localStorage.getItem('ti_aiuto_lessons_custom')
      if (savedLessons !== null) {
        try {
          const parsed = JSON.parse(savedLessons)
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Se nel parsed c'è almeno una lezione con id >= 2 e completed === true, il test d'ingresso è superato
            const hasPostEntryCompleted = parsed.some((s: any) => s.id >= 2 && s.completed)
            if (hasPostEntryCompleted && !isEntryTestPassed) {
              isEntryTestPassed = true
              setPassedTests((prev) => {
                const nextTests = { ...prev, entry: true }
                try {
                  localStorage.setItem('ti_aiuto_checkpoint_tests', JSON.stringify(nextTests))
                } catch (e) {}
                return nextTests
              })
            }

            const updated = AI_START_LESSONS.map((official) => {
              const saved = parsed.find((s: any) => s.id === official.id)
              const isCompleted = saved ? !!saved.completed : official.completed
              return {
                ...official,
                completed: isCompleted
              }
            })
            setLessons(updated)
            setActiveLesson(updated.find((l: any) => !l.completed) || updated[updated.length - 1])
            localStorage.setItem('ti_aiuto_lessons_custom', JSON.stringify(updated))
          } else {
            setLessons(AI_START_LESSONS)
            setActiveLesson(AI_START_LESSONS[0])
          }
        } catch (e) {
          setLessons(AI_START_LESSONS)
          setActiveLesson(AI_START_LESSONS[0])
        }
      } else {
        setLessons(AI_START_LESSONS)
        setActiveLesson(AI_START_LESSONS[0])
      }

      const savedLessonsPro = localStorage.getItem('ti_aiuto_lessons_custom_pro')
      if (savedLessonsPro !== null) {
        try {
          const parsedPro = JSON.parse(savedLessonsPro)
          if (Array.isArray(parsedPro) && parsedPro.length > 0) {
            const updatedPro = AI_PRO_LESSONS.map((official) => {
              const saved = parsedPro.find((s: any) => s.id === official.id)
              return {
                ...official,
                completed: saved ? !!saved.completed : official.completed
              }
            })
            setLessonsPro(updatedPro)
            setActiveLessonPro((prev) => updatedPro.find((l: any) => l.id === prev.id) || updatedPro[0])
          }
        } catch (e) {}
      }

      const savedStudent = localStorage.getItem('ti_aiuto_active_student')
      if (savedStudent) {
        const parsedStudent = JSON.parse(savedStudent)
        if (parsedStudent && parsedStudent.code) {
          setActiveStudent(parsedStudent)
          if (parsedStudent.accessTier === 'ai-pro') {
            setSelectedCourseId('ai-pro')
          }
          if (parsedStudent.cohortId) {
            getCorporateDetailsForStudentAction(parsedStudent.cohortId, parsedStudent.code).then((cRes) => {
              if (cRes.success && cRes.cohort) {
                setActiveCorporateCohort(cRes.cohort)
                setCorporateCustomLessons(cRes.customLessons || [])
              }
            }).catch(() => {})
          }
          // Sincronizza e allinea progressi con Supabase
          alignStudentProgress(parsedStudent.code, parsedStudent.name)
          // Allineamento stato studente all'avvio
          if (parsedStudent.sessionToken) {
            validateStudentActiveSessionAction(parsedStudent.code, parsedStudent.sessionToken).then((check) => {
              if (check && !check.valid && check.reason && check.reason.includes('disattivato')) {
                alert(`⚠️ ${check.reason}`)
                setActiveStudent(null)
                setIsStudentExamUnlocked(false)
                localStorage.removeItem('ti_aiuto_active_student')
              }
            }).catch(() => {})
          }
        }
      }

      // Mostra guida/istruzioni se prima visita dello studente o all'accesso
      const hasSeenHelp = localStorage.getItem('ti_aiuto_has_seen_help_guide_v1')
      if (!hasSeenHelp) {
        setIsHelpModalOpen(true)
      }
    } catch (e) {
      console.error('Errore lettura da localStorage:', e)
      setLessons(AI_START_LESSONS)
      setActiveLesson(AI_START_LESSONS[0])
    }
  }, [])

  // Aggiornamento heartbeat periodico non bloccante per mantenere attiva la presenza
  useEffect(() => {
    if (!activeStudent?.code || !activeStudent?.sessionToken) return

    const interval = setInterval(async () => {
      try {
        const check = await validateStudentActiveSessionAction(activeStudent.code, activeStudent.sessionToken!)
        if (check && !check.valid && check.reason && check.reason.includes('disattivato')) {
          alert(`⚠️ ${check.reason}`)
          setActiveStudent(null)
          setIsStudentExamUnlocked(false)
          localStorage.removeItem('ti_aiuto_active_student')
        }
      } catch (err) {
        // Ignora silenziosamente errori di connessione o cambi rete
      }
    }, 180000) // Heartbeat ogni 3 minuti senza disconnessioni aggressive

    return () => clearInterval(interval)
  }, [activeStudent?.code, activeStudent?.sessionToken])

  // Verifica autenticazione e caricamento dati riservati solo se membro del team (in dev abilitato per preview IDE)
  useEffect(() => {
    const checkTeamAuth = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        const isTeam = !!user || process.env.NODE_ENV !== 'production'
        setIsTeamMember(isTeam)
        setAuthChecked(true)

        if (isTeam) {
          loadCourseRegistrations()
          loadStudentCodes()
          loadWaitlistLeads()
        }
      } catch (err) {
        console.error('Errore verifica autenticazione team:', err)
        setAuthChecked(true)
      }
    }

    checkTeamAuth()
  }, [])

  // Realtime solo per membri del team autenticati
  useEffect(() => {
    if (!isTeamMember) return

    const channel = supabase
      .channel('public:courses_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'course_registrations' }, () => {
        loadCourseRegistrations()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_codes' }, () => {
        loadStudentCodes()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [isTeamMember])

  useEffect(() => {
    if (activeTab === 'students' && isTeamMember) {
      loadCourseRegistrations()
      loadStudentCodes()
      loadWaitlistLeads()
    }
  }, [activeTab, isTeamMember])

  const loadStudentCodes = async () => {
    const res = await getStudentCodesAction()
    if (res.success && res.studentCodes) {
      const formatted: StudentRegistration[] = res.studentCodes.map((sc: any) => ({
        id: sc.id,
        code: sc.code,
        studentName: sc.student_name,
        studentEmail: sc.student_email,
        courseTitle: sc.course_title,
        accessTier: sc.access_tier,
        registeredAt: sc.created_at,
        status: sc.progress?.completed_lessons?.length >= 20 ? 'completed' : ((sc.progress?.total_hours || 0) > 0 ? 'in_progress' : 'enrolled'),
        progress: sc.progress,
      }))
      setRegistrations(formatted)
    }
  }

  const handleToggleExamUnlock = async (studentCode: string, currentStatus: boolean) => {
    const newStatus = !currentStatus
    const res = await toggleStudentExamUnlockAction(studentCode, newStatus)
    if (res.success) {
      setRegistrations((prev) =>
        prev.map((s) => {
          if (s.code === studentCode) {
            return {
              ...s,
              progress: {
                ...(s.progress || { total_hours: 0, completed_lessons: [] }),
                is_exam_unlocked: newStatus,
              },
            }
          }
          return s
        })
      )
    } else {
      alert(`Errore aggiornamento esame: ${res.error}`)
    }
  }

  const handleSetStudentProgress = async (studentCode: string, completedCount: number, studentEmail?: string) => {
    try {
      const res = await setStudentProgressAdminAction(studentCode, completedCount, studentEmail)
      if (res.success && res.completedLessons) {
        const updatedCodes = new Set(res.updatedCodes || [studentCode])
        const cleanEmail = (studentEmail || '').toLowerCase().trim()
        setRegistrations((prev) =>
          prev.map((s) => {
            const matchesCode = updatedCodes.has(s.code) || s.code === studentCode
            const matchesEmail = cleanEmail && s.studentEmail && s.studentEmail.toLowerCase().trim() === cleanEmail
            if (matchesCode || matchesEmail) {
              return {
                ...s,
                status: res.completedLessons!.length >= 20 ? 'completed' : res.completedLessons!.length > 0 ? 'in_progress' : 'enrolled',
                progress: {
                  ...(s.progress || { is_exam_unlocked: false }),
                  completed_lessons: res.completedLessons!,
                  completed_checkpoints: res.completedCheckpoints || {},
                  total_hours: res.totalHours || 0,
                  last_activity_at: new Date().toISOString(),
                },
              }
            }
            return s
          })
        )
      } else {
        alert(`Errore impostazione progresso: ${res.error}`)
      }
    } catch (err: any) {
      console.error('Errore handleSetStudentProgress:', err)
      alert(`Errore: ${err.message}`)
    }
  }

  const loadCourseRegistrations = async () => {
    setLoadingRegistrations(true)
    const res = await getCourseRegistrationsAction()
    if (res.success && res.registrations) {
      setCourseRegistrations(res.registrations)
    }
    setLoadingRegistrations(false)
  }

  const handleApproveRegistration = async (reg: CourseRegistration, targetTier: 'ai-start' | 'ai-pro' | 'both' = 'ai-start') => {
    setIsApprovingId(reg.id)
    const res = await approveCourseRegistrationAction(reg.id, targetTier)
    if (res.success && res.code) {
      playNotificationSound('chat')
      const tierName = targetTier === 'ai-pro' ? 'AI Pro (Corso Avanzato)' : targetTier === 'both' ? 'Bundle Completo (Start + Pro)' : 'AI Start'
      alert(`🎉 Registrazione per ${reg.name} APPROVATA per ${tierName}!\nCodice generato: ${res.code}\nEmail con istruzioni inviata a ${reg.email}.`)
      await loadCourseRegistrations()
      await loadStudentCodes()
    } else {
      alert(`Errore approvazione: ${res.error}`)
    }
    setIsApprovingId(null)
  }

  const handleUpgradeStudent = async (student: StudentRegistration, targetTier: 'ai-pro' | 'both') => {
    const tierName = targetTier === 'both' ? 'Bundle Completo (Start + Pro)' : 'AI Pro (Avanzato)'
    if (!confirm(`Vuoi abilitare ${student.studentName} all'accesso ${tierName}? Verrà inviata una notifica automatica via email.`)) return

    const res = await upgradeStudentTierAction(student.id, targetTier)
    if (res.success) {
      playNotificationSound('chat')
      alert(`🚀 Upgrade completato per ${student.studentName}!\nNuovo livello: ${tierName}.\nEmail di notifica inviata con successo a ${student.studentEmail}.`)
      await loadStudentCodes()
    } else {
      alert(`Errore upgrade: ${res.error}`)
    }
  }

  const handleDeleteRegistration = async (id: string, name: string) => {
    if (!confirm(`Sei sicuro di voler eliminare la richiesta di registrazione per ${name}?`)) return
    const res = await deleteCourseRegistrationAction(id)
    if (res.success) {
      setCourseRegistrations((prev) => prev.filter((r) => r.id !== id))
    } else {
      alert(`Errore eliminazione: ${res.error}`)
    }
  }

  const [isCleaningDuplicates, setIsCleaningDuplicates] = useState(false)
  const handleCleanDuplicates = async () => {
    const confirmMsg =
      "Vuoi procedere alla pulizia automatica dei duplicati?\n\n" +
      "⚠️ REGOLE DI SICUREZZA:\n" +
      "• Verranno eliminate ESCLUSIVAMENTE le registrazioni duplicate NON APPROVATE.\n" +
      "• Chiunque sia già approvato o abbia un codice attivo NON verrà toccato.\n" +
      "• Eventuali clienti duplicati con stessa email verranno consolidati."

    if (!confirm(confirmMsg)) return

    setIsCleaningDuplicates(true)
    const res = await cleanDuplicateRegistrationsAction()
    setIsCleaningDuplicates(false)

    if (res.success) {
      playNotificationSound('chat')
      const totalRemoved = (res.removedRegistrationsCount || 0) + (res.removedClientsCount || 0)
      if (totalRemoved === 0) {
        alert("✨ Nessun duplicato non approvato trovato. Il database è già perfettamente allineato e pulito!")
      } else {
        alert(
          `✅ Pulizia completata con successo!\n\n` +
          `• Richieste duplicate non approvate rimosse: ${res.removedRegistrationsCount || 0}\n` +
          `• Clienti duplicati consolidati: ${res.removedClientsCount || 0}\n\n` +
          `I corsisti approvati sono rimasti intatti al 100%.`
        )
        await loadCourseRegistrations()
        await loadStudentCodes()
      }
    } else {
      alert(`Errore pulizia duplicati: ${res.error}`)
    }
  }

  const copyEmailToClipboard = (email: string, key: string) => {
    navigator.clipboard.writeText(email)
    setCopiedEmailKey(key)
    setTimeout(() => setCopiedEmailKey(null), 2000)
  }

  const loadWaitlistLeads = async () => {
    const res = await getWaitlistLeadsAction()
    if (res.success && res.leads) {
      setWaitlistLeads(
        (res.leads as any[] ?? []).map((l: any) => ({
          id: l.id,
          email: l.email,
          name: l.name ?? undefined,
          course_interest: l.course_interest ?? 'AI Pro',
          converted_to_student: Boolean(l.converted_to_student),
          created_at: l.created_at,
        }))
      )
    }
  }

  const handleConvertLead = async (lead: WaitlistLead) => {
    setIsConvertingLeadId(lead.id)
    const res = await convertWaitlistLeadAction(lead.id, lead.email, lead.name)
    if (res.success && res.code) {
      alert(`Successo! Lead ${lead.email} convertito in studente AI Pro con codice: ${res.code} ed email inviata!`)
      loadWaitlistLeads()
      const newReg: StudentRegistration = {
        id: `reg-lead-${Date.now()}`,
        code: res.code,
        studentName: lead.name || lead.email.split('@')[0],
        studentEmail: lead.email,
        courseTitle: 'AI Pro - Automazioni & Agenti AI',
        accessTier: 'ai-pro',
        registeredAt: new Date().toISOString(),
        status: 'enrolled',
      }
      setRegistrations((prev) => [newReg, ...prev])
    } else {
      alert(`Errore conversione lead: ${res.error}`)
    }
    setIsConvertingLeadId(null)
  }




  // Modal Nuova Iscrizione Studente
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)
  const [enrollAccessTier, setEnrollAccessTier] = useState<'ai-start' | 'ai-pro' | 'both'>('ai-start')
  const [studentName, setStudentName] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)

  // State Attestato di Completamento
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false)
  const [certificateStudentName, setCertificateStudentName] = useState('')
  const [certificateCode, setCertificateCode] = useState('')
  const [certificateDataUrl, setCertificateDataUrl] = useState('')

  const handleOpenCertificate = (name?: string, code?: string) => {
    const student = name || activeStudent?.name || 'Marco (Corsista)'
    const certCode = code || activeStudent?.code || `CERT-${selectedCourseId === 'ai-pro' ? 'PRO' : 'AI'}-${Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase()}`
    const dateStr = new Date().toLocaleDateString('it-IT', { day: '2-digit', month: 'long', year: 'numeric' })

    setCertificateStudentName(student)
    setCertificateCode(certCode)
    const dataUrl = generateCertificateDataUrl(student, dateStr, certCode, selectedCourseId === 'ai-pro' ? 'AI Pro' : 'AI Start')
    setCertificateDataUrl(dataUrl)
    setIsCertificateModalOpen(true)
  }

  const handleDownloadCertificate = () => {
    if (!certificateDataUrl) return
    const a = document.createElement('a')
    a.href = certificateDataUrl
    a.download = `Attestato_${selectedCourseId === 'ai-pro' ? 'AI_Pro' : 'AI_Start'}_${certificateStudentName.replace(/\s+/g, '_')}.png`
    a.click()
  }

  const handleShareLinkedIn = () => {
    const courseName = selectedCourseId === 'ai-pro' ? 'AI Pro: Automazioni Avanzate & Agenti Intelligenti' : 'AI Start: Domina l\'Intelligenza Artificiale da Zero'
    const shareText = encodeURIComponent(`🎉 Ho completato con successo l'intero percorso formativo "${courseName}" su aiutiamoci.cloud! 🚀\n\nAttestato Ufficiale Verificato: ${certificateCode}`)
    const url = encodeURIComponent('https://aiutiamoci.cloud')
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}&summary=${shareText}`, '_blank')
  }

  // State Quiz @AI di Modulo
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false)
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false)
  const [currentQuizQuestions, setCurrentQuizQuestions] = useState<QuizQuestion[]>([])
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizTargetLesson, setQuizTargetLesson] = useState<Lesson>(lessons[0])

  // Tracciamento visione video obbligatoria (Solo studenti)
  const [videoMaxTimeWatched, setVideoMaxTimeWatched] = useState<number>(0)
  const [videoCanComplete, setVideoCanComplete] = useState<boolean>(false)

  // Caricamento test superati da localStorage
  useEffect(() => {
    try {
      const savedTests = localStorage.getItem('ti_aiuto_checkpoint_tests')
      if (savedTests) {
        setPassedTests(JSON.parse(savedTests))
      }
      const savedTestsPro = localStorage.getItem('ti_aiuto_checkpoint_tests_pro')
      if (savedTestsPro) {
        setPassedTestsPro(JSON.parse(savedTestsPro))
      }
    } catch (e) {
      console.error('Errore lettura test checkpoint:', e)
    }
  }, [])

  const handleOpenCheckpointTest = (testId: 'entry' | 'midterm' | 'final' | 'pro_chk1' | 'pro_chk2' | 'pro_chk3' | 'pro_final') => {
    // Blocco Esame Finale su piattaforma Atoma per gli studenti non sbloccati
    if (testId === 'final' && !isStudentExamUnlocked && !isTeamMember) {
      alert(
        "🎓 ESAME FINALE & CERTIFICAZIONE UFFICIALE ATOMA\n\n" +
        "Come da accordi formativi, il test finale di valutazione e rilascio dell'Attestato Ufficiale di Certificazione sarà svolto direttamente sulla piattaforma formativa Atoma.\n\n" +
        "Riceverai il link di accesso diretto e le relative credenziali per sostenere la prova e scaricare il certificato riconosciuto."
      )
      return
    }

    const test = (CHECKPOINT_TESTS as any)[testId] || (CHECKPOINT_TESTS_PRO as any)[testId]
    if (!test) return
    setActiveCheckpointTest(test)
    setCheckpointAnswers({})
    setCheckpointSubmitted(false)
    setIsCheckpointModalOpen(true)
  }

  const handleCompleteCheckpointTest = () => {
    if (!activeCheckpointTest) return
    const total = activeCheckpointTest.questions.length
    let correct = 0
    activeCheckpointTest.questions.forEach((q, idx) => {
      if (checkpointAnswers[idx] === q.correctIndex) correct++
    })
    const scorePct = Math.round((correct / total) * 100)
    const passed = scorePct >= activeCheckpointTest.passThresholdPercent

    if (passed) {
      if (activeCheckpointTest.id.toString().startsWith('pro_')) {
        const updated = { ...passedTestsPro, [activeCheckpointTest.id]: true }
        setPassedTestsPro(updated as any)
        try {
          localStorage.setItem('ti_aiuto_checkpoint_tests_pro', JSON.stringify(updated))
        } catch (e) {
          console.error(e)
        }
      } else {
        const updated = { ...passedTests, [activeCheckpointTest.id]: true }
        setPassedTests(updated as any)
        try {
          localStorage.setItem('ti_aiuto_checkpoint_tests', JSON.stringify(updated))
        } catch (e) {
          console.error(e)
        }
        if (activeCheckpointTest.id === 'entry') {
          // Segna il Modulo 1 come completato ufficialmente
          const updatedLessons = lessons.map((l) => (l.id === 1 ? { ...l, completed: true } : l))
          setLessons(updatedLessons)
          try {
            localStorage.setItem('ti_aiuto_lessons_custom', JSON.stringify(updatedLessons))
          } catch (e) {}

          const mod2 = updatedLessons.find((l) => l.id === 2)
          if (mod2) setActiveLesson(mod2)
        } else if (activeCheckpointTest.id === 'midterm') {
          const updatedLessons = lessons.map((l) => (l.id === 10 ? { ...l, completed: true } : l))
          setLessons(updatedLessons)
          try {
            localStorage.setItem('ti_aiuto_lessons_custom', JSON.stringify(updatedLessons))
          } catch (e) {}

          const mod11 = updatedLessons.find((l) => l.id === 11)
          if (mod11) setActiveLesson(mod11)
        }

        if (activeStudent?.code) {
          const currentLessonsList = activeCheckpointTest.id === 'entry'
            ? lessons.map((l) => (l.id === 1 ? { ...l, completed: true } : l))
            : activeCheckpointTest.id === 'midterm'
              ? lessons.map((l) => (l.id === 10 ? { ...l, completed: true } : l))
              : lessons
          const completedIds = currentLessonsList.filter((l) => l.completed).map((l) => l.id)
          syncStudentProgressAction({
            studentCode: activeStudent.code,
            studentName: activeStudent.name,
            localCompletedLessons: completedIds,
            localCheckpoints: updated,
          }).catch((e) => console.warn('Errore sync checkpoint:', e))
        }
      }
      playNotificationSound('chat')
    }
    setCheckpointSubmitted(true)
  }

  const handleOpenQuizForLesson = async (lesson: Lesson) => {
    setQuizTargetLesson(lesson)
    setIsQuizModalOpen(true)
    setIsGeneratingQuiz(true)
    setQuizSubmitted(false)
    setQuizAnswers({})

    try {
      const res = await generateLessonQuizAction(lesson.id, lesson.title, activeStudent?.code)
      if (res.success && res.quiz && res.quiz.length > 0) {
        setCurrentQuizQuestions(res.quiz)
      } else {
        setCurrentQuizQuestions([
          {
            question: `Qual è il principio chiave affrontato nella ${lesson.title}?`,
            options: [
              'Applicare il metodo e le strategie operative spiegate nel video',
              'Ignorare le istruzioni e procedere senza un metodo strutturato',
              'Evitare di fare pratica e di testare i prompt',
              'Non impostare mai contesti o ruoli specifici',
            ],
            correctIndex: 0,
            explanation: 'La chiarezza, la struttura e la pratica costante sono le fondamenta per padroneggiare l’IA.',
          },
        ])
      }
    } catch (e) {
      console.error('Errore quiz:', e)
      setCurrentQuizQuestions([
        {
          question: `Qual è il principio chiave affrontato nella ${lesson.title}?`,
          options: [
            'Applicare il metodo e le strategie operative spiegate nel video',
            'Ignorare le istruzioni e procedere senza un metodo strutturato',
            'Evitare di fare pratica e di testare i prompt',
            'Non impostare mai contesti o ruoli specifici',
          ],
          correctIndex: 0,
          explanation: 'La chiarezza, la struttura e la pratica costante sono le fondamenta per padroneggiare l’IA.',
        },
      ])
    } finally {
      setIsGeneratingQuiz(false)
    }
  }

  // State Importatore Massivo Studenti
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false)
  const [bulkInputText, setBulkInputText] = useState('')
  const [bulkAccessTier, setBulkAccessTier] = useState<'ai-start' | 'ai-pro' | 'both'>('ai-start')
  const [bulkSendEmail, setBulkSendEmail] = useState(false)
  const [isBulkImporting, setIsBulkImporting] = useState(false)

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!bulkInputText.trim() || isBulkImporting) return

    setIsBulkImporting(true)
    const lines = bulkInputText.split('\n').map((l) => l.trim()).filter(Boolean)
    const parsedStudents: Array<{ name: string; email: string }> = []

    for (const line of lines) {
      const parts = line.split(/[,;\t]/).map((p) => p.trim())
      if (parts.length >= 2) {
        parsedStudents.push({ name: parts[0], email: parts[1] })
      } else if (parts.length === 1 && parts[0].includes('@')) {
        parsedStudents.push({ name: parts[0].split('@')[0], email: parts[0] })
      }
    }

    if (parsedStudents.length === 0) {
      alert('Nessun contatto valido trovato. Inserisci righe nel formato: Nome Cognome, email@dominio.it')
      setIsBulkImporting(false)
      return
    }

    const res = await bulkEnrollStudentsAction(parsedStudents, bulkSendEmail, bulkAccessTier)
    if (res.success && res.students) {
      const defaultCourseTitle = bulkAccessTier === 'ai-pro'
        ? 'AI Pro - Automazioni & Agenti AI'
        : bulkAccessTier === 'both'
          ? 'Bundle Completo: AI Start + AI Pro'
          : 'AI Start - Domina l’Intelligenza Artificiale da Zero'

      const newItems: StudentRegistration[] = res.students.map((s, idx) => ({
        id: `reg-bulk-${Date.now()}-${idx}`,
        code: s.code,
        studentName: s.name,
        studentEmail: s.email,
        courseTitle: defaultCourseTitle,
        accessTier: bulkAccessTier,
        registeredAt: new Date().toISOString(),
        status: 'enrolled',
      }))
      setRegistrations([...newItems, ...registrations])
      setIsBulkModalOpen(false)
      setBulkInputText('')
      alert(`Successo! Importati ${res.count} studenti abilitati per ${bulkAccessTier.toUpperCase()} con codici generati su Supabase!`)
    } else {
      alert(`Errore importazione: ${res.error}`)
    }
    setIsBulkImporting(false)
  }

  // Auto-verifica Codice da URL ?code=AI-START-XXXX e gestione tab=login / deep link Fase 5
  useEffect(() => {
    const tab = searchParams?.get('tab')
    if (tab === 'login') {
      setActiveTab('login')
    }
    const urlCode = searchParams?.get('code')
    if (urlCode) {
      verifyAndSetCode(urlCode)
    }
    const communityParam = searchParams?.get('community')
    const chatParam = searchParams?.get('chat')
    const channelParam = searchParams?.get('channel')
    const supportParam = searchParams?.get('support')

    if (channelParam) {
      setCommunityInitialChannel(channelParam)
      setIsCommunityModalOpen(true)
    } else if (chatParam === 'dm') {
      setCommunityInitialView('dm')
      setIsCommunityModalOpen(true)
    } else if (communityParam === '1') {
      setCommunityInitialView('community')
      setIsCommunityModalOpen(true)
    }

    if (supportParam) {
      setSupportInitialTicketId(supportParam)
      setSupportInitialCreateMode(false)
      setIsSupportModalOpen(true)
    }
  }, [searchParams])

  // Controllo stato Web Push studente e polling badge rossi (Livello 1 & Livello 3)
  useEffect(() => {
    getWebPushStatus()
      .then((status) => setStudentPushStatus(status))
      .catch(() => setStudentPushStatus('unsupported'))
  }, [])

  const effectivePortalStudentCode = activeStudent?.code || (isTeamMember ? 'TEAM-PREVIEW' : '')

  const refreshStudentBadges = async () => {
    if (!effectivePortalStudentCode) return
    try {
      const [commRes, suppRes] = await Promise.allSettled([
        getStudentCommunityChatAction(effectivePortalStudentCode),
        getStudentSupportTicketsAction(effectivePortalStudentCode),
      ])

      if (commRes.status === 'fulfilled' && commRes.value.success) {
        const stId = commRes.value.student?.id || ''
        const key = `aiutiamoci_student_community_last_read_${effectivePortalStudentCode.toUpperCase()}`
        let lastReadTs = 0
        try {
          const saved = localStorage.getItem(key)
          if (saved) lastReadTs = new Date(saved).getTime() || 0
        } catch {}

        const allMsgs = [
          ...(commRes.value.communityMessages || []),
          ...(commRes.value.dmMessages || []),
          ...((commRes.value as any).studentChannelMessages || []),
        ]

        const newCount = allMsgs.filter((m: any) => {
          const att = Array.isArray(m.attachments) ? m.attachments : []
          const meta = att.find((a: any) => a && a.type === '__chat_meta__')
          const isOwn =
            (meta?.sender_student_id && meta.sender_student_id === stId) ||
            (!meta?.sender_student_id && m.sender_id === stId)
          if (isOwn) return false
          if (!lastReadTs) return true
          return new Date(m.created_at).getTime() > lastReadTs
        }).length

        setUnreadCommunityCount(newCount)
      }

      if (suppRes.status === 'fulfilled' && suppRes.value.success) {
        setUnreadSupportCount(suppRes.value.unreadCount || 0)
      }
    } catch {
      // Ignora errori di rete transitori
    }
  }

  useEffect(() => {
    if (!effectivePortalStudentCode) return
    refreshStudentBadges()

    const timer = setInterval(refreshStudentBadges, 30000)
    const ch = supabase
      .channel('public:corsi_student_badges')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        () => refreshStudentBadges()
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'support_messages' },
        () => refreshStudentBadges()
      )
      .subscribe()

    return () => {
      clearInterval(timer)
      supabase.removeChannel(ch)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectivePortalStudentCode])

  const handleEnableStudentPush = async () => {
    if (!activeStudent?.code) return
    try {
      setIsEnablingStudentPush(true)
      const resKey = await getVapidPublicKeyAction()
      if (!resKey.success || !resKey.publicKey) {
        alert('Impossibile recuperare la chiave notifiche push.')
        return
      }
      const sub = await registerWebPushSubscription(resKey.publicKey)
      const saveRes = await saveStudentPushSubscriptionAction({
        studentCode: activeStudent.code,
        sub,
      })
      if (saveRes.success) {
        setStudentPushStatus('subscribed')
        playNotificationSound('chat')
      } else {
        alert(saveRes.error || 'Errore attivazione notifiche push')
      }
    } catch (err: any) {
      const current = await getWebPushStatus()
      setStudentPushStatus(current)
      if (err?.message) {
        alert(err.message)
      }
    } finally {
      setIsEnablingStudentPush(false)
    }
  }

  const verifyAndSetCode = async (codeStr: string) => {
    const cleanCode = codeStr.trim().toUpperCase()
    setStudentCodeInput(cleanCode)
    setCodeError('')

    if (cleanCode.startsWith('REF-')) {
      setCodeError('Questo è un link/token di invito referral, non un codice di accesso valido. Per accedere usa il codice univoco personale ricevuto via email.')
      return
    }

    const res = await verifyStudentCodeAction(cleanCode)

    if (res.success && res.student) {
      const dbStudent = res.student
      const rawTier = dbStudent.access_tier
      const tier: 'ai-start' | 'ai-pro' | 'both' =
        rawTier === 'ai-start' || rawTier === 'ai-pro' || rawTier === 'both'
          ? rawTier
          : dbStudent.code.startsWith('AI-PRO-')
            ? 'ai-pro'
            : dbStudent.code.startsWith('AI-ALL-')
              ? 'both'
              : 'ai-start'
      const studentObj = {
        name: dbStudent.student_name,
        code: dbStudent.code,
        accessTier: tier,
        sessionToken: res.sessionToken,
        cohortId: (dbStudent as any).cohort_id || null,
      }
      setActiveStudent(studentObj)

      // Allinea e sincronizza immediatamente i progressi con Supabase
      await alignStudentProgress(dbStudent.code, dbStudent.student_name)

      getMeetRecordingsAction(dbStudent.code)
        .then((mRes) => {
          if (mRes.success) {
            const deletedSet = new Set(mRes.deletedIds || [])
            const serverItems = mRes.items || []
            const existingIds = new Set(serverItems.map((m) => m.id))
            const missingInitial = INITIAL_MEET_RECORDINGS.filter(
              (m) => !deletedSet.has(m.id) && !existingIds.has(m.id)
            )
            setMeetRecordings([...serverItems, ...missingInitial])
          }
        })
        .catch(() => {})

      // Se lo studente appartiene a una Stanza Aziendale B2B, carichiamo la cohort e i video dedicati
      if ((dbStudent as any).cohort_id) {
        getCorporateDetailsForStudentAction((dbStudent as any).cohort_id, dbStudent.code).then((cRes) => {
          if (cRes.success && cRes.cohort) {
            setActiveCorporateCohort(cRes.cohort)
            setCorporateCustomLessons(cRes.customLessons || [])
            if (cRes.cohort.base_track === 'ai-pro') {
              setSelectedCourseId('ai-pro')
            } else if (cRes.cohort.base_track === 'ai-start') {
              setSelectedCourseId('ai-start')
            }
          }
        }).catch(() => {})
      } else {
        setActiveCorporateCohort(null)
        setCorporateCustomLessons([])
      }

      try {
        localStorage.setItem('ti_aiuto_active_student', JSON.stringify(studentObj))
      } catch (err) {
        console.error('Errore salvataggio sessione studente:', err)
      }
      if (tier === 'ai-pro') {
        setSelectedCourseId('ai-pro')
      } else {
        setSelectedCourseId('ai-start')
      }
      setActiveTab('player')
    } else {
      setCodeError(res.error || 'Codice non valido o non trovato. Controlla il codice ricevuto.')
    }
  }

  const generateUniqueCode = () => {
    const randomHex = Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase()
    return `AI-START-${randomHex}`
  }

  const handleVerifyStudentCode = async (e: React.FormEvent) => {
    e.preventDefault()
    setCodeError('')

    const codeClean = studentCodeInput.trim().toUpperCase()
    if (!codeClean) return

    setIsVerifyingCode(true)
    try {
      await verifyAndSetCode(codeClean)
    } finally {
      setIsVerifyingCode(false)
    }
  }

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!studentName.trim() || !studentEmail.trim()) return

    setIsRegistering(true)

    const defaultTitle = enrollAccessTier === 'ai-pro'
      ? 'AI Pro - Automazioni & Agenti AI'
      : enrollAccessTier === 'both'
        ? 'Bundle Completo: AI Start + AI Pro'
        : 'AI Start - Domina l’Intelligenza Artificiale da Zero'

    // Esegui iscrizione sicura lato server tramite Server Action (supera RLS)
    const result = await enrollStudentAction({
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim(),
      courseTitle: defaultTitle,
      accessTier: enrollAccessTier,
      source: 'dashboard',
    })

    if (!result.success) {
      alert(`Errore durante l'iscrizione: ${result.error}`)
      setIsRegistering(false)
      return
    }

    const generatedCode = result.code || ''

    const newReg: StudentRegistration = {
      id: `reg-${Date.now()}`,
      code: generatedCode,
      studentName: studentName.trim(),
      studentEmail: studentEmail.trim(),
      courseTitle: defaultTitle,
      accessTier: enrollAccessTier,
      registeredAt: new Date().toISOString(),
      status: 'enrolled',
    }

    setRegistrations([newReg, ...registrations])

    playNotificationSound('chat')
    alert(`Studente ${studentName} iscritto con successo!\nAssegnato codice ${generatedCode} (Accesso: ${enrollAccessTier.toUpperCase()}).\nEmail inviata via Resend!`)

    setIsRegistering(false)
    setIsEnrollModalOpen(false)
    setStudentName('')
    setStudentEmail('')
  }

  const handleDeleteStudent = async (studentId: string, name: string, code: string) => {
    if (!confirm(`Sei sicuro di voler eliminare lo studente "${name}" (Codice: ${code}) dal sistema?`)) return

    await deleteStudentCodeAction(studentId)
    setRegistrations(registrations.filter((r) => r.id !== studentId))
  }

  const handleSaveZoomRecording = (e: React.FormEvent) => {
    e.preventDefault()
    if (!zoomTitleInput.trim() || !zoomUrlInput.trim()) return

    const newZoom: ZoomRecording = {
      id: `z-${Date.now()}`,
      title: zoomTitleInput.trim(),
      date: zoomDateInput.trim() || new Date().toLocaleDateString('it-IT'),
      videoUrl: zoomUrlInput.trim(),
      description: zoomDescInput.trim(),
      order: zoomOrderInput || zoomRecordings.length + 1,
    }

    const updatedZoom = [newZoom, ...zoomRecordings]
    setZoomRecordings(updatedZoom)
    try {
      localStorage.setItem('ti_aiuto_zoom_recordings', JSON.stringify(updatedZoom))
    } catch (e) { }

    setIsAddZoomModalOpen(false)
    setZoomTitleInput('')
    setZoomUrlInput('')
    setZoomDescInput('')
    alert(`Registrazione Zoom "${newZoom.title}" aggiunta con successo!`)
  }

  const handleDeleteZoom = (id: string, title: string) => {
    if (!confirm(`Sei sicuro di voler eliminare la registrazione "${title}"?`)) return
    const updatedZoom = zoomRecordings.filter((z) => z.id !== id)
    setZoomRecordings(updatedZoom)
    try {
      localStorage.setItem('ti_aiuto_zoom_recordings', JSON.stringify(updatedZoom))
    } catch (e) { }
  }

  const handleSaveMeetRecording = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!meetTitleInput.trim() || !meetUrlInput.trim()) return

    const res = await addMeetRecordingAction({
      title: meetTitleInput.trim(),
      date: meetDateInput.trim() || undefined,
      videoUrl: meetUrlInput.trim(),
      description: meetDescInput.trim() || undefined,
    })

    if (!res.success) {
      alert(res.error || 'Errore durante il salvataggio della registrazione Meet')
      return
    }

    const deletedSet = new Set(res.deletedIds || [])
    const serverItems = res.items || [res.item]
    const existingIds = new Set(serverItems.map((m) => m.id))
    const missingInitial = INITIAL_MEET_RECORDINGS.filter(
      (m) => !deletedSet.has(m.id) && !existingIds.has(m.id)
    )
    setMeetRecordings([...serverItems, ...missingInitial])

    setIsAddMeetModalOpen(false)
    setMeetTitleInput('')
    setMeetDateInput('')
    setMeetUrlInput('')
    setMeetDescInput('')
    alert(`Registrazione Meet "${res.item.title}" aggiunta e pubblicata per tutti gli studenti!`)
  }

  const handleDeleteMeet = async (id: string, title: string) => {
    if (!confirm(`Sei sicuro di voler eliminare la registrazione Meet "${title}"?`)) return
    const res = await deleteMeetRecordingAction(id)
    if (!res.success) {
      alert(res.error || 'Errore durante l\'eliminazione della registrazione Meet')
      return
    }

    const deletedSet = new Set(res.deletedIds || [id])
    const serverItems = res.items || []
    const existingIds = new Set(serverItems.map((m) => m.id))
    const missingInitial = INITIAL_MEET_RECORDINGS.filter(
      (m) => !deletedSet.has(m.id) && !existingIds.has(m.id)
    )
    setMeetRecordings([...serverItems, ...missingInitial])
    if (activeMeetVideo?.id === id) setActiveMeetVideo(null)
  }

  const handleSaveBonusVideo = (e: React.FormEvent) => {
    e.preventDefault()
    if (!bonusTitleInput.trim() || !bonusUrlInput.trim()) return

    const newVideo: BonusVideoItem = {
      id: `bv-${Date.now()}`,
      title: bonusTitleInput.trim(),
      category: bonusCategoryInput,
      duration: bonusDurationInput.trim() || '10:00',
      date: bonusDateInput.trim() || new Date().toLocaleDateString('it-IT'),
      videoUrl: bonusUrlInput.trim(),
      description: bonusDescInput.trim(),
      resourcesUrl: bonusResUrlInput.trim() || undefined,
    }

    const updatedVideos = [newVideo, ...bonusVideos]
    setBonusVideos(updatedVideos)
    try {
      localStorage.setItem('ti_aiuto_bonus_videos', JSON.stringify(updatedVideos))
    } catch (e) { }

    setIsAddBonusVideoModalOpen(false)
    setBonusTitleInput('')
    setBonusUrlInput('')
    setBonusDescInput('')
    setBonusDateInput('')
    setBonusResUrlInput('')
    alert(`Video "${newVideo.title}" aggiunto con successo alla sezione News & Tutorial!`)
  }

  const handleDeleteBonusVideo = (id: string, title: string) => {
    if (!confirm(`Sei sicuro di voler eliminare il video "${title}"?`)) return
    const updatedVideos = bonusVideos.filter((v) => v.id !== id)
    setBonusVideos(updatedVideos)
    if (activeBonusVideo?.id === id) {
      setActiveBonusVideo(null)
    }
    try {
      localStorage.setItem('ti_aiuto_bonus_videos', JSON.stringify(updatedVideos))
    } catch (e) { }
  }

  const handleTriggerWeeklyCron = async () => {
    try {
      setIsGeneratingWeekly(true)
      const res = await fetch('/api/cron/weekly-course-updates', { method: 'POST' })
      const data = await res.json()
      if (data.success && Array.isArray(data.items)) {
        setBonusVideos((prev) => {
          const fresh = data.items.filter((item: any) => !prev.some((p) => p.id === item.id))
          return [...fresh, ...prev]
        })
        alert(`✅ ${data.message || 'Aggiornamenti settimanali generati con successo!'}`)
      } else {
        alert(data.error || 'Errore durante la generazione automatica')
      }
    } catch (err: any) {
      alert(`Errore di rete: ${err?.message || 'Impossibile completare la richiesta'}`)
    } finally {
      setIsGeneratingWeekly(false)
    }
  }

  const handleSaveResource = (e: React.FormEvent) => {
    e.preventDefault()
    if (!resTitleInput.trim() || !resUrlInput.trim()) return

    let updatedResources: CourseResource[]

    if (editingResourceId) {
      updatedResources = resources.map((r) =>
        r.id === editingResourceId
          ? {
            ...r,
            title: resTitleInput.trim(),
            category: resCategoryInput,
            description: resDescInput.trim(),
            fileUrl: resUrlInput.trim(),
            fileSize: resSizeInput.trim() || r.fileSize || '1.5 MB',
          }
          : r
      )
    } else {
      const newRes: CourseResource = {
        id: `res-${Date.now()}`,
        title: resTitleInput.trim(),
        category: resCategoryInput,
        description: resDescInput.trim(),
        fileUrl: resUrlInput.trim(),
        fileSize: resSizeInput.trim() || '1.5 MB',
        createdAt: new Date().toISOString(),
      }
      updatedResources = [newRes, ...resources]
    }

    setResources(updatedResources)
    try {
      localStorage.setItem('ti_aiuto_course_resources', JSON.stringify(updatedResources))
    } catch (e) { }

    setIsAddResourceModalOpen(false)
    setEditingResourceId(null)
    setResTitleInput('')
    setResUrlInput('')
    setResDescInput('')
    alert(editingResourceId ? 'Risorsa aggiornata con successo!' : `Risorsa/Manuale "${resTitleInput.trim()}" aggiunta con successo!`)
  }

  const handleEditResource = (res: CourseResource) => {
    setEditingResourceId(res.id)
    setResTitleInput(res.title)
    setResCategoryInput(res.category)
    setResDescInput(res.description)
    setResUrlInput(res.fileUrl)
    setResSizeInput(res.fileSize || '1.5 MB')
    setIsAddResourceModalOpen(true)
  }

  const handleDeleteResource = (id: string, title: string) => {
    if (!confirm(`Sei sicuro di voler eliminare la risorsa "${title}"?`)) return
    const updatedResources = resources.filter((r) => r.id !== id)
    setResources(updatedResources)
    try {
      localStorage.setItem('ti_aiuto_course_resources', JSON.stringify(updatedResources))
    } catch (e) { }
  }

  const handleSendStudentChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim() || isAiThinking) return

    const userText = chatInput.trim()
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

    const userMsg = {
      id: `m-${Date.now()}`,
      sender: activeStudent ? `${activeStudent.name} (Studente)` : 'Marco (Studente)',
      isAi: false,
      text: userText,
      time: now,
    }

    const updatedHistory = [...chatMessages, userMsg]
    setChatMessages(updatedHistory)
    setChatInput('')

    setIsAiThinking(true)

    try {
      const res = await askStudentAiAction(updatedHistory, activeLesson.id, activeStudent?.code)
      const aiMsg = {
        id: `m-ai-${Date.now()}`,
        sender: 'Assistente @AI aiutiamoci',
        isAi: true,
        text: res.success && res.text ? res.text : 'Grazie per la domanda! Ho preso nota del tuo quesito sul modulo attivo.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setChatMessages((prev) => [...prev, aiMsg])
      playNotificationSound('chat')
    } catch (err: any) {
      console.error('Errore chat AI:', err)
    } finally {
      setIsAiThinking(false)
    }
  }

  const isLessonUnlocked = (index: number, customList?: Lesson[]) => {
    const list = customList || (selectedCourseId === 'ai-start' ? lessons : lessonsPro)
    if (isTeamMember || list.every((l) => l.completed)) return true
    if (index === 0) return true
    
    // Per AI Start applichiamo i checkpoint obbligatori
    if (selectedCourseId === 'ai-start') {
      // Moduli 2-10 richiedono il superamento del Test d'Ingresso (dopo modulo 1)
      if (index >= 1 && !passedTests.entry) {
        return false
      }
      // Moduli 11-20 richiedono il superamento del Test Intermedio (dopo modulo 10)
      if (index >= 10 && !passedTests.midterm) {
        return false
      }
    }

    // Per AI Pro applichiamo i 4 checkpoint obbligatori (ogni 5 moduli)
    if (selectedCourseId === 'ai-pro') {
      // Moduli 06-10 richiedono Checkpoint 1 (dopo modulo 5)
      if (index >= 5 && !passedTestsPro.pro_chk1) {
        return false
      }
      // Moduli 11-15 richiedono Checkpoint 2 (dopo modulo 10)
      if (index >= 10 && !passedTestsPro.pro_chk2) {
        return false
      }
      // Moduli 16-20 richiedono Checkpoint 3 (dopo modulo 15)
      if (index >= 15 && !passedTestsPro.pro_chk3) {
        return false
      }
    }

    return !!list[index - 1]?.completed
  }

  const toggleLessonCompleted = (lessonId: number) => {
    if (selectedCourseId === 'ai-start') {
      const target = lessons.find((l) => l.id === lessonId)
      const willBeCompleted = target ? !target.completed : true
      const updatedLessons = lessons.map((l) => (l.id === lessonId ? { ...l, completed: willBeCompleted } : l))
      setLessons(updatedLessons)
      try {
        localStorage.setItem('ti_aiuto_lessons_custom', JSON.stringify(updatedLessons))
      } catch (e) {}

      if (activeStudent?.code) {
        const completedIds = updatedLessons.filter((l) => l.completed).map((l) => l.id)
        syncStudentProgressAction({
          studentCode: activeStudent.code,
          studentName: activeStudent.name,
          localCompletedLessons: completedIds,
          localCheckpoints: passedTests,
        }).catch((e) => console.warn('Errore sync progress toggleLessonCompleted:', e))
      }

      // Se ha appena completato il Modulo 1 e NON ha ancora superato il Test d'Ingresso:
      if (lessonId === 1 && willBeCompleted && !passedTests.entry) {
        handleOpenCheckpointTest('entry')
        return
      }

      // Se ha appena completato il Modulo 10 e NON ha ancora superato il Test Intermedio:
      if (lessonId === 10 && willBeCompleted && !passedTests.midterm) {
        handleOpenCheckpointTest('midterm')
        return
      }

      const currentIndex = lessons.findIndex((l) => l.id === lessonId)
      if (currentIndex >= 0 && currentIndex < lessons.length - 1) {
        const nextIndex = currentIndex + 1
        if (isLessonUnlocked(nextIndex, updatedLessons)) {
          setActiveLesson(updatedLessons[nextIndex])
        }
      }
    } else {
      const target = lessonsPro.find((l) => l.id === lessonId)
      const willBeCompleted = target ? !target.completed : true
      const updatedLessonsPro = lessonsPro.map((l) => (l.id === lessonId ? { ...l, completed: willBeCompleted } : l))
      setLessonsPro(updatedLessonsPro)
      try {
        localStorage.setItem('ti_aiuto_lessons_custom_pro', JSON.stringify(updatedLessonsPro))
      } catch (e) {}

      if (activeStudent?.code) {
        const completedIds = updatedLessonsPro.filter((l) => l.completed).map((l) => l.id)
        syncStudentProgressAction({
          studentCode: activeStudent.code,
          studentName: activeStudent.name,
          localCompletedLessons: completedIds,
          localCheckpoints: passedTestsPro as any,
        }).catch((e) => console.warn('Errore sync progress toggleLessonCompleted (pro):', e))
      }

      if (lessonId === 5 && willBeCompleted && !passedTestsPro.pro_chk1) {
        handleOpenCheckpointTest('pro_chk1')
        return
      }
      if (lessonId === 10 && willBeCompleted && !passedTestsPro.pro_chk2) {
        handleOpenCheckpointTest('pro_chk2')
        return
      }
      if (lessonId === 15 && willBeCompleted && !passedTestsPro.pro_chk3) {
        handleOpenCheckpointTest('pro_chk3')
        return
      }

      const currentIndex = lessonsPro.findIndex((l) => l.id === lessonId)
      if (currentIndex >= 0 && currentIndex < lessonsPro.length - 1) {
        const nextIndex = currentIndex + 1
        if (isLessonUnlocked(nextIndex, updatedLessonsPro)) {
          setActiveLessonPro(updatedLessonsPro[nextIndex])
        }
      }
    }
  }

  if (!authChecked) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        <p className="text-xs text-slate-400 font-medium">Verifica autorizzazioni in corso...</p>
      </div>
    )
  }

  // BLOCCO TOTALE ACCESSO: Se l'utente non è autenticato con codice né fa parte del team, mostra SOLO la schermata d'accesso riservata
  if (!activeStudent && !isTeamMember) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl space-y-6 text-center">
          <div className="h-16 w-16 bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mx-auto border border-indigo-200 dark:border-indigo-800/80 shadow-inner">
            <Lock className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              Accesso Riservato Corsisti
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Inserisci il tuo Codice
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              I corsi, le 20 video-lezioni, il tutor @AI e gli attestati sono riservati agli iscritti. Inserisci il tuo Codice Univoco di Accesso per sbloccare la piattaforma.
            </p>
          </div>

          <form onSubmit={handleVerifyStudentCode} className="space-y-4 text-left">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5 text-center">
                Codice Univoco Personale
              </label>
              <Input
                autoFocus
                required
                value={studentCodeInput}
                onChange={(e) => {
                  setStudentCodeInput(e.target.value)
                  if (codeError) setCodeError('')
                }}
                placeholder="Es. AI-START-XXXX"
                className="text-center font-mono uppercase tracking-widest font-bold text-base h-12 dark:bg-slate-800/80 dark:border-slate-700"
              />
            </div>

            {codeError && (
              <p className="text-red-600 dark:text-red-400 text-xs font-semibold text-center bg-red-50 dark:bg-red-950/40 p-2.5 rounded-xl border border-red-200 dark:border-red-900/40">
                {codeError}
              </p>
            )}

            <Button
              type="submit"
              disabled={isVerifyingCode}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-12 rounded-xl shadow-md gap-2 text-sm cursor-pointer"
            >
              {isVerifyingCode ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifica in corso...</span>
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  <span>Verifica e Sblocca Corsi</span>
                </>
              )}
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col items-center gap-2.5">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Non hai ancora acquistato il percorso formativo?
            </p>
            <Link
              href="/academy"
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5"
            >
              <span>Scopri i Corsi e Iscriviti alla Masterclass</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Course Switcher */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e5e3dc] dark:border-white/[0.08] pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111113] dark:text-[#f4f4f5] flex flex-wrap items-center gap-2.5 font-[family-name:var(--font-jakarta)]">
              <GraduationCap className="h-6 w-6 text-[#6366f1]" />
              <span>Accademia & Formazione AI</span>
              <span className="text-[11px] font-[family-name:var(--font-mono)] font-medium py-0.5 px-2.5 rounded border border-[#e5e3dc] dark:border-white/[0.08] bg-[#f7f6f3] dark:bg-[#141417] text-[#6366f1]">
                v{versionData.version} · Build #{versionData.build}
              </span>
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Percorsi formativi guidati: Corso Base AI Start & Corso Avanzato AI Pro (Automazioni & Agenti).
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isTeamMember ? (
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="purple" className="py-1 px-3 flex items-center gap-1.5 text-xs font-medium">
                  <Award className="h-3.5 w-3.5" />
                  <span>Docente / Team</span>
                </Badge>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCommunityInitialView('community')
                    setIsCommunityModalOpen(true)
                  }}
                  className="text-xs h-9 px-3 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04] text-[#111113] dark:text-[#f4f4f5] font-medium cursor-pointer"
                  title="Anteprima Canale Studenti #community-studenti"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#6366f1]" />
                  <span>Canale Studenti</span>
                  {unreadCommunityCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-[family-name:var(--font-mono)] font-semibold leading-tight">
                      {unreadCommunityCount} nuovi
                    </span>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSupportInitialCreateMode(false)
                    setSupportInitialTicketId(null)
                    setIsSupportModalOpen(true)
                  }}
                  className="text-xs h-9 px-3 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04] text-[#111113] dark:text-[#f4f4f5] font-medium cursor-pointer"
                  title="Anteprima Assistenza 1-a-1 (Studenti & B2B)"
                >
                  <LifeBuoy className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Assistenza 1-a-1</span>
                  {unreadSupportCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-[family-name:var(--font-mono)] font-semibold leading-tight">
                      {unreadSupportCount} nuovi
                    </span>
                  )}
                </Button>
                <Button
                  onClick={() => setIsEnrollModalOpen(true)}
                  className="bg-[#111113] hover:bg-[#111113]/90 text-white dark:bg-[#f4f4f5] dark:hover:bg-[#f4f4f5]/90 dark:text-[#0d0d0f] flex items-center gap-2 text-xs font-medium h-9 px-3.5 rounded-md cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Iscrivi Studente</span>
                </Button>
              </div>
            ) : activeStudent ? (
              <div className="flex flex-wrap items-center gap-2">
                {activeCorporateCohort ? (
                  <Badge className="py-1 px-3 flex items-center gap-1.5 text-xs bg-emerald-600 text-white font-medium border-0">
                    <span>Stanza Privata: <strong>{activeCorporateCohort.company_name}</strong></span>
                    <span className="opacity-75 font-[family-name:var(--font-mono)] text-[10px]">({activeStudent.name})</span>
                  </Badge>
                ) : (
                  <Badge variant="success" className="py-1 px-3 flex items-center gap-1 text-xs">
                    <Unlock className="h-3.5 w-3.5" />
                    <span>
                      Studente: <strong>{activeStudent.name}</strong> ({activeStudent.code})
                    </span>
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCommunityInitialView('community')
                    setIsCommunityModalOpen(true)
                  }}
                  className="text-xs h-8 px-3 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04] text-[#111113] dark:text-[#f4f4f5] font-medium cursor-pointer shrink-0"
                  title="Apri #community-studenti e i Messaggi Diretti con i Docenti"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#6366f1]" />
                  <span>Canale Studenti</span>
                  {unreadCommunityCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-[family-name:var(--font-mono)] font-semibold leading-tight">
                      {unreadCommunityCount} nuovi
                    </span>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSupportInitialCreateMode(false)
                    setSupportInitialTicketId(null)
                    setIsSupportModalOpen(true)
                  }}
                  className="text-xs h-8 px-3 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04] text-[#111113] dark:text-[#f4f4f5] font-medium cursor-pointer shrink-0"
                  title="Apri Assistenza 1-a-1 dedicata con il Team AIutiamoci"
                >
                  <LifeBuoy className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Assistenza 1-a-1</span>
                  {unreadSupportCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.2 rounded bg-rose-600 text-white text-[10px] font-[family-name:var(--font-mono)] font-semibold leading-tight">
                      {unreadSupportCount} nuovi
                    </span>
                  )}
                </Button>

                {studentPushStatus === 'subscribed' ? (
                  <Badge
                    variant="success"
                    className="h-8 px-2.5 text-[11px] flex items-center gap-1.5 rounded-md shrink-0"
                    title="Notifiche Web Push attive su questo dispositivo"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    <span>Notifiche Attive</span>
                  </Badge>
                ) : studentPushStatus === 'denied' ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      alert(
                        '🔔 Le notifiche risultano bloccate nel browser.\n\nPer attivarle:\n• Clicca sull’icona del lucchetto/impostazioni accanto all’indirizzo del sito in alto\n• Imposta "Notifiche" su Consenti\n• Ricarica la pagina e premi di nuovo Attiva Notifiche.'
                      )
                    }
                    className="text-xs h-8 px-2.5 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-amber-600 dark:text-amber-400 font-medium cursor-pointer shrink-0"
                    title="Notifiche bloccate dal browser: clicca per sapere come sbloccarle"
                  >
                    <Bell className="h-3.5 w-3.5 text-amber-500" />
                    <span>Sblocca Notifiche</span>
                  </Button>
                ) : studentPushStatus === 'unsupported' ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      alert(
                        '📱 Come attivare le Notifiche Push su questo dispositivo:\n\n• Su iPhone / iPad (Safari): tocca Condividi (quadrato con freccia in su) → "Aggiungi alla schermata Home", poi apri AIutiamoci dall’icona sulla Home e premi Attiva Notifiche.\n• Su Android / PC / Mac: usa Google Chrome, Edge o Safari aggiornato in modalità standard (non in finestra anonima).'
                      )
                    }
                    className="text-xs h-8 px-2.5 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5] font-medium cursor-pointer shrink-0"
                    title="Istruzioni per attivare le notifiche push"
                  >
                    <Bell className="h-3.5 w-3.5 text-[#6366f1]" />
                    <span>Notifiche Push</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isEnablingStudentPush || studentPushStatus === 'loading'}
                    onClick={handleEnableStudentPush}
                    className="text-xs h-8 px-2.5 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5] font-medium cursor-pointer shrink-0"
                    title="Attiva le notifiche push per ricevere risposte e avvisi in tempo reale"
                  >
                    {isEnablingStudentPush ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Bell className="h-3.5 w-3.5 text-[#6366f1]" />
                    )}
                    <span>Attiva Notifiche</span>
                  </Button>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const maskedToken = encodeReferralCode(activeStudent.code)
                    const link = `https://aiutiamoci.cloud/?ref=${encodeURIComponent(maskedToken)}`
                    navigator.clipboard.writeText(link)
                    playNotificationSound('chat')
                    alert(`🔗 Il tuo Link d'Invito personale è stato copiato negli appunti!\n\n${link}\n\nCondividilo con colleghi o amici: quando si candidano, il sistema registrerà in automatico che sono stati presentati da te senza mostrare il tuo codice di accesso!`)
                  }}
                  className="text-xs h-8 gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#6366f1] font-medium"
                  title="Copia il tuo link personale d'invito protetto"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#6366f1]" />
                  <span>Copia Link Referral</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsHelpModalOpen(true)}
                  className="h-8 text-xs font-medium gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5]"
                  title="Apri la Guida Rapida e Istruzioni d'Uso della Piattaforma"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
                  <span>Guida & Istruzioni</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="h-8 w-8 rounded-md border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5]"
                  title={theme === 'dark' ? 'Passa al Tema Chiaro (Light Mode)' : 'Passa al Tema Scuro (Dark Mode)'}
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#6366f1]" />}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setActiveStudent(null)
                    setIsStudentExamUnlocked(false)
                    try {
                      localStorage.removeItem('ti_aiuto_active_student')
                    } catch (e) {}
                  }}
                  className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-[#111113] dark:hover:text-[#f4f4f5] h-8"
                >
                  Esci
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsHelpModalOpen(true)}
                  className="h-9 text-xs font-medium gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5]"
                  title="Apri la Guida Rapida e Istruzioni d'Uso"
                >
                  <HelpCircle className="h-4 w-4 text-amber-500" />
                  <span>Guida & Istruzioni</span>
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="h-9 w-9 rounded-md border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5]"
                  title={theme === 'dark' ? 'Passa al Tema Chiaro (Light Mode)' : 'Passa al Tema Scuro (Dark Mode)'}
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#6366f1]" />}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setActiveTab('login')}
                  className="text-xs font-medium h-9 gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#6366f1]"
                >
                  <Key className="h-4 w-4" />
                  <span>Accedi con Codice Studente</span>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Course Switcher — Swiss Hairline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#e5e3dc] dark:divide-white/[0.08] bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] overflow-hidden">
          <button
            type="button"
            onClick={() => setSelectedCourseId('ai-start')}
            className={`p-4 text-left transition-colors flex items-center justify-between cursor-pointer border-b-2 ${selectedCourseId === 'ai-start'
                ? 'bg-[#6366f1]/[0.05] dark:bg-[#6366f1]/[0.09] text-[#111113] dark:text-[#f4f4f5] border-b-[#6366f1]'
                : 'border-b-transparent text-zinc-500 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.02]'
              }`}
          >
            <div className="flex items-center gap-3">
              <div className={`h-8 w-8 rounded-md flex items-center justify-center font-[family-name:var(--font-mono)] font-semibold text-xs border ${selectedCourseId === 'ai-start' ? 'bg-[#6366f1] border-[#6366f1] text-white' : 'bg-[#f7f6f3] dark:bg-[#141417] border-[#e5e3dc] dark:border-white/[0.08] text-zinc-500'}`}>
                01
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-xs sm:text-sm font-[family-name:var(--font-jakarta)]">
                    AI Start (Masterclass 20 Moduli)
                  </h4>
                  <span className="text-[10px] font-[family-name:var(--font-mono)] px-1.5 py-0.5 rounded bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/25">
                    16h Certificate
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  20 Video Full HD · Checkpoint Test & Attestato Ufficiale
                </p>
              </div>
            </div>
            <Badge variant={selectedCourseId === 'ai-start' ? 'success' : 'outline'} className="text-[9px]">
              {selectedCourseId === 'ai-start' ? 'CORSO ATTIVO' : 'SELEZIONA'}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setSelectedCourseId('ai-pro')}
            className={`p-4 text-left transition-colors flex items-center justify-between cursor-pointer border-b-2 ${selectedCourseId === 'ai-pro'
                ? 'bg-[#6366f1]/[0.05] dark:bg-[#6366f1]/[0.09] text-[#111113] dark:text-[#f4f4f5] border-b-[#6366f1]'
                : 'border-b-transparent text-zinc-500 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.02]'
              }`}
          >
            <div className="flex items-center gap-3">
              <div className={`h-8 w-8 rounded-md flex items-center justify-center font-[family-name:var(--font-mono)] font-semibold text-xs border ${selectedCourseId === 'ai-pro' ? 'bg-[#6366f1] border-[#6366f1] text-white' : 'bg-[#f7f6f3] dark:bg-[#141417] border-[#e5e3dc] dark:border-white/[0.08] text-zinc-500'}`}>
                02
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-xs sm:text-sm font-[family-name:var(--font-jakarta)]">
                    AI Pro (Automazioni & Agenti)
                  </h4>
                  <span className="text-[10px] font-[family-name:var(--font-mono)] px-1.5 py-0.5 rounded bg-[#6366f1]/10 text-[#6366f1] border border-[#6366f1]/25">
                    20h Certificate
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  20 Moduli Pratici · 4 Checkpoint Test & Attestato AI Pro
                </p>
              </div>
            </div>
            <Badge variant={selectedCourseId === 'ai-pro' ? 'purple' : 'outline'} className="text-[9px]">
              {selectedCourseId === 'ai-pro' ? 'CORSO ATTIVO' : 'SELEZIONA'}
            </Badge>
          </button>
        </div>
      </div>

      {/* Banner Video di Benvenuto Studente */}
      <div className="bg-[#ffffff] dark:bg-[#111114] border border-[#e5e3dc] dark:border-white/[0.08] rounded-lg p-5 flex flex-col md:flex-row items-center gap-5">
        <div className="w-full md:w-72 aspect-video rounded-md overflow-hidden bg-black border border-[#e5e3dc] dark:border-white/[0.08] shrink-0">
          <video
            controls
            playsInline
            preload="metadata"
            src="/video_benvenuto_studente.mp4"
            className="w-full h-full object-cover"
          >
            Il tuo browser non supporta il video.
          </video>
        </div>
        <div className="space-y-2 flex-1 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-2 flex-wrap">
            <Badge variant="purple" className="text-[10px] uppercase font-medium px-2 py-0.5">
              Prima di Iniziare
            </Badge>
            <span className="text-xs text-[#6366f1] font-medium font-[family-name:var(--font-mono)]">
              Video Introduttivo di Benvenuto
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-semibold text-[#111113] dark:text-[#f4f4f5] font-[family-name:var(--font-jakarta)]">
            Benvenuto nella Masterclass AIutiamoci!
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
            Guarda questo breve video di benvenuto per scoprire come sfruttare al massimo le 20 lezioni, interagire con il Tutor AI <strong className="text-[#111113] dark:text-[#f4f4f5]">@AI</strong> e completare i compiti pratici.
          </p>
        </div>
      </div>

      {/* Selector Tabs - Menu a Discesa Compatto & Riga Singola */}
      <div className="border-b border-[#e5e3dc] dark:border-white/[0.08] pb-3 flex items-center justify-between gap-4 relative">
        {/* Dropdown Menu Compatto */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsTabDropdownOpen(prev => !prev)}
            className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#111113] text-white hover:bg-[#111113]/90 dark:bg-[#f4f4f5] dark:text-[#0d0d0f] dark:hover:bg-[#f4f4f5]/90 transition-colors cursor-pointer"
          >
            {activeTab === 'player' && <PlayCircle className="h-4 w-4" />}
            {activeTab === 'news-tutorial' && <Sparkles className="h-4 w-4 text-[#6366f1]" />}
            {activeTab === 'meet' && <VideoIcon className="h-4 w-4 text-emerald-500" />}
            {activeTab === 'zoom' && <VideoIcon className="h-4 w-4" />}
            {activeTab === 'bonus' && <Gift className="h-4 w-4" />}
            {activeTab === 'tasks' && <GraduationCap className="h-4 w-4 text-[#6366f1]" />}
            {activeTab === 'students' && <Users className="h-4 w-4" />}
            {activeTab === 'login' && <Key className="h-4 w-4" />}

            <span>
              {activeTab === 'player' && `Player ${selectedCourseId === 'ai-pro' ? 'AI Pro (25 Moduli)' : 'AI Start (20 Lezioni)'}`}
              {activeTab === 'news-tutorial' && `News & Tutorial (${bonusVideos.length})`}
              {activeTab === 'meet' && `Registrazioni Meet (${meetRecordings.length})`}
              {activeTab === 'zoom' && `Registrazioni Zoom (${zoomRecordings.length})`}
              {activeTab === 'bonus' && `Risorse & Manuali (${resources.length})`}
              {activeTab === 'tasks' && 'I Miei Compiti & Attestato'}
              {activeTab === 'students' && `Registro Studenti (${courseRegistrations.length || registrations.length})`}
              {activeTab === 'login' && 'Accedi come Studente'}
            </span>

            <ChevronDown className={`h-4 w-4 ml-1 transition-transform ${isTabDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Tendina Aperta */}
          {isTabDropdownOpen && (
            <div
              className="absolute left-0 top-full mt-2 w-72 bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] p-1.5 z-50 space-y-0.5"
            >
              {[
                { id: 'player', label: `Player ${selectedCourseId === 'ai-pro' ? 'AI Pro' : 'AI Start'}`, icon: PlayCircle, badge: 'Video' },
                { id: 'news-tutorial', label: `News & Tutorial (${bonusVideos.length})`, icon: Sparkles, badge: 'Bonus' },
                { id: 'meet', label: `Registrazioni Meet (${meetRecordings.length})`, icon: VideoIcon, badge: 'Cert' },
                ...(isTeamMember ? [{ id: 'zoom', label: `Registrazioni Zoom (${zoomRecordings.length})`, icon: VideoIcon, badge: 'Admin' }] : []),
                { id: 'bonus', label: `Risorse & Manuali (${resources.length})`, icon: Gift, badge: 'PDF' },
                { id: 'tasks', label: 'I Miei Compiti & Attestato', icon: GraduationCap, badge: 'Quiz' },
                ...(isTeamMember ? [{ id: 'students', label: `Registro Studenti (${courseRegistrations.length || registrations.length})`, icon: Users, badge: 'Team' }] : []),
              ].map(item => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id as any);
                      setIsTabDropdownOpen(false);
                      if (item.id === 'students') {
                        loadCourseRegistrations();
                        loadStudentCodes();
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#6366f1]/10 text-[#6366f1]'
                        : 'text-[#111113] dark:text-zinc-300 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className={`h-4 w-4 ${isSelected ? 'text-[#6366f1]' : 'text-zinc-400'}`} />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[9px] font-[family-name:var(--font-mono)] px-1.5 py-0.5 rounded uppercase tracking-wide bg-[#f7f6f3] dark:bg-[#141417] border border-[#e5e3dc] dark:border-white/[0.08] text-zinc-500 dark:text-zinc-400">
                      {item.badge}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Link Servizi AI a Destra */}
        <Link
          href="/servizi-ai"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md text-[#6366f1] bg-[#ffffff] dark:bg-[#141417] hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04] border border-[#e5e3dc] dark:border-white/[0.08] transition-colors"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Servizi AI</span>
          <ExternalLink className="h-3 w-3 opacity-60" />
        </Link>
      </div>

      {/* TAB: LOGIN CON CODICE STUDENTE */}
      {activeTab === 'login' && (
        <div className="max-w-md mx-auto bg-[#ffffff] dark:bg-[#111114] p-8 rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] space-y-6 text-center">
          <div className="h-14 w-14 bg-[#6366f1]/10 text-[#6366f1] rounded-lg flex items-center justify-center mx-auto border border-[#6366f1]/25">
            <Key className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-[#111113] dark:text-[#f4f4f5] font-[family-name:var(--font-jakarta)]">
              Accedi come Studente
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Inserisci il tuo Codice Accesso Univoco per sbloccare le 20 lezioni video ed il supporto @AI.
            </p>
          </div>

          <form onSubmit={handleVerifyStudentCode} className="space-y-4">
            <Input
              autoFocus
              required
              value={studentCodeInput}
              onChange={(e) => setStudentCodeInput(e.target.value)}
              placeholder="Es. AI-START-8F92"
              className="text-center font-[family-name:var(--font-mono)] uppercase tracking-widest font-semibold text-sm h-10 bg-[#f7f6f3] dark:bg-[#141417] border-[#e5e3dc] dark:border-white/[0.08]"
            />

            {codeError && (
              <p className="text-red-600 dark:text-red-400 text-xs font-medium text-center">
                {codeError}
              </p>
            )}

            <Button type="submit" className="w-full bg-[#111113] hover:bg-[#111113]/90 text-white dark:bg-[#f4f4f5] dark:hover:bg-[#f4f4f5]/90 dark:text-[#0d0d0f] font-medium h-10 gap-2 cursor-pointer">
              <Unlock className="h-4 w-4" />
              Sblocca Corso & 20 Video
            </Button>
          </form>
        </div>
      )}

      {/* TAB 1: PLAYER VIDEO LEZIONI (AI START & AI PRO) & CHAT @AI */}
      {activeTab === 'player' && (
        !hasAccessToCurrentCourse() ? (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 max-w-2xl mx-auto my-8">
            <div className="h-16 w-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
              <Lock className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <Badge variant="purple" className="text-xs uppercase font-mono px-2.5 py-0.5">
                {selectedCourseId === 'ai-pro' ? 'Percorso Avanzato AI Pro' : 'Percorso Base AI Start'}
              </Badge>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {activeStudent ? `Accesso Riservato al Corso ${selectedCourseId === 'ai-pro' ? 'AI Pro' : 'AI Start'}` : 'Accesso Riservato agli Studenti'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                {activeStudent ? (
                  <>
                    Il tuo codice attuale (<code>{activeStudent?.code}</code>) è abilitato per {activeStudent?.accessTier === 'ai-start' ? 'AI Start (Corso Base)' : 'AI Pro'}.
                    Per sbloccare anche questo percorso, richiedi il codice di upgrade al team.
                  </>
                ) : (
                  'Per visualizzare le lezioni video, completare i compiti pratici e interagire con il Tutor @AI, accedi con il tuo Codice Studente personale.'
                )}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              {activeStudent ? (
                <>
                  <Button
                    onClick={() => setSelectedCourseId(selectedCourseId === 'ai-pro' ? 'ai-start' : 'ai-pro')}
                    variant="outline"
                    className="text-xs"
                  >
                    Vai al corso abilitato ({selectedCourseId === 'ai-pro' ? 'AI Start' : 'AI Pro'})
                  </Button>
                  <Button
                    onClick={() => {
                      window.open('mailto:info@aiutiamoci.cloud?subject=Richiesta Upgrade Corso AI Pro&body=Gentile Team, richiedo l\'upgrade del mio codice per il secondo corso.', '_blank')
                    }}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Richiedi Upgrade Accesso
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={() => setActiveTab('login')}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-2 px-6 h-10 rounded-xl shadow-md cursor-pointer"
                  >
                    <Key className="h-4 w-4" />
                    Inserisci il tuo Codice Studente
                  </Button>
                  <Link href="/academy">
                    <Button variant="outline" className="text-xs h-10 rounded-xl cursor-pointer">
                      Scopri i Corsi Academy
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Banner Stanza Aziendale Riservata B2B */}
            {activeCorporateCohort && (
              <div className="bg-gradient-to-r from-emerald-950/80 via-slate-900 to-teal-950/80 border border-emerald-500/40 rounded-2xl p-5 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase tracking-wider">
                      Stanza Aziendale Riservata
                    </span>
                    <span className="text-xs font-mono text-emerald-400 font-bold">• {activeCorporateCohort.company_name}</span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    {activeCorporateCohort.custom_welcome_message || `Benvenuto nel Percorso Formativo AI per ${activeCorporateCohort.company_name}`}
                  </h3>
                  <p className="text-xs text-slate-300">
                    Ambiente di apprendimento riservato ai dipendenti e collaboratori di {activeCorporateCohort.company_name}.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {corporateCustomLessons.length > 0 && (
                    <Badge className="bg-emerald-600 text-white font-bold text-xs px-3 py-1 gap-1 shrink-0">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{corporateCustomLessons.length} Video/Moduli Personalizzati</span>
                    </Badge>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setSupportInitialTicketId(null)
                      setSupportInitialCreateMode(true)
                      setIsSupportModalOpen(true)
                    }}
                    className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-1.5 shadow-sm cursor-pointer"
                  >
                    <LifeBuoy className="h-3.5 w-3.5" />
                    <span>Chiedi Assistenza B2B</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Sezione Video & Lezioni Personalizzate Aziendali */}
            {corporateCustomLessons.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                      ⭐
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                        Masterclass & Video Esclusivi per {activeCorporateCohort?.company_name || 'la Tua Azienda'}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Contenuti ad-hoc, lezioni di docenti esterni o registrazioni dedicate al vostro team.
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-emerald-600 border-emerald-500/40 text-[10px] font-mono">
                    ESCLUSIVO B2B
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {corporateCustomLessons.map((cLesson, cIdx) => (
                    <div
                      key={cLesson.id}
                      className="p-3.5 rounded-xl border border-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/20 hover:border-emerald-500/40 transition-all flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            {cLesson.instructor_name}
                          </span>
                          <span className="font-mono text-slate-400">{cLesson.duration}</span>
                        </div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white leading-snug">
                          {cLesson.title}
                        </h5>
                        {cLesson.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {cLesson.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-1 border-t border-emerald-500/10">
                        <Button
                          size="sm"
                          onClick={() => {
                            if (selectedCourseId === 'ai-start') {
                              setActiveLesson({
                                id: 990 + cIdx,
                                title: cLesson.title,
                                duration: cLesson.duration,
                                completed: false,
                                videoUrl: cLesson.video_url,
                                resourcesPdfUrl: cLesson.resources_pdf_url || undefined,
                              })
                            } else {
                              setActiveLessonPro({
                                id: 990 + cIdx,
                                title: cLesson.title,
                                duration: cLesson.duration,
                                completed: false,
                                videoUrl: cLesson.video_url,
                                resourcesPdfUrl: cLesson.resources_pdf_url || undefined,
                              })
                            }
                            window.scrollTo({ top: 380, behavior: 'smooth' })
                          }}
                          className="w-full h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1 rounded-lg"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          <span>Guarda Video Esclusivo</span>
                        </Button>
                        {cLesson.resources_pdf_url && (
                          <a
                            href={cLesson.resources_pdf_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                            title="Scarica Dispensa o Materiale"
                          >
                            <FileText className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left / Center: Video Player & Lezione Attiva */}
            {(() => {
              const activeList = selectedCourseId === 'ai-start' ? lessons : lessonsPro
              const currentActive = selectedCourseId === 'ai-start' ? activeLesson : activeLessonPro
              const activeIndex = activeList.findIndex((l) => l.id === currentActive.id)
              const isCurrentUnlocked = isLessonUnlocked(activeIndex >= 0 ? activeIndex : 0)

              return (
                <div className="lg:col-span-8 space-y-4">
                  <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-xl overflow-hidden relative aspect-video flex items-center justify-center group">
                    {!isCurrentUnlocked ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950/95 text-white space-y-4">
                        <div className="h-14 w-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                          <Lock className="h-7 w-7" />
                        </div>
                        <div className="space-y-1.5 max-w-md">
                          <h4 className="font-bold text-base text-white">
                            Modulo {currentActive.id} Bloccato
                          </h4>
                          <p className="text-xs text-slate-400 leading-relaxed">
                            {selectedCourseId === 'ai-start' && activeIndex >= 1 && !passedTests.entry
                              ? "Per accedere a questa lezione devi prima completare il Modulo 1 e superare il Test d'Ingresso obbligatorio."
                              : selectedCourseId === 'ai-start' && activeIndex >= 10 && !passedTests.midterm
                              ? "Per accedere a questa lezione devi prima superare il Test Metà Corso obbligatorio (dopo il Modulo 10)."
                              : selectedCourseId === 'ai-pro' && activeIndex >= 5 && !passedTestsPro.pro_chk1
                              ? "Per accedere a questa lezione devi prima superare il Checkpoint 1 (dopo il Modulo 5)."
                              : selectedCourseId === 'ai-pro' && activeIndex >= 10 && !passedTestsPro.pro_chk2
                              ? "Per accedere a questa lezione devi prima superare il Checkpoint 2 (dopo il Modulo 10)."
                              : selectedCourseId === 'ai-pro' && activeIndex >= 15 && !passedTestsPro.pro_chk3
                              ? "Per accedere a questa lezione devi prima superare il Checkpoint 3 (dopo il Modulo 15)."
                              : "Per accedere a questa lezione devi prima completare il modulo precedente."}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          {selectedCourseId === 'ai-start' && activeIndex >= 1 && !passedTests.entry && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenCheckpointTest('entry')}
                              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-9 px-4 gap-2 rounded-xl"
                            >
                              <span>📝 Esegui Test d'Ingresso Ora</span>
                            </Button>
                          )}
                          {selectedCourseId === 'ai-start' && activeIndex >= 10 && !passedTests.midterm && (
                            <Button
                              size="sm"
                              onClick={() => handleOpenCheckpointTest('midterm')}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-4 gap-2 rounded-xl"
                            >
                              <span>📝 Esegui Test Metà Corso Ora</span>
                            </Button>
                          )}
                          {selectedCourseId === 'ai-start' && activeIndex > 0 && !lessons[activeIndex - 1].completed && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setActiveLesson(lessons[activeIndex - 1])
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-4 gap-2 rounded-xl"
                            >
                              <span>👉 Vai al Modulo {lessons[activeIndex - 1].id} per completarlo</span>
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (selectedCourseId === 'ai-start') {
                                setActiveLesson(lessons[0])
                              } else {
                                setActiveLessonPro(lessonsPro[0])
                              }
                            }}
                            className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs h-9 px-4 rounded-xl"
                          >
                            <span>Torna al Modulo Iniziale</span>
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <video
                        key={`${currentActive.id}-${currentActive.videoUrl}`}
                        controls
                        playsInline
                        preload="metadata"
                        controlsList="nodownload"
                        onLoadedMetadata={(e) => {
                          // Resetta il tempo massimo visto al cambio lezione se non già completata
                          if (!currentActive.completed && !isTeamMember) {
                            setVideoMaxTimeWatched(0)
                            setVideoCanComplete(false)
                          } else {
                            setVideoCanComplete(true)
                          }
                        }}
                        onTimeUpdate={(e) => {
                          const video = e.currentTarget
                          if (isTeamMember) return
                          
                          // Aggiorna il punto massimo raggiunto se si guarda avanti naturalmente
                          if (video.currentTime > videoMaxTimeWatched) {
                            setVideoMaxTimeWatched(video.currentTime)
                          }

                          // Se ha visto almeno l'88% della durata totale, abilita il completamento
                          if (video.duration > 0 && (video.currentTime / video.duration >= 0.88 || videoMaxTimeWatched / video.duration >= 0.88)) {
                            if (!videoCanComplete) setVideoCanComplete(true)
                          }
                        }}
                        onSeeking={(e) => {
                          const video = e.currentTarget
                          if (isTeamMember || currentActive.completed) return

                          // Se lo studente prova a saltare più di 2 secondi oltre il punto massimo già visto, lo riporta indietro
                          if (video.currentTime > videoMaxTimeWatched + 2) {
                            video.currentTime = videoMaxTimeWatched
                          }
                        }}
                        onEnded={() => {
                          setVideoCanComplete(true)
                          if (!currentActive.completed) toggleLessonCompleted(currentActive.id)
                        }}
                        src={currentActive.videoUrl || ''}
                        className="w-full h-full object-cover rounded-2xl"
                      >
                        Il tuo browser non supporta il riproduttore video.
                      </video>
                    )}
                  </div>

                  {/* Dettaglio Lezione e Playlist */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-5">
                    {/* Header Titolo e Info Modulo */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="purple" className="text-[10px] uppercase font-mono px-2.5 py-0.5">
                          Modulo {currentActive.id} di {activeList.length}
                        </Badge>
                        <span className="text-xs text-slate-400 font-mono font-medium">
                          Durata: {currentActive.duration}
                        </span>
                      </div>
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white tracking-tight">
                        {currentActive.title}
                      </h3>
                    </div>

                    {/* Barra Azioni Rapide a 4 Colonne Uniformi e Identiche per Tutti i Video */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                      {isTeamMember ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCustomVideoUrlInput(currentActive.videoUrl || '')
                            setIsEditVideoModalOpen(true)
                          }}
                          className="w-full h-9 text-xs font-semibold gap-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-xl"
                        >
                          <Edit className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">Modifica Video</span>
                        </Button>
                      ) : (
                        <div className="w-full h-9 flex items-center justify-center px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 text-xs font-medium gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                          <span>Modulo {currentActive.id}</span>
                        </div>
                      )}

                      <a
                        href={currentActive.resourcesPdfUrl || '/dispense/DISPENSA_STUDENTE_MODULO_01.pdf?v=20261115_base_v1'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full"
                      >
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full h-9 text-xs font-semibold gap-2 border-purple-400/40 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/40 rounded-xl"
                          title={`Apri la Dispensa PDF del Modulo ${currentActive.id}`}
                        >
                          <FileText className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                          <span className="truncate">Dispensa PDF</span>
                        </Button>
                      </a>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenQuizForLesson(currentActive)}
                        className="w-full h-9 text-xs font-semibold gap-2 border-indigo-400/40 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 rounded-xl"
                      >
                        <HelpCircle className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                        <span className="truncate">Quiz @AI</span>
                      </Button>

                      <Button
                        size="sm"
                        disabled={!isCurrentUnlocked}
                        onClick={() => {
                          if (isCurrentUnlocked) {
                            toggleLessonCompleted(currentActive.id)
                          }
                        }}
                        className={`w-full h-9 text-xs font-bold gap-2 rounded-xl shadow-xs transition-all ${
                          !isCurrentUnlocked
                            ? 'opacity-50 cursor-not-allowed bg-slate-200 dark:bg-slate-800 text-slate-400 border border-slate-300 dark:border-slate-700'
                            : currentActive.completed
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {!isCurrentUnlocked
                            ? 'Modulo Bloccato'
                            : currentActive.completed
                            ? 'Completata ✓'
                            : 'Segna Completata'}
                        </span>
                      </Button>
                    </div>

                {/* Banner 3 Checkpoint Obbligatori (AI Start) - POSIZIONATO IN ALTO */}
                {selectedCourseId === 'ai-start' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                    {/* 1. Test Iniziale */}
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTests.entry ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/20'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Modulo 1</span>
                        {passedTests.entry ? (
                          <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                            <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600 border-amber-500 text-[9px] px-1.5 py-0">
                            OBBLIGATORIO
                          </Badge>
                        )}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">🏁 Test d'Ingresso</h5>
                        <p className="text-[10px] text-slate-500 line-clamp-1">Sblocca i Moduli 2-10</p>
                      </div>
                      <Button
                        size="sm"
                        variant={passedTests.entry ? "outline" : "default"}
                        onClick={() => handleOpenCheckpointTest('entry')}
                        className={`w-full text-[11px] h-7 font-bold ${passedTests.entry ? 'text-emerald-700 dark:text-emerald-300' : 'bg-amber-500 hover:bg-amber-600 text-slate-950'}`}
                      >
                        {passedTests.entry ? 'Rivedi Test ✓' : 'Esegui Test'}
                      </Button>
                    </div>

                    {/* 2. Test Intermedio */}
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTests.midterm ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : !lessons.slice(0, 10).every(l => l.completed) ? 'opacity-60 border-slate-200 dark:border-slate-800' : 'border-indigo-500/50 bg-indigo-50/30 dark:bg-indigo-950/20'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Modulo 10</span>
                        {passedTests.midterm ? (
                          <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                            <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-indigo-600 border-indigo-500 text-[9px] px-1.5 py-0">
                            OBBLIGATORIO
                          </Badge>
                        )}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">⚖️ Test Metà Corso</h5>
                        <p className="text-[10px] text-slate-500 line-clamp-1">Sblocca i Moduli 11-20</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!lessons.slice(0, 10).every(l => l.completed) && !isTeamMember}
                        variant={passedTests.midterm ? "outline" : "default"}
                        onClick={() => handleOpenCheckpointTest('midterm')}
                        className={`w-full text-[11px] h-7 font-bold ${passedTests.midterm ? 'text-emerald-700 dark:text-emerald-300' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
                      >
                        {passedTests.midterm ? 'Rivedi Test ✓' : 'Esegui Test'}
                      </Button>
                    </div>

                    {/* 3. Esame Finale */}
                    {(() => {
                      const canTakeInternalFinalExam = isStudentExamUnlocked || isTeamMember
                      return (
                        <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTests.final ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : (!lessons.every(l => l.completed) && !canTakeInternalFinalExam) ? 'opacity-60 border-slate-200 dark:border-slate-800' : 'border-purple-500/50 bg-purple-50/30 dark:bg-purple-950/20'}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Modulo 20</span>
                            {canTakeInternalFinalExam ? (
                              passedTests.final ? (
                                <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                                  <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-purple-600 dark:text-purple-400 border-purple-500 text-[9px] px-1.5 py-0">
                                  ESAME ABILITATO
                                </Badge>
                              )
                            ) : (
                              <Badge variant="outline" className="text-purple-600 border-purple-500 text-[9px] px-1.5 py-0">
                                PIATTAFORMA ATOMA
                              </Badge>
                            )}
                          </div>
                          <div>
                            <h5 className="font-bold text-xs text-slate-900 dark:text-white">🎓 Esame Finale & Certificazione</h5>
                            <p className="text-[10px] text-slate-500 line-clamp-1">
                              {canTakeInternalFinalExam ? 'Test Ufficiale 15 Domande • Soglia 80%' : 'Su Piattaforma Formativa Atoma'}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            disabled={canTakeInternalFinalExam ? false : (!lessons.every(l => l.completed) && !isTeamMember)}
                            variant={canTakeInternalFinalExam && passedTests.final ? "outline" : "default"}
                            onClick={() => handleOpenCheckpointTest('final')}
                            className={`w-full text-[11px] h-7 font-bold ${canTakeInternalFinalExam && passedTests.final ? 'text-emerald-700 dark:text-emerald-300' : 'bg-purple-600 hover:bg-purple-700 text-white'}`}
                          >
                            {canTakeInternalFinalExam ? (passedTests.final ? 'Rivedi Esame ✓' : 'Sostieni Esame') : 'Info Esame Atoma'}
                          </Button>
                        </div>
                      )
                    })()}
                  </div>
                )}

                {/* Banner 4 Checkpoint Obbligatori (AI Pro) - Ogni 5 Lezioni */}
                {selectedCourseId === 'ai-pro' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-purple-950/20 border border-purple-900/40">
                    {/* 1. Checkpoint 1 (Mod 5) */}
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTestsPro.pro_chk1 ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : 'border-purple-500/50 bg-purple-50/30 dark:bg-purple-950/30'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">Modulo 05</span>
                        {passedTestsPro.pro_chk1 ? (
                          <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                            <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-purple-400 border-purple-500 text-[9px] px-1.5 py-0">
                            CHECKPOINT 1
                          </Badge>
                        )}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">🤖 Agenti & File</h5>
                        <p className="text-[10px] text-slate-500 line-clamp-1">Sblocca i Moduli 06-10</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!lessonsPro.slice(0, 5).every(l => l.completed) && !isTeamMember}
                        variant={passedTestsPro.pro_chk1 ? "outline" : "default"}
                        onClick={() => handleOpenCheckpointTest('pro_chk1')}
                        className={`w-full text-[11px] h-7 font-bold ${passedTestsPro.pro_chk1 ? 'text-emerald-700 dark:text-emerald-300' : 'bg-purple-600 hover:bg-purple-700 text-white'}`}
                      >
                        {passedTestsPro.pro_chk1 ? 'Rivedi Test ✓' : 'Esegui Test'}
                      </Button>
                    </div>

                    {/* 2. Checkpoint 2 (Mod 10) */}
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTestsPro.pro_chk2 ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : !lessonsPro.slice(0, 10).every(l => l.completed) ? 'opacity-60 border-slate-200 dark:border-slate-800' : 'border-indigo-500/50 bg-indigo-50/30 dark:bg-indigo-950/30'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">Modulo 10</span>
                        {passedTestsPro.pro_chk2 ? (
                          <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                            <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-indigo-400 border-indigo-500 text-[9px] px-1.5 py-0">
                            CHECKPOINT 2
                          </Badge>
                        )}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">🔌 API & Webhook</h5>
                        <p className="text-[10px] text-slate-500 line-clamp-1">Sblocca i Moduli 11-15</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!lessonsPro.slice(0, 10).every(l => l.completed) && !isTeamMember}
                        variant={passedTestsPro.pro_chk2 ? "outline" : "default"}
                        onClick={() => handleOpenCheckpointTest('pro_chk2')}
                        className={`w-full text-[11px] h-7 font-bold ${passedTestsPro.pro_chk2 ? 'text-emerald-700 dark:text-emerald-300' : 'bg-indigo-600 hover:bg-indigo-700 text-white'}`}
                      >
                        {passedTestsPro.pro_chk2 ? 'Rivedi Test ✓' : 'Esegui Test'}
                      </Button>
                    </div>

                    {/* 3. Checkpoint 3 (Mod 15) */}
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTestsPro.pro_chk3 ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : !lessonsPro.slice(0, 15).every(l => l.completed) ? 'opacity-60 border-slate-200 dark:border-slate-800' : 'border-amber-500/50 bg-amber-50/30 dark:bg-amber-950/30'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">Modulo 15</span>
                        {passedTestsPro.pro_chk3 ? (
                          <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                            <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-400 border-amber-500 text-[9px] px-1.5 py-0">
                            CHECKPOINT 3
                          </Badge>
                        )}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">⚙️ n8n & RAG Base</h5>
                        <p className="text-[10px] text-slate-500 line-clamp-1">Sblocca i Moduli 16-20</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!lessonsPro.slice(0, 15).every(l => l.completed) && !isTeamMember}
                        variant={passedTestsPro.pro_chk3 ? "outline" : "default"}
                        onClick={() => handleOpenCheckpointTest('pro_chk3')}
                        className={`w-full text-[11px] h-7 font-bold ${passedTestsPro.pro_chk3 ? 'text-emerald-700 dark:text-emerald-300' : 'bg-amber-600 hover:bg-amber-700 text-white'}`}
                      >
                        {passedTestsPro.pro_chk3 ? 'Rivedi Test ✓' : 'Esegui Test'}
                      </Button>
                    </div>

                    {/* 4. Esame Finale AI Pro (Mod 20) */}
                    <div className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${passedTestsPro.pro_final ? 'border-emerald-500/50 bg-emerald-50/50 dark:bg-emerald-950/20' : !lessonsPro.every(l => l.completed) ? 'opacity-60 border-slate-200 dark:border-slate-800' : 'border-purple-500/50 bg-purple-50/30 dark:bg-purple-950/30'}`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">Modulo 20</span>
                        {passedTestsPro.pro_final ? (
                          <Badge className="bg-emerald-500 text-white text-[9px] px-1.5 py-0 gap-1">
                            <CheckCircle2 className="h-2.5 w-2.5" /> SUPERATO
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-purple-400 border-purple-500 text-[9px] px-1.5 py-0">
                            CERTIFICAZIONE PRO
                          </Badge>
                        )}
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-slate-900 dark:text-white">🎓 Esame Finale 20 Ore</h5>
                        <p className="text-[10px] text-slate-500 line-clamp-1">Sblocca Attestato AI Pro</p>
                      </div>
                      <Button
                        size="sm"
                        disabled={!lessonsPro.every(l => l.completed) && !isTeamMember}
                        variant={passedTestsPro.pro_final ? "outline" : "default"}
                        onClick={() => handleOpenCheckpointTest('pro_final')}
                        className={`w-full text-[11px] h-7 font-bold ${passedTestsPro.pro_final ? 'text-emerald-700 dark:text-emerald-300' : 'bg-purple-600 hover:bg-purple-700 text-white'}`}
                      >
                        {passedTestsPro.pro_final ? 'Rivedi Esame ✓' : 'Sostieni Esame'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* SCHEDA DIDATTICA INTERATTIVA: SINTESI, PUNTI CHIAVE & ESERCIZIO DI QUESTO MODULO */}
                {((selectedCourseId === 'ai-start' && LESSON_SUMMARIES[activeLesson.id]) ||
                  (selectedCourseId === 'ai-pro' && LESSON_SUMMARIES_PRO[activeLessonPro.id])) && (
                  <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                          {selectedCourseId === 'ai-pro' ? 'Scheda Tecnica & Punti Chiave • Modulo ' : 'Dispensa & Punti Chiave • Modulo '}
                          {(selectedCourseId === 'ai-start' ? activeLesson : activeLessonPro).id}
                        </h4>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {(selectedCourseId === 'ai-start' ? LESSON_SUMMARIES[activeLesson.id] : LESSON_SUMMARIES_PRO[activeLessonPro.id]).summary}
                    </p>

                    <div className="space-y-2 pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        🔑 Concetti Chiave del Modulo:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(selectedCourseId === 'ai-start' ? LESSON_SUMMARIES[activeLesson.id] : LESSON_SUMMARIES_PRO[activeLessonPro.id]).takeaways.map((takeaway, tIdx) => (
                          <div
                            key={tIdx}
                            className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                            <span className="leading-snug">{takeaway}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <span className="font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                          Esercizio Pratico Consigliato:
                        </span>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                          {(selectedCourseId === 'ai-start' ? LESSON_SUMMARIES[activeLesson.id] : LESSON_SUMMARIES_PRO[activeLessonPro.id]).exercise}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={(selectedCourseId === 'ai-start' ? activeLesson.resourcesPdfUrl : activeLessonPro.resourcesPdfUrl) || '/dispense/dispensa-modulo-1.pdf'}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-[11px] h-7 px-3 rounded-lg border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 gap-1 bg-white dark:bg-slate-900 font-semibold"
                          >
                            <FileText className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                            <span>Dispensa PDF</span>
                          </Button>
                        </a>

                        <Button
                          size="sm"
                          onClick={() => {
                            const inputEl = document.querySelector('input[placeholder*="Scrivi una domanda"]') as HTMLInputElement
                            if (inputEl) {
                              const currExercise = (selectedCourseId === 'ai-start' ? LESSON_SUMMARIES[activeLesson.id] : LESSON_SUMMARIES_PRO[activeLessonPro.id]).exercise
                              inputEl.value = `Ho una domanda sull'esercizio del Modulo ${(selectedCourseId === 'ai-start' ? activeLesson : activeLessonPro).id}: "${currExercise}"`
                              inputEl.focus()
                            }
                          }}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] h-7 px-3 rounded-lg gap-1"
                        >
                          <span>Chiedi a @AI</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Banner Completamento & Attestato */}
                {((selectedCourseId === 'ai-start' && (lessons.every((l) => l.completed) || isStudentExamUnlocked) && passedTests.final) ||
                  (selectedCourseId === 'ai-pro' && lessonsPro.every((l) => l.completed))) && (
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-indigo-500/20 to-purple-500/20 border border-amber-500/40 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
                        <Award className="h-6 w-6" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                          🎉 Complimenti! Hai completato e superato con successo {selectedCourseId === 'ai-pro' ? 'AI Pro' : 'AI Start (16 Ore Certificate)'}!
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Il tuo Attestato Ufficiale di Completamento è pronto per essere scaricato.
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleOpenCertificate(activeStudent?.name, activeStudent?.code)}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs h-9 px-4 gap-1.5 shrink-0 shadow-xs"
                    >
                      <Award className="h-4 w-4" />
                      <span>Scarica Attestato Ufficiale</span>
                    </Button>
                  </div>
                )}

                {/* Lista dei Moduli del Corso Selezionato */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider px-1">
                    <span>Playlist {selectedCourseId === 'ai-pro' ? '10 Moduli AI Pro (Automazioni)' : '20 Moduli AI Start'}</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400">
                      {(selectedCourseId === 'ai-start' ? lessons : lessonsPro).filter((l) => l.completed).length} / {(selectedCourseId === 'ai-start' ? lessons : lessonsPro).length} Completate
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                    {(selectedCourseId === 'ai-start' ? lessons : lessonsPro).map((lesson, idx) => {
                      const isUnlocked = isLessonUnlocked(idx)
                      const isSelected = (selectedCourseId === 'ai-start' ? activeLesson : activeLessonPro).id === lesson.id
                      return (
                        <div
                          key={lesson.id}
                          onClick={() => {
                            if (isUnlocked) {
                              if (selectedCourseId === 'ai-start') {
                                setActiveLesson(lesson)
                              } else {
                                setActiveLessonPro(lesson)
                              }
                            } else {
                              if (selectedCourseId === 'ai-start' && idx >= 1 && !passedTests.entry) {
                                handleOpenCheckpointTest('entry')
                              } else if (selectedCourseId === 'ai-start' && idx >= 10 && !passedTests.midterm) {
                                handleOpenCheckpointTest('midterm')
                              } else if (selectedCourseId === 'ai-pro' && idx >= 5 && !passedTestsPro.pro_chk1) {
                                handleOpenCheckpointTest('pro_chk1')
                              } else if (selectedCourseId === 'ai-pro' && idx >= 10 && !passedTestsPro.pro_chk2) {
                                handleOpenCheckpointTest('pro_chk2')
                              } else if (selectedCourseId === 'ai-pro' && idx >= 15 && !passedTestsPro.pro_chk3) {
                                handleOpenCheckpointTest('pro_chk3')
                              } else {
                                alert(`Devi prima completare il modulo precedente per sbloccare questo argomento!`)
                              }
                            }
                          }}
                          className={`p-3 rounded-xl border flex items-center justify-between transition-all ${!isUnlocked
                              ? 'opacity-60 bg-slate-100/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 cursor-pointer'
                              : isSelected
                                ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 font-bold cursor-pointer'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer'
                            }`}
                        >
                          <div className="flex items-center gap-3 truncate pr-2">
                            {isUnlocked ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleLessonCompleted(lesson.id)
                                }}
                                className={`h-5 w-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ${lesson.completed
                                    ? 'bg-emerald-500 border-emerald-600 text-white'
                                    : 'border-slate-300 dark:border-slate-600'
                                  }`}
                              >
                                {lesson.completed && <CheckCircle2 className="h-3.5 w-3.5" />}
                              </button>
                            ) : (
                              <div className="h-5 w-5 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-400">
                                <Lock className="h-3 w-3" />
                              </div>
                            )}

                            <span className={`text-xs truncate ${!isUnlocked ? 'text-slate-400 dark:text-slate-500' : isSelected ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-700 dark:text-slate-300'}`}>
                              {lesson.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {lesson.resourcesPdfUrl && isUnlocked && (
                              <a
                                href={lesson.resourcesPdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title={`Scarica Dispensa PDF (${lesson.title.split('.')[0]})`}
                                className="p-1 rounded-md text-slate-400 hover:text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-colors"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {!isUnlocked ? (
                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 gap-1 bg-slate-200 dark:bg-slate-800 text-slate-500">
                                <Lock className="h-2.5 w-2.5" />
                                <span>BLOCCATA</span>
                              </Badge>
                            ) : isSelected ? (
                              <Badge variant="purple" className="text-[9px] px-1.5 py-0">IN RIPRODUZIONE</Badge>
                            ) : null}
                            <span className="text-[11px] text-slate-400 font-mono">
                              {lesson.duration}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
              )
            })()}

            {/* Right: Chat Studenti con Assistente @AI */}
            <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col h-[650px]">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h3 className="font-bold text-xs text-slate-900 dark:text-white">Chat Studenti & Assistente @AI</h3>
                    <p className="text-[10px] text-slate-400">Scrivi @AI per risposte automatiche sui 20 moduli</p>
                  </div>
                </div>
                <Badge variant="success" className="text-[9px] uppercase">Online 24/7</Badge>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`p-3 rounded-xl max-w-[88%] space-y-1 ${msg.isAi
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/80 text-slate-900 dark:text-slate-100 ml-0'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 ml-auto'
                      }`}
                  >
                    <div className="flex items-center justify-between font-bold text-[11px] text-indigo-600 dark:text-indigo-400">
                      <span className="flex items-center gap-1">
                        {msg.isAi && <Sparkles className="h-3 w-3 text-amber-500" />}
                        {msg.sender}
                      </span>
                      <span className="text-[9px] font-normal text-slate-400">{msg.time}</span>
                    </div>
                    <p className="leading-relaxed">{msg.text}</p>
                  </div>
                ))}

                {isAiThinking && (
                  <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-xs flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                    <span className="text-slate-400 font-mono text-[11px]">Assistente @AI sta elaborando...</span>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendStudentChat} className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Scrivi una domanda o digita @AI..."
                  className="text-xs h-10 dark:bg-slate-800 dark:border-slate-700"
                />
                <Button type="submit" size="icon" className="h-10 w-10 shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        </div>
        )
      )}

      {/* TAB: NEWS & TUTORIAL BONUS */}
      {activeTab === 'news-tutorial' && (
        <div className="space-y-6">
          {/* Header & Filtri Categoria */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="purple" className="text-[10px] uppercase tracking-wider font-mono">Aggiornamenti Continui</Badge>
                <span className="text-xs text-slate-400 font-mono">• {bonusVideos.length} Risorse Disponibili</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-1">
                <Sparkles className="h-5 w-5 text-amber-500" />
                News AI, Prompt Pratici & Tutorial Settimanali
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
                Notizie verificate sui modelli di Intelligenza Artificiale (ChatGPT, Claude, Gemini), prompt collaudati passo-passo coerenti con il corso base e pillole di automazione con gli Agenti AI.
              </p>

              {/* Filtri rapidi */}
              <div className="flex flex-wrap items-center gap-1.5 mt-4">
                <button
                  onClick={() => setNewsCategoryFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    newsCategoryFilter === 'all'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  Tutti ({bonusVideos.length})
                </button>
                <button
                  onClick={() => setNewsCategoryFilter('Tutorial')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    newsCategoryFilter === 'Tutorial'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  💡 Prompt & Tutorial
                </button>
                <button
                  onClick={() => setNewsCategoryFilter('News')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    newsCategoryFilter === 'News'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  📰 News Verificate
                </button>
                <button
                  onClick={() => setNewsCategoryFilter('Approfondimento')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    newsCategoryFilter === 'Approfondimento'
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  🤖 Anteprima Agenti
                </button>
                <button
                  onClick={() => setNewsCategoryFilter('Tool AI')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    newsCategoryFilter === 'Tool AI'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  🛠️ Tool AI
                </button>
              </div>
            </div>

            {isTeamMember && (
              <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                <Button
                  onClick={handleTriggerWeeklyCron}
                  disabled={isGeneratingWeekly}
                  variant="outline"
                  className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 font-bold text-xs h-10 px-3.5 rounded-xl gap-2 shadow-xs"
                  title="Genera e pubblica subito gli aggiornamenti verificati di questa settimana"
                >
                  {isGeneratingWeekly ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  ) : (
                    <Sparkles className="h-4 w-4 text-emerald-500" />
                  )}
                  <span>{isGeneratingWeekly ? 'Generazione...' : '⚡ Genera Aggiornamenti Ora'}</span>
                </Button>

                <Button
                  onClick={() => {
                    setBonusTitleInput('')
                    setBonusUrlInput('')
                    setBonusDescInput('')
                    setBonusDateInput(new Date().toLocaleDateString('it-IT'))
                    setBonusDurationInput('5 min')
                    setBonusResUrlInput('')
                    setIsAddBonusVideoModalOpen(true)
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-10 px-4 rounded-xl gap-2 shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>+ Aggiungi Risorsa</span>
                </Button>
              </div>
            )}
          </div>

          {/* SCHEDA ATTIVA: READER / PROMPT INTERATTIVI / PLAYER */}
          {activeBonusVideo && (() => {
            const activeBadge = activeBonusVideo.badge || activeBonusVideo.badge_label
            const activeDesc = activeBonusVideo.description || activeBonusVideo.summary
            const activeMd = activeBonusVideo.contentMarkdown || activeBonusVideo.full_content
            const activeItemType = activeBonusVideo.type || (activeBonusVideo.category === 'News' ? 'news' : activeBonusVideo.category === 'Tutorial' ? 'prompt_tutorial' : 'agent_preview')

            return (
              <div className="bg-slate-950 text-white p-6 sm:p-7 rounded-2xl border border-indigo-500/40 shadow-2xl space-y-6 animate-in fade-in">
                {/* Header Scheda */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        activeBonusVideo.category === 'News'
                          ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          : activeBonusVideo.category === 'Tutorial'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      }`}>
                        {activeBonusVideo.category}
                      </span>
                      {activeBadge && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold uppercase">
                          {activeBadge}
                        </span>
                      )}
                      <span className="text-xs text-slate-400 font-mono">
                        ⏱️ {activeBonusVideo.duration} • 📅 {activeBonusVideo.date}
                      </span>
                    </div>
                    <h4 className="font-bold text-lg sm:text-xl text-white flex items-center gap-2">
                      {activeItemType === 'prompt_tutorial' && <Sparkles className="h-5 w-5 text-emerald-400 shrink-0" />}
                      {activeItemType === 'news' && <BookOpen className="h-5 w-5 text-blue-400 shrink-0" />}
                      {activeItemType === 'agent_preview' && <Bot className="h-5 w-5 text-purple-400 shrink-0" />}
                      {activeItemType === 'video' && <PlayCircle className="h-5 w-5 text-indigo-400 shrink-0" />}
                      {activeBonusVideo.title}
                    </h4>
                    {activeDesc && (
                      <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                        {activeDesc}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
                    {activeBonusVideo.resourcesUrl && (
                      <a
                        href={activeBonusVideo.resourcesUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-950 border border-indigo-700 text-indigo-300 hover:bg-indigo-900 text-xs font-semibold"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Link Esterno
                      </a>
                    )}
                    {activeBonusVideo.actionUrl && (
                      <Link
                        href={activeBonusVideo.actionUrl}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors"
                      >
                        <span>{activeBonusVideo.actionLabel || 'Apri Strumento'}</span>
                      </Link>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setActiveBonusVideo(null)}
                      className="text-xs text-slate-400 hover:text-white"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Chiudi
                    </Button>
                  </div>
                </div>

                {/* Video Player (se presente URL video reale) */}
                {activeBonusVideo.videoUrl && (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-slate-800">
                    <video
                      key={activeBonusVideo.id}
                      controls
                      playsInline
                      preload="metadata"
                      src={activeBonusVideo.videoUrl}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* SEZIONE PROMPT PRATICI DA COPIARE */}
                {activeBonusVideo.prompts && activeBonusVideo.prompts.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-emerald-400" />
                        Prompt Pronti all&apos;Uso ({activeBonusVideo.prompts.length})
                      </h5>
                      <span className="text-[11px] text-slate-400">Clicca &ldquo;Copia Prompt&rdquo; per incollarlo in ChatGPT / Claude / Gemini</span>
                    </div>

                    <div className="space-y-4">
                      {activeBonusVideo.prompts.map((promptItem, pIdx) => {
                        const promptKey = `${activeBonusVideo.id}-prompt-${pIdx}`
                        const isCopied = copiedPromptKey === promptKey
                        const promptBody = promptItem.prompt || promptItem.text || ''
                        const goalText = promptItem.goal || promptItem.notes

                        return (
                          <div
                            key={pIdx}
                            className="bg-slate-900/90 rounded-xl border border-slate-800 p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                                  <FileText className="h-3.5 w-3.5" />
                                  {promptItem.title}
                                </span>
                                {goalText && (
                                  <p className="text-[11px] text-slate-400 mt-0.5">
                                    🎯 <strong>Obiettivo:</strong> {goalText}
                                  </p>
                                )}
                              </div>

                              <Button
                                size="sm"
                                onClick={() => {
                                  navigator.clipboard.writeText(promptBody)
                                  setCopiedPromptKey(promptKey)
                                  setTimeout(() => setCopiedPromptKey(null), 2500)
                                }}
                                className={`h-8 px-3 rounded-lg text-xs font-bold transition-all shrink-0 gap-1.5 ${
                                  isCopied
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                }`}
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Copiato! ✅</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copia Prompt</span>
                                  </>
                                )}
                              </Button>
                            </div>

                            {/* Blocco Testo Prompt con Stile Terminale */}
                            <pre className="bg-slate-950 p-3.5 rounded-lg border border-slate-800/80 font-mono text-xs text-slate-200 whitespace-pre-wrap break-words leading-relaxed select-all">
                              {promptBody}
                            </pre>

                            {/* Spiegazione & Risultato Atteso */}
                            {(promptItem.expectedResult || promptItem.explanation) && (
                              <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 text-[11px] text-slate-300 space-y-1">
                                {promptItem.explanation && (
                                  <p>
                                    <strong className="text-indigo-400">💡 Perché funziona:</strong> {promptItem.explanation}
                                  </p>
                                )}
                                {promptItem.expectedResult && (
                                  <p>
                                    <strong className="text-emerald-400">✅ Risultato atteso:</strong> {promptItem.expectedResult}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* SEZIONE TESTO / ARTICOLO / NOTIZIA GUIDA */}
                {activeMd && (
                  <div className="bg-slate-900/90 rounded-xl border border-slate-800 p-5 space-y-3">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-blue-400" />
                      Sintesi & Punti Chiave
                    </h5>
                    <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                      {activeMd.split('\n\n').map((paragraph: string, idx: number) => {
                        if (paragraph.startsWith('### ')) {
                          return (
                            <h6 key={idx} className="font-bold text-sm text-white pt-2 text-indigo-300">
                              {paragraph.replace('### ', '')}
                            </h6>
                          )
                        }
                        if (paragraph.startsWith('- ')) {
                          const items = paragraph.split('\n')
                          return (
                            <ul key={idx} className="space-y-1 pl-4 list-disc text-slate-300">
                              {items.map((item: string, itemIdx: number) => (
                                <li key={itemIdx}>
                                  {item.replace(/^- /, '')}
                                </li>
                              ))}
                            </ul>
                          )
                        }
                        return (
                          <p key={idx} className="text-slate-300">
                            {paragraph}
                          </p>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )
          })()}

          {/* GRIGLIA RISORSE, PROMPT & NOTIZIE */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bonusVideos
              .filter((item) => {
                if (newsCategoryFilter === 'all') return true
                return item.category === newsCategoryFilter
              })
              .map((item) => {
                const isSelected = activeBonusVideo?.id === item.id
                const hasPrompts = item.prompts && item.prompts.length > 0
                const itemBadge = item.badge || item.badge_label
                const itemDesc = item.description || item.summary
                const itemType = item.type || (item.category === 'News' ? 'news' : item.category === 'Tutorial' ? 'prompt_tutorial' : 'agent_preview')

                return (
                  <div
                    key={item.id}
                    className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border transition-all flex flex-col justify-between gap-4 ${
                      isSelected
                        ? 'border-indigo-500 shadow-md ring-2 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 shadow-xs'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Badge e Data */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            item.category === 'News'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20'
                              : item.category === 'Tutorial'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20'
                          }`}>
                            {item.category}
                          </span>
                          {itemBadge && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-mono font-bold">
                              {itemBadge}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-slate-400">{item.duration}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono shrink-0">{item.date}</span>
                      </div>

                      {/* Titolo e Descrizione */}
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 transition-colors">
                          {item.title}
                        </h4>
                        {itemDesc && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                            {itemDesc}
                          </p>
                        )}
                        {hasPrompts && (
                          <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                            <Sparkles className="h-3 w-3 text-emerald-500" />
                            <span>{item.prompts!.length} prompt pronti da copiare</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Azioni Scheda */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/60">
                      <Button
                        size="sm"
                        onClick={() => setActiveBonusVideo(item)}
                        className={`font-bold text-xs h-9 px-4 rounded-xl gap-2 shadow-xs ${
                          isSelected
                            ? 'bg-slate-800 text-white hover:bg-slate-700'
                            : item.category === 'Tutorial'
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : item.category === 'News'
                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        }`}
                      >
                        {itemType === 'prompt_tutorial' ? (
                          <>
                            <Sparkles className="h-4 w-4" />
                            <span>{isSelected ? 'Scheda Aperta' : '💡 Apri Prompt & Guida'}</span>
                          </>
                        ) : itemType === 'news' ? (
                          <>
                            <BookOpen className="h-4 w-4" />
                            <span>{isSelected ? 'Notizia Aperta' : '📰 Leggi Notizia'}</span>
                          </>
                        ) : itemType === 'agent_preview' ? (
                          <>
                            <Bot className="h-4 w-4" />
                            <span>{isSelected ? 'Scheda Aperta' : '🤖 Scopri Agenti AI'}</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-4 w-4" />
                            <span>{isSelected ? 'In Riproduzione' : 'Guarda Video'}</span>
                          </>
                        )}
                      </Button>

                      <div className="flex items-center gap-1">
                        {item.resourcesUrl && (
                          <a
                            href={item.resourcesUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="h-8 px-2.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs flex items-center gap-1 transition-colors"
                            title="Risorsa Esterna"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span className="text-[11px]">Link</span>
                          </a>
                        )}

                        {isTeamMember && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteBonusVideo(item.id, item.title)}
                            className="h-8 w-8 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                            title="Elimina Risorsa"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* TAB REGISTRAZIONI MEET LIVE (CERTIFICAZIONE) */}
      {activeTab === 'meet' && (
        !hasAccessToCurrentCourse() ? (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 max-w-2xl mx-auto my-8">
            <div className="h-16 w-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
              <Lock className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <Badge variant="purple" className="text-xs uppercase font-mono px-2.5 py-0.5">
                {selectedCourseId === 'ai-pro' ? 'Registrazioni Meet AI Pro' : 'Registrazioni Meet AI Start'}
              </Badge>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Contenuto Riservato
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Le registrazioni Meet delle live valide per la certificazione sono accessibili solo con il codice abilitato.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <VideoIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  Registrazioni Meet — Live Certificazione ({meetRecordings.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Sessioni live registrate valide per il percorso di certificazione.
                </p>
              </div>

              {isTeamMember && (
                <Button
                  onClick={() => setIsAddMeetModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-10 px-4 rounded-xl gap-2 shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>+ Aggiungi Registrazione Meet</span>
                </Button>
              )}
            </div>

            {/* RIPRODUTTORE VIDEO MEET ATTIVO */}
            {activeMeetVideo && (() => {
              const driveEmbedUrl = getGoogleDriveEmbedUrl(activeMeetVideo.videoUrl)
              return (
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 shadow-2xl space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-white border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <PlayCircle className="h-5 w-5 text-emerald-400 shrink-0" />
                      <span className="font-bold text-sm truncate">Riproduzione Live: {activeMeetVideo.title} ({activeMeetVideo.date})</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {driveEmbedUrl && (
                        <a
                          href={activeMeetVideo.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Apri su Drive</span>
                        </a>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setActiveMeetVideo(null)} className="text-xs text-slate-400 hover:text-white">
                        Chiudi Player
                      </Button>
                    </div>
                  </div>

                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                    {driveEmbedUrl ? (
                      <iframe
                        key={activeMeetVideo.id}
                        src={driveEmbedUrl}
                        className="w-full h-full border-0"
                        allow="autoplay; fullscreen"
                        allowFullScreen
                        title={activeMeetVideo.title}
                      />
                    ) : (
                      <video
                        key={activeMeetVideo.id}
                        controls
                        playsInline
                        preload="metadata"
                        src={activeMeetVideo.videoUrl}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </div>
              )
            })()}

            {/* LISTA SCHEDE REGISTRAZIONI MEET */}
            {meetRecordings.length === 0 ? (
              <div className="p-10 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20">
                  <VideoIcon className="h-6 w-6" />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Le registrazioni delle sessioni Live Meet valide per la certificazione verranno pubblicate in questa sezione non appena concluse.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {meetRecordings.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-500/50 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <PlayCircle className="h-6 w-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{rec.title}</span>
                          <span className="text-[10px] font-mono font-normal text-slate-400">({rec.date})</span>
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {rec.description || 'Registrazione ufficiale della sessione Live Meet per la certificazione'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        onClick={() => setActiveMeetVideo(rec)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 rounded-xl gap-1.5 shadow-xs"
                      >
                        <PlayCircle className="h-4 w-4" />
                        <span>Guarda Video</span>
                      </Button>

                      {isTeamMember && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteMeet(rec.id, rec.title)}
                          className="h-9 w-9 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          title="Elimina Registrazione Meet"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      )}

      {/* TAB 2: REGISTRAZIONI ZOOM LIVE */}
      {activeTab === 'zoom' && (
        !hasAccessToCurrentCourse() ? (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 max-w-2xl mx-auto my-8">
            <div className="h-16 w-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
              <Lock className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <Badge variant="purple" className="text-xs uppercase font-mono px-2.5 py-0.5">
                {selectedCourseId === 'ai-pro' ? 'Registrazioni AI Pro' : 'Registrazioni AI Start'}
              </Badge>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Contenuto Riservato
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Le registrazioni Zoom di questo percorso sono accessibili solo con il codice abilitato.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <VideoIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  Registrazioni Zoom Live ({zoomRecordings.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Sessioni live registrate disponibili per i corsisti. Incolla il link diretto alla registrazione.
                </p>
              </div>

              {isTeamMember && (
                <Button
                  onClick={() => setIsAddZoomModalOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-4 rounded-xl gap-2 shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>Aggiungi Registrazione</span>
                </Button>
              )}
            </div>

            {/* RIPRODUTTORE VIDEO ZOOM ATTIVO */}
            {activeZoomVideo && (
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 shadow-2xl space-y-3">
                <div className="flex items-center justify-between text-white border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <PlayCircle className="h-5 w-5 text-indigo-400" />
                    <span className="font-bold text-sm">Riproduzione Live: {activeZoomVideo.title} ({activeZoomVideo.date})</span>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => setActiveZoomVideo(null)} className="text-xs text-slate-400 hover:text-white">
                    Chiudi Player
                  </Button>
                </div>

                <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                  <video
                    key={activeZoomVideo.id}
                    controls
                    playsInline
                    preload="metadata"
                    src={activeZoomVideo.videoUrl}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {/* LISTA SCHEDE REGISTRAZIONI ZOOM */}
            <div className="space-y-3">
              {zoomRecordings.map((rec) => (
                <div
                  key={rec.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-500/50 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <PlayCircle className="h-6 w-6" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                        <span>{rec.title}</span>
                        <span className="text-[10px] font-mono font-normal text-slate-400">({rec.date})</span>
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Registrazione ufficiale della lezione
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      onClick={() => setActiveZoomVideo(rec)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-4 rounded-xl gap-1.5 shadow-xs"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>Guarda Video</span>
                    </Button>

                    {isTeamMember && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteZoom(rec.id, rec.title)}
                        className="h-9 w-9 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        title="Elimina Registrazione"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {/* TAB 3: RISORSE BONUS & MANUALI */}
      {activeTab === 'bonus' && (
        !hasAccessToCurrentCourse() ? (
          <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 max-w-2xl mx-auto my-8">
            <div className="h-16 w-16 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
              <Lock className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <Badge variant="purple" className="text-xs uppercase font-mono px-2.5 py-0.5">
                {selectedCourseId === 'ai-pro' ? 'Risorse AI Pro' : 'Risorse AI Start'}
              </Badge>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Contenuto Riservato
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                I manuali e le risorse di questo percorso sono accessibili solo con il codice abilitato.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Gift className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  Risorse Bonus, PDF & Manuali ({resources.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Documenti integrativi, template di prompt pronti all'uso e guide in formato PDF per gli studenti.
                </p>
              </div>

              {isTeamMember && (
                <Button
                  onClick={() => {
                    setEditingResourceId(null)
                    setResTitleInput('')
                    setResUrlInput('')
                    setResDescInput('')
                    setResSizeInput('1.5 MB')
                    setIsAddResourceModalOpen(true)
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs h-10 px-4 rounded-xl gap-2 shadow-xs"
                >
                  <Plus className="h-4 w-4" />
                  <span>+ Carica Nuova Risorsa</span>
                </Button>
              )}
            </div>

            {/* Box Informativo: Dispense Integrate in Ciascun Modulo */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-950/40 via-slate-900 to-slate-900 border border-indigo-500/30 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/40 flex items-center justify-center shrink-0 shadow-md">
                  <BookOpen className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="info" className="text-[9px] uppercase font-mono">Materiali Didattici Integrati</Badge>
                    <span className="text-[10px] text-emerald-400 font-mono font-semibold">20/20 Moduli Disponibili</span>
                  </div>
                  <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                    📚 Schede Didattiche, Punti Chiave & Dispense nel Player
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                    Tutte le sintesi concettuali, i punti chiave, le checklist e gli esercizi pratici sono consultabili direttamente sotto a ciascun video nel tab <strong>"Player Video & Lezioni"</strong>.
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setActiveTab('player')}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs h-11 px-5 rounded-xl gap-2 shadow-lg shadow-indigo-600/30 shrink-0 cursor-pointer"
              >
                <PlayCircle className="h-4 w-4" />
                <span>Vai alle Lezioni & Dispense</span>
              </Button>
            </div>

            {/* 4 SCHEDE MANUALI PRATICHE INTERATTIVE: FREE VS PAGAMENTO & PERSONALIZZAZIONE */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Manuali Operativi & Guide di Personalizzazione (4 Tool a Confronto)
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Come configurare le impostazioni avanzate, i prompt di sistema e cosa puoi fare con la versione Gratuita vs a Pagamento.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PRACTICAL_GUIDES.map((guide) => (
                  <div
                    key={guide.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between hover:border-indigo-500/60 hover:shadow-md transition-all group"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <Badge variant="purple" className="text-[9px] uppercase font-mono font-bold tracking-wider">
                          {guide.badge}
                        </Badge>
                        <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {guide.readTime}
                        </span>
                      </div>

                      <div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {guide.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                          {guide.description}
                        </p>
                      </div>

                      {/* Mini preview Free vs Paid */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                        <div className="bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 block mb-1">🟢 Piano Free</span>
                          <span className="text-slate-600 dark:text-slate-400 line-clamp-2">{guide.freeFeatures[0]}</span>
                        </div>
                        <div className="bg-purple-500/5 dark:bg-purple-500/10 border border-purple-500/20 p-2.5 rounded-xl">
                          <span className="font-bold text-purple-600 dark:text-purple-400 block mb-1">⭐ Piano Pro / Plus</span>
                          <span className="text-slate-600 dark:text-slate-400 line-clamp-2">{guide.paidFeatures[0]}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 mt-2">
                      <Button
                        onClick={() => setSelectedGuide(guide)}
                        className="w-full bg-slate-900 dark:bg-slate-800 hover:bg-indigo-600 text-white font-bold text-xs h-10 rounded-xl gap-2 shadow-xs transition-all cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Leggi Manuale & Prompt di Configurazione</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SEZIONE FILE EXTRA CARICATI DAL TEAM */}
            {resources.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Altri Documenti Allegati</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {resources.map((res) => (
                    <div key={res.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between hover:border-indigo-500/50 transition-all">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge variant="purple" className="text-[9px] uppercase">{res.category}</Badge>
                          <span className="text-[10px] text-slate-400 font-mono">{res.fileSize || 'PDF'}</span>
                        </div>
                        <div className="flex items-start gap-3">
                          <FileText className="h-6 w-6 text-indigo-600 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white">{res.title}</h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{res.description}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <a href={res.fileUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                          <Button variant="outline" size="sm" className="w-full text-xs gap-2 border-slate-200 dark:border-slate-700">
                            <Download className="h-3.5 w-3.5 text-indigo-600" />
                            <span>Scarica Documento ({res.fileSize || 'PDF'})</span>
                          </Button>
                        </a>

                        {isTeamMember && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditResource(res)}
                              className="h-8 w-8 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                              title="Modifica Risorsa"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteResource(res.id, res.title)}
                              className="h-8 w-8 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                              title="Elimina Risorsa"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}

      {/* TAB: I MIEI COMPITI PERSONALI & ATTESTATO (AREA RISERVATA ALLO STUDENTE) */}
      {activeTab === 'tasks' && (
        <div className="py-2">
          <StudentTasksZone
            provider="gemini"
            initialTier={selectedCourseId === 'ai-pro' ? 'ai-pro' : 'ai-start'}
          />
        </div>
      )}

      {/* TAB 4: REGISTRO STUDENTI & CODICI & LISTA D'ATTESA */}
      {activeTab === 'students' && isTeamMember && (
        <div className="space-y-5">
          <div className="bg-[#ffffff] dark:bg-[#111114] p-5 rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-[#111113] dark:text-[#f4f4f5] font-[family-name:var(--font-jakarta)]">
                Registro Studenti & Lista d&apos;Attesa
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Gestione codici corsisti accreditati e leads in lista d&apos;attesa per i prossimi corsi.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setIsBulkModalOpen(true)}
                className="text-xs h-9 px-3 rounded-md gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5]"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                <span>Importa Massivo (CSV)</span>
              </Button>
              <Button
                onClick={() => setIsEnrollModalOpen(true)}
                className="bg-[#111113] hover:bg-[#111113]/90 text-white dark:bg-[#f4f4f5] dark:hover:bg-[#f4f4f5]/90 dark:text-[#0d0d0f] font-medium text-xs h-9 px-3.5 rounded-md gap-1.5 cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Iscrivi Singolo Studente</span>
              </Button>
            </div>
          </div>

          {/* Sotto-Schede: Dropdown Menu a Discesa Compatto */}
          <div className="flex items-center justify-between gap-3 border-b border-[#e5e3dc] dark:border-white/[0.08] pb-3 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsStudentSubTabDropdownOpen(!isStudentSubTabDropdownOpen)}
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-md text-xs font-medium bg-[#ffffff] dark:bg-[#141417] text-[#111113] dark:text-[#f4f4f5] border border-[#e5e3dc] dark:border-white/[0.08] hover:border-[#6366f1]/40 transition-colors cursor-pointer"
              >
                {studentSubTab === 'registrations' && <ClipboardList className="h-4 w-4 text-amber-500" />}
                {studentSubTab === 'active' && <Users className="h-4 w-4 text-emerald-500" />}
                {studentSubTab === 'pro_students' && <Sparkles className="h-4 w-4 text-[#6366f1]" />}
                {studentSubTab === 'waitlist' && <Clock className="h-4 w-4 text-[#6366f1]" />}
                {studentSubTab === 'b2b_cohorts' && <Building2 className="h-4 w-4 text-emerald-500" />}

                <span>
                  {studentSubTab === 'registrations' && `In Attesa (${courseRegistrations.filter(r => !r.approved && r.status !== 'approved').length})`}
                  {studentSubTab === 'active' && `Studenti Corso 1 - AI Start (${registrations.filter(r => r.accessTier === 'ai-start' || !r.accessTier).length})`}
                  {studentSubTab === 'pro_students' && `Iscritti Corso 2 - AI Pro (${registrations.filter(r => r.accessTier === 'ai-pro' || r.accessTier === 'both').length})`}
                  {studentSubTab === 'waitlist' && `Lista d'Attesa Leads (${waitlistLeads.length})`}
                  {studentSubTab === 'b2b_cohorts' && `Aziende & Corsi Custom (${corporateCohorts.length})`}
                </span>

                {studentSubTab === 'registrations' && courseRegistrations.filter(r => !r.approved && r.status !== 'approved').length > 0 && (
                  <span className="px-1.5 py-0.2 bg-amber-500 text-white text-[10px] rounded font-[family-name:var(--font-mono)] font-semibold">
                    NEW
                  </span>
                )}

                <ChevronDown className={`h-4 w-4 ml-1 text-zinc-400 transition-transform ${isStudentSubTabDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Tendina Sotto-Schede */}
              {isStudentSubTabDropdownOpen && (
                <div
                  className="absolute left-0 top-full mt-2 w-80 bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] p-1.5 z-50 space-y-0.5"
                >
                  {[
                    {
                      id: 'registrations',
                      label: `In Attesa (${courseRegistrations.filter(r => !r.approved && r.status !== 'approved').length})`,
                      icon: ClipboardList,
                      badge: 'NEW',
                      hasBadge: courseRegistrations.filter(r => !r.approved && r.status !== 'approved').length > 0,
                      color: 'text-amber-500',
                    },
                    {
                      id: 'active',
                      label: `Studenti Corso 1 - AI Start (${registrations.filter(r => r.accessTier === 'ai-start' || !r.accessTier).length})`,
                      icon: Users,
                      color: 'text-emerald-500',
                    },
                    {
                      id: 'pro_students',
                      label: `Iscritti Corso 2 - AI Pro (${registrations.filter(r => r.accessTier === 'ai-pro' || r.accessTier === 'both').length})`,
                      icon: Sparkles,
                      color: 'text-[#6366f1]',
                    },
                    {
                      id: 'waitlist',
                      label: `Lista d'Attesa Leads (${waitlistLeads.length})`,
                      icon: Clock,
                      color: 'text-[#6366f1]',
                    },
                    {
                      id: 'b2b_cohorts',
                      label: `Aziende & Corsi Custom (${corporateCohorts.length})`,
                      icon: Building2,
                      color: 'text-emerald-500',
                    },
                  ].map((item) => {
                    const isSelected = studentSubTab === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setStudentSubTab(item.id as any);
                          setIsStudentSubTabDropdownOpen(false);
                          if (item.id === 'waitlist') {
                            loadWaitlistLeads();
                          } else if (item.id === 'b2b_cohorts') {
                            setLoadingCohorts(true);
                            getCorporateCohortsAction().then((res) => {
                              if (res.success && res.data) setCorporateCohorts(res.data);
                              setLoadingCohorts(false);
                            });
                          }
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#6366f1]/10 text-[#6366f1]'
                            : 'text-[#111113] dark:text-zinc-300 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className={`h-4 w-4 ${item.color || ''}`} />
                          <span>{item.label}</span>
                        </span>

                        {item.hasBadge && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-[family-name:var(--font-mono)] font-semibold uppercase tracking-wider bg-amber-500 text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={isCleaningDuplicates}
                onClick={handleCleanDuplicates}
                className="text-xs h-8 gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417] text-amber-600 dark:text-amber-400 font-medium"
                title="Rimuove automaticamente le registrazioni doppie NON approvate"
              >
                {isCleaningDuplicates ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5 text-amber-500" />
                )}
                <span>Pulisci Duplicati</span>
              </Button>

              <Button
                size="sm"
                variant="outline"
                onClick={loadCourseRegistrations}
                className="text-xs h-8 gap-1.5 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#141417]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingRegistrations ? 'animate-spin' : ''}`} />
                <span>Ricarica</span>
              </Button>
            </div>
          </div>

          {/* TABELLA 1: REGISTRAZIONI & QUESTIONARIO (COME NELLA FOTO) */}
          {studentSubTab === 'registrations' && (
            <div className="space-y-4">
              {/* Barra Filtri e Ricerca */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#ffffff] dark:bg-[#111114] p-3 rounded-lg border border-[#e5e3dc] dark:border-white/[0.08]">
                <div className="relative w-full sm:w-80">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    value={regSearchQuery}
                    onChange={(e) => setRegSearchQuery(e.target.value)}
                    placeholder="Cerca per nome, email o obiettivo..."
                    className="pl-8 text-xs h-8 bg-[#f7f6f3] dark:bg-[#141417] border-[#e5e3dc] dark:border-white/[0.08] rounded-md"
                  />
                  {regSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setRegSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#111113] dark:hover:text-[#f4f4f5]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setRegStatusFilter('all')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${regStatusFilter === 'all'
                        ? 'bg-[#111113] text-white dark:bg-[#f4f4f5] dark:text-[#0d0d0f]'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    Tutti ({courseRegistrations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegStatusFilter('pending')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${regStatusFilter === 'pending'
                        ? 'bg-amber-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    In Attesa ({courseRegistrations.filter(r => !r.approved && r.status !== 'approved').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegStatusFilter('approved')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${regStatusFilter === 'approved'
                        ? 'bg-emerald-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    Approvati ({courseRegistrations.filter(r => r.approved || r.status === 'approved').length})
                  </button>
                </div>
              </div>

              {/* Tabella Registrazioni */}
              <div className="bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f7f6f3] dark:bg-[#141417] border-b border-[#e5e3dc] dark:border-white/[0.08] text-zinc-500 dark:text-zinc-400 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider font-medium">
                      <tr>
                        <th className="py-2.5 px-4 min-w-[140px]">Nome</th>
                        <th className="py-2.5 px-4 min-w-[200px]">Email</th>
                        <th className="py-2.5 px-4 min-w-[160px]">Progresso / Lezione</th>
                        <th className="py-2.5 px-4 min-w-[160px]">Esperienza AI</th>
                        <th className="py-2.5 px-4 min-w-[200px]">Corsi / Obiettivo</th>
                        <th className="py-2.5 px-4 min-w-[160px]">Blocco</th>
                        <th className="py-2.5 px-4 min-w-[160px]">Aspettativa</th>
                        <th className="py-2.5 px-4 min-w-[180px]">Fonte / Referral</th>
                        <th className="py-2.5 px-4 min-w-[130px]">Data</th>
                        <th className="py-2.5 px-4 min-w-[140px] text-right">Stato</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e3dc] dark:divide-white/[0.08]">
                      {courseRegistrations
                        .filter((reg) => {
                          const isAppr = reg.approved === true || reg.status === 'approved'
                          if (regStatusFilter === 'pending' && isAppr) return false
                          if (regStatusFilter === 'approved' && !isAppr) return false

                          if (regSearchQuery.trim()) {
                            const q = regSearchQuery.toLowerCase()
                            const mName = reg.name.toLowerCase().includes(q)
                            const mEmail = reg.email.toLowerCase().includes(q)
                            const mObj = (reg.objective || '').toLowerCase().includes(q)
                            const mExp = (reg.ai_experience || '').toLowerCase().includes(q)
                            const mBlk = (reg.blocker || '').toLowerCase().includes(q)
                            const raw = (reg.raw_answers as any) || {}
                            const mCourses = (Array.isArray(raw.interested_courses) ? raw.interested_courses.join(' ') : '').toLowerCase().includes(q)
                            const mPhone = String(raw.phone || '').toLowerCase().includes(q)
                            const mRef = ((raw.referred_by || '') + ' ' + (raw.referral_source || raw.source || '')).toLowerCase().includes(q)
                            return mName || mEmail || mPhone || mObj || mCourses || mExp || mBlk || mRef
                          }
                          return true
                        })
                        .map((reg) => {
                          const isAppr = reg.approved === true || reg.status === 'approved'
                          const raw = (reg.raw_answers as any) || {}
                          const src = raw.referral_source || raw.source
                          const ref = raw.referred_by
                          return (
                            <tr key={reg.id} className="hover:bg-[#f7f6f3] dark:hover:bg-white/[0.03] transition-colors text-[#111113] dark:text-zinc-300">
                              <td className="py-3.5 px-4 font-semibold text-[#111113] dark:text-[#f4f4f5]">
                                {reg.name}
                              </td>

                              <td className="py-3.5 px-4 font-[family-name:var(--font-mono)] text-[#6366f1]">
                                <div className="flex items-center gap-1.5 group">
                                  <span className="truncate max-w-[180px]">{reg.email}</span>
                                  <button
                                    onClick={() => copyEmailToClipboard(reg.email, reg.id)}
                                    className="text-slate-500 hover:text-slate-300 transition-colors"
                                    title="Copia Email"
                                  >
                                    {copiedEmailKey === reg.id ? (
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                </div>
                                {raw.phone && (
                                  <a
                                    href={`tel:${String(raw.phone).replace(/\s+/g, '')}`}
                                    className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-[#475569] dark:text-zinc-400 hover:text-[#111113] dark:hover:text-zinc-200 transition-colors"
                                    title="Chiama Telefono / WhatsApp"
                                  >
                                    <Phone className="h-3 w-3 shrink-0" />
                                    <span className="truncate max-w-[180px]">{String(raw.phone)}</span>
                                  </a>
                                )}
                              </td>

                              <td className="py-3.5 px-4">
                                {(() => {
                                  const matchingStudent = registrations.find((s) =>
                                    (reg.access_code && s.code.toUpperCase() === reg.access_code.toUpperCase()) ||
                                    (s.studentEmail && reg.email && s.studentEmail.toLowerCase() === reg.email.toLowerCase()) ||
                                    (s.studentName && reg.name && s.studentName.toLowerCase() === reg.name.toLowerCase())
                                  )
                                  const targetCode = matchingStudent?.code || reg.access_code
                                  const progLessons = matchingStudent?.progress?.completed_lessons?.length || 0
                                  const progHours = matchingStudent?.progress?.total_hours || (progLessons * 0.8)

                                  if (targetCode) {
                                    return (
                                      <div className="flex flex-col gap-1 min-w-[145px]">
                                        <div className="flex items-center justify-between text-[10px] font-semibold text-slate-300">
                                          <span>{progHours ? `${Number(progHours).toFixed(1)}h` : '0h'} / 16h</span>
                                          <span className="text-indigo-400 font-bold">{progLessons}/20 lez</span>
                                        </div>
                                        <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden border border-slate-700">
                                          <div
                                            className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-1.5 rounded-full transition-all"
                                            style={{ width: `${Math.min(100, Math.round((progLessons / 20) * 100))}%` }}
                                          />
                                        </div>
                                        <select
                                          value={progLessons}
                                          onChange={(e) => handleSetStudentProgress(targetCode, Number(e.target.value), reg.email)}
                                          className="mt-0.5 text-[10px] py-0.5 px-1.5 font-medium rounded-md border border-slate-700 bg-slate-900 text-slate-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                          title="Imposta rapidamente le lezioni completate dal corsista"
                                        >
                                          <option value={0}>0/20 (Inizio)</option>
                                          {Array.from({ length: 20 }, (_, idx) => idx + 1).map((n) => (
                                            <option key={n} value={n}>
                                              {n === 20 ? '20/20 (Corso Completato)' : `${n}/20 (Riparte da Lez. ${n + 1})`}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                    )
                                  }

                                  return (
                                    <span className="text-[10px] font-semibold py-0.5 px-2 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                                      Da approvare
                                    </span>
                                  )
                                })()}
                              </td>

                              <td className="py-3.5 px-4 text-slate-300 truncate max-w-[160px]" title={reg.ai_experience || ''}>
                                {reg.ai_experience || '—'}
                              </td>

                              <td className="py-3.5 px-4 text-slate-300 max-w-[240px]" title={reg.objective || ''}>
                                {Array.isArray(raw.interested_courses) && raw.interested_courses.length > 0 ? (
                                  <div className="flex flex-col gap-1">
                                    <div className="flex flex-wrap gap-1">
                                      {raw.interested_courses.map((course: string) => (
                                        <span
                                          key={course}
                                          className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 whitespace-nowrap"
                                        >
                                          {course}
                                        </span>
                                      ))}
                                    </div>
                                    {reg.objective &&
                                      reg.objective !== raw.interested_courses.join(', ') && (
                                        <span className="text-[11px] text-slate-400 truncate max-w-[220px]">
                                          {reg.objective}
                                        </span>
                                      )}
                                  </div>
                                ) : (
                                  <span className="truncate block max-w-[170px]">{reg.objective || '—'}</span>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-slate-400 truncate max-w-[160px]" title={reg.blocker || ''}>
                                {reg.blocker || '—'}
                              </td>

                              <td className="py-3.5 px-4 text-slate-400 truncate max-w-[160px]" title={reg.expectation || ''}>
                                {reg.expectation || '—'}
                              </td>

                              <td className="py-3.5 px-4 text-slate-300">
                                {!src && !ref ? (
                                  <span className="text-slate-500">—</span>
                                ) : (
                                  <div className="flex flex-col gap-1 max-w-[170px]">
                                    {src && (
                                      <span className="text-[11px] font-semibold text-indigo-400 truncate" title={src}>
                                        {src}
                                      </span>
                                    )}
                                    {ref && (
                                      <span className="text-[10px] text-amber-300 font-mono bg-amber-950/40 border border-amber-800/60 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1 w-fit" title={ref}>
                                        👤 Da: {ref}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                                {new Date(reg.created_at).toLocaleString('it-IT', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </td>

                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {isAppr ? (
                                    <div className="flex items-center gap-2">
                                      <div className="flex flex-col items-end">
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-400 font-semibold text-[11px]">
                                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                          <span>Approvato</span>
                                        </div>
                                        {reg.approved_at && (
                                          <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                                            {new Date(reg.approved_at).toLocaleString('it-IT', {
                                              day: '2-digit',
                                              month: '2-digit',
                                              year: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                            })}
                                          </span>
                                        )}
                                        {reg.access_code && (
                                          <span className="text-[10px] text-indigo-400 font-mono">
                                            {reg.access_code}
                                          </span>
                                        )}
                                      </div>

                                      {(() => {
                                        const matchingStudent = registrations.find(s => s.code === reg.access_code || s.studentEmail === reg.email)
                                        if (matchingStudent && matchingStudent.accessTier !== 'ai-pro' && matchingStudent.accessTier !== 'both') {
                                          return (
                                            <Button
                                              size="sm"
                                              onClick={() => handleUpgradeStudent(matchingStudent, 'both')}
                                              className="bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] h-7 px-2 rounded-lg gap-1 shadow-xs shrink-0"
                                              title="Promuovi questo corsista ad AI Pro (Corso 2) senza reiscrizione"
                                            >
                                              <Sparkles className="h-3 w-3" />
                                              <span>Upgrade Pro</span>
                                            </Button>
                                          )
                                        }
                                        return null
                                      })()}
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <Button
                                        size="sm"
                                        disabled={isApprovingId === reg.id}
                                        onClick={() => handleApproveRegistration(reg, 'ai-start')}
                                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] h-7 px-2.5 rounded-lg gap-1 shadow-xs"
                                        title="Approva e invia accesso ad AI Start (Corso 1)"
                                      >
                                        {isApprovingId === reg.id ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="h-3 w-3" />
                                        )}
                                        <span>Approva Start</span>
                                      </Button>

                                      <Button
                                        size="sm"
                                        disabled={isApprovingId === reg.id}
                                        onClick={() => handleApproveRegistration(reg, 'ai-pro')}
                                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] h-7 px-2.5 rounded-lg gap-1 shadow-xs"
                                        title="Approva direttamente per AI Pro (Corso 2) senza reiscrizione"
                                      >
                                        <Sparkles className="h-3 w-3" />
                                        <span>Approva Pro</span>
                                      </Button>
                                    </div>
                                  )}

                                  <button
                                    onClick={() => handleDeleteRegistration(reg.id, reg.name)}
                                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                    title="Elimina richiesta (Cestina)"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                </div>

                {courseRegistrations.length === 0 && (
                  <div className="p-12 text-center text-slate-400 text-xs space-y-2">
                    <ClipboardList className="h-8 w-8 mx-auto text-slate-600" />
                    <p>Nessuna registrazione al momento. Tutte le richieste compilate dalla landing page compariranno qui.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TABELLA 2: STUDENTI ATTIVI ACCREDITATI */}
          {studentSubTab === 'active' && (
            <div className="space-y-4">
              {/* Barra Filtri Rapidi Corso 1 / Corso 2 e Ricerca */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#ffffff] dark:bg-[#111114] p-3 rounded-lg border border-[#e5e3dc] dark:border-white/[0.08]">
                <div className="relative w-full sm:w-80">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    value={activeSearchQuery}
                    onChange={(e) => setActiveSearchQuery(e.target.value)}
                    placeholder="Cerca studente per nome, email o codice..."
                    className="pl-8 text-xs h-8 bg-[#f7f6f3] dark:bg-[#141417] border-[#e5e3dc] dark:border-white/[0.08] rounded-md"
                  />
                  {activeSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setActiveSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-[#111113] dark:hover:text-[#f4f4f5]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setActiveTierFilter('all')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${activeTierFilter === 'all'
                        ? 'bg-[#111113] text-white dark:bg-[#f4f4f5] dark:text-[#0d0d0f]'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    Tutti ({registrations.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTierFilter('ai-start')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${activeTierFilter === 'ai-start'
                        ? 'bg-[#6366f1] text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    <span>Corso 1: AI Start</span>
                    <span className="px-1.5 py-0.2 bg-white/20 rounded text-[10px] font-[family-name:var(--font-mono)] font-semibold">
                      {registrations.filter(r => !r.accessTier || r.accessTier === 'ai-start' || r.code.startsWith('AI-START-') || (!r.code.startsWith('AI-PRO-') && !r.code.startsWith('AI-ALL-'))).length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTierFilter('ai-pro')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${activeTierFilter === 'ai-pro'
                        ? 'bg-[#6366f1] text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    <span>Corso 2: AI Pro (Agenti)</span>
                    <span className="px-1.5 py-0.2 bg-white/20 rounded text-[10px] font-[family-name:var(--font-mono)] font-semibold">
                      {registrations.filter(r => r.accessTier === 'ai-pro' || r.code.startsWith('AI-PRO-')).length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTierFilter('both')}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${activeTierFilter === 'both'
                        ? 'bg-amber-600 text-white'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-[#f7f6f3] dark:hover:bg-white/[0.04]'
                      }`}
                  >
                    <span>Bundle Completo</span>
                    <span className="px-1.5 py-0.2 bg-white/20 rounded text-[10px] font-[family-name:var(--font-mono)] font-semibold">
                      {registrations.filter(r => r.accessTier === 'both' || r.code.startsWith('AI-ALL-')).length}
                    </span>
                  </button>
                </div>
              </div>

              <div className="bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f7f6f3] dark:bg-[#141417] border-b border-[#e5e3dc] dark:border-white/[0.08] text-zinc-500 dark:text-zinc-400 font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-wider">
                      <tr>
                        <th className="py-2.5 px-4">Codice Accesso</th>
                        <th className="py-2.5 px-4">Nome Studente</th>
                        <th className="py-2.5 px-4">Email</th>
                        <th className="py-2.5 px-4">Corso Formativo</th>
                        <th className="py-2.5 px-4">Progresso Ore / Lezioni</th>
                        <th className="py-2.5 px-4">Esame Finale</th>
                        <th className="py-2.5 px-4">Stato Iscrizione</th>
                        <th className="py-2.5 px-4 text-right">Azioni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e3dc] dark:divide-white/[0.08]">
                      {registrations
                        .filter((reg) => {
                          // Filtro di ricerca
                          if (activeSearchQuery.trim()) {
                            const q = activeSearchQuery.toLowerCase()
                            const matchesName = reg.studentName.toLowerCase().includes(q)
                            const matchesEmail = reg.studentEmail.toLowerCase().includes(q)
                            const matchesCode = reg.code.toLowerCase().includes(q)
                            if (!matchesName && !matchesEmail && !matchesCode) return false
                          }
                          // Filtro per Corso
                          const isPro = reg.accessTier === 'ai-pro' || reg.code.startsWith('AI-PRO-')
                          const isBoth = reg.accessTier === 'both' || reg.code.startsWith('AI-ALL-')
                          const isStart = !isPro && !isBoth

                          if (activeTierFilter === 'ai-start') return isStart
                          if (activeTierFilter === 'ai-pro') return isPro
                          if (activeTierFilter === 'both') return isBoth
                          return true
                        })
                        .map((reg) => (
                          <tr key={reg.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              {reg.code}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                              {reg.studentName}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-mono">
                              {reg.studentEmail}
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                              <div className="flex flex-col gap-1">
                                <span>{reg.courseTitle}</span>
                                <div className="flex items-center gap-1.5">
                                  {reg.accessTier === 'both' ? (
                                    <Badge variant="purple" className="text-[8px] font-mono">🌟 FULL ACCESS (BASE + PRO)</Badge>
                                  ) : reg.accessTier === 'ai-pro' ? (
                                    <Badge variant="purple" className="text-[8px] font-mono">🚀 SOLO AI PRO</Badge>
                                  ) : (
                                    <Badge variant="info" className="text-[8px] font-mono">📘 SOLO AI START</Badge>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-col gap-1.5 min-w-[150px]">
                                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                                  <span>{reg.progress?.total_hours ? `${Number(reg.progress.total_hours).toFixed(1)}h / 16h` : '0h / 16h'}</span>
                                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">{reg.progress?.completed_lessons?.length || 0}/20 lez</span>
                                </div>
                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden border border-slate-200 dark:border-slate-700">
                                  <div
                                    className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-1.5 rounded-full transition-all"
                                    style={{ width: `${Math.min(100, Math.round(((reg.progress?.completed_lessons?.length || 0) / 20) * 100))}%` }}
                                  />
                                </div>
                                <select
                                  value={reg.progress?.completed_lessons?.length || 0}
                                  onChange={(e) => handleSetStudentProgress(reg.code, Number(e.target.value), reg.studentEmail)}
                                  className="mt-0.5 text-[10px] py-0.5 px-1.5 font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                  title="Imposta rapidamente le lezioni completate dal corsista"
                                >
                                  <option value={0}>0/20 (Inizio)</option>
                                  {Array.from({ length: 20 }, (_, idx) => idx + 1).map((n) => (
                                    <option key={n} value={n}>
                                      {n === 20 ? '20/20 (Corso Completato)' : `${n}/20 (Riparte da Lez. ${n + 1})`}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => handleToggleExamUnlock(reg.code, Boolean(reg.progress?.is_exam_unlocked))}
                                className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase transition-all flex items-center gap-1 border cursor-pointer ${
                                  reg.progress?.is_exam_unlocked
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                                }`}
                                title="Clicca per sbloccare o bloccare l'accesso all'esame finale ATOMA"
                              >
                                {reg.progress?.is_exam_unlocked ? '🔓 Sbloccato' : '🔒 Bloccato'}
                              </button>
                            </td>
                            <td className="py-3.5 px-4">
                              <Badge
                                variant={
                                  reg.status === 'completed'
                                    ? 'success'
                                    : reg.status === 'in_progress'
                                      ? 'warning'
                                      : 'info'
                                }
                                className="text-[9px] uppercase"
                              >
                                {reg.status === 'in_progress' ? 'In Corso' : reg.status === 'completed' ? 'Completato' : 'Iscritto'}
                              </Badge>
                            </td>
                            <td className="py-3.5 px-4 text-right flex items-center justify-end gap-1">
                              {reg.accessTier !== 'ai-pro' && reg.accessTier !== 'both' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleUpgradeStudent(reg, 'both')}
                                  className="text-xs text-purple-600 hover:text-purple-700 dark:text-purple-400 gap-1 h-7 font-semibold"
                                  title="Promuovi questo studente anche a Corso 2 (AI Pro) senza reiscrizione"
                                >
                                  <Sparkles className="h-3.5 w-3.5" />
                                  Upgrade Pro
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenCertificate(reg.studentName, reg.code)}
                                className="text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 gap-1 h-7 font-semibold"
                              >
                                <Award className="h-3.5 w-3.5" />
                                Attestato
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  sendSharedEmail({
                                    to: reg.studentEmail,
                                    subject: `Il tuo Codice di Accesso al Corso: ${reg.code}`,
                                    body: `Gentile ${reg.studentName},\n\nti ricordiamo che il tuo CODICE DI ACCESSO UNIVOCO per le 20 lezioni video è: ${reg.code}.\n\nCordiali saluti,\nTeam Aiutiamoci Cloud`,
                                  })
                                  alert(`Inviato promemoria codice ${reg.code} via Resend a ${reg.studentEmail}!`)
                                }}
                                className="text-xs text-indigo-600 hover:text-indigo-800 dark:hover:text-indigo-300 gap-1 h-7"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Invia Mail
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteStudent(reg.id, reg.studentName, reg.code)}
                                className="h-7 w-7 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                                title="Elimina Studente e Codice"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TABELLA 3: ISCRITTI UFFICIALI CORSO 2 (AI PRO) */}
          {studentSubTab === 'pro_students' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#ffffff] dark:bg-[#111114] p-3 rounded-lg border border-[#e5e3dc] dark:border-white/[0.08]">
                <div className="relative w-full sm:w-80">
                  <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <Input
                    value={activeSearchQuery}
                    onChange={(e) => setActiveSearchQuery(e.target.value)}
                    placeholder="Cerca studente Pro per nome o email..."
                    className="pl-8 text-xs h-8 bg-[#f7f6f3] dark:bg-[#141417] border-[#e5e3dc] dark:border-white/[0.08] rounded-md"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Totale Iscritti Corso 2:{' '}
                    <strong className="text-[#6366f1] font-[family-name:var(--font-mono)]">
                      {registrations.filter((r) => r.accessTier === 'ai-pro' || r.accessTier === 'both').length}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f7f6f3] dark:bg-[#141417] text-zinc-500 dark:text-zinc-400 font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-wider border-b border-[#e5e3dc] dark:border-white/[0.08]">
                      <tr>
                        <th className="py-2.5 px-4">Codice Univoco</th>
                        <th className="py-2.5 px-4">Nome Studente</th>
                        <th className="py-2.5 px-4">Email</th>
                        <th className="py-2.5 px-4">Livello d&apos;Accesso</th>
                        <th className="py-2.5 px-4">Progresso Ore / Moduli</th>
                        <th className="py-2.5 px-4">Esame Finale</th>
                        <th className="py-2.5 px-4">Stato</th>
                        <th className="py-2.5 px-4 text-right">Azioni</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e3dc] dark:divide-white/[0.08]">
                      {registrations
                        .filter((r) => r.accessTier === 'ai-pro' || r.accessTier === 'both')
                        .filter((r) => {
                          if (!activeSearchQuery) return true
                          const q = activeSearchQuery.toLowerCase()
                          return r.studentName.toLowerCase().includes(q) || r.studentEmail.toLowerCase().includes(q) || r.code.toLowerCase().includes(q)
                        })
                        .map((reg) => (
                          <tr key={reg.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-3.5 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                              {reg.code}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                              {reg.studentName}
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-mono">
                              {reg.studentEmail}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5">
                                {reg.accessTier === 'both' ? (
                                  <Badge variant="purple" className="text-[9px] font-mono">🌟 FULL ACCESS (BASE + PRO)</Badge>
                                ) : (
                                  <Badge variant="purple" className="text-[9px] font-mono">🚀 SOLO AI PRO</Badge>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-col gap-1.5 min-w-[150px]">
                                <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                                  <span>{reg.progress?.total_hours ? `${Number(reg.progress.total_hours).toFixed(1)}h / 16h` : '0h / 16h'}</span>
                                  <span className="text-purple-600 dark:text-purple-400 font-bold">{reg.progress?.completed_lessons?.length || 0}/20 lez</span>
                                </div>
                                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden border border-slate-200 dark:border-slate-700">
                                  <div
                                    className="bg-gradient-to-r from-purple-500 to-indigo-500 h-1.5 rounded-full transition-all"
                                    style={{ width: `${Math.min(100, Math.round(((reg.progress?.completed_lessons?.length || 0) / 20) * 100))}%` }}
                                  />
                                </div>
                                <select
                                  value={reg.progress?.completed_lessons?.length || 0}
                                  onChange={(e) => handleSetStudentProgress(reg.code, Number(e.target.value), reg.studentEmail)}
                                  className="mt-0.5 text-[10px] py-0.5 px-1.5 font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-1 focus:ring-purple-500"
                                  title="Imposta rapidamente le lezioni completate dal corsista AI Pro"
                                >
                                  <option value={0}>0/20 (Inizio)</option>
                                  {Array.from({ length: 20 }, (_, idx) => idx + 1).map((n) => (
                                    <option key={n} value={n}>
                                      {n === 20 ? '20/20 (Corso Completato)' : `${n}/20 (Riparte da Lez. ${n + 1})`}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                onClick={() => handleToggleExamUnlock(reg.code, Boolean(reg.progress?.is_exam_unlocked))}
                                className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase transition-all flex items-center gap-1 border cursor-pointer ${
                                  reg.progress?.is_exam_unlocked
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                    : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                                }`}
                                title="Clicca per sbloccare o bloccare l'accesso all'esame finale ATOMA"
                              >
                                {reg.progress?.is_exam_unlocked ? '🔓 Sbloccato' : '🔒 Bloccato'}
                              </button>
                            </td>
                            <td className="py-3.5 px-4">
                              <Badge variant="success" className="text-[9px] uppercase">
                                Iscritto Ufficiale
                              </Badge>
                            </td>
                            <td className="py-3.5 px-4 text-right flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  sendSharedEmail({
                                    to: reg.studentEmail,
                                    subject: `Accesso Ufficiale AI Pro (Corso 2) - Codice: ${reg.code}`,
                                    body: `Gentile ${reg.studentName},\n\nti confermiamo che il tuo accesso al CORSO 2 (AI Pro - Automazioni & Agenti AI) è ATTIVO!\n\nIl tuo codice di accesso univoco è: ${reg.code}.\n\nAccedi alla piattaforma su https://piattaforma.aiutiamoci.cloud/corsi e inserisci il codice per sbloccare tutti i moduli avanzati.\n\nCordiali saluti,\nTeam Aiutiamoci Cloud`,
                                  })
                                  alert(`Inviata email con codice AI Pro a ${reg.studentEmail}!`)
                                }}
                                className="text-xs text-indigo-600 hover:text-indigo-800 dark:hover:text-indigo-300 gap-1 h-7"
                              >
                                <Mail className="h-3.5 w-3.5" />
                                Invia Mail
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleDeleteStudent(reg.id, reg.studentName, reg.code)}
                                className="h-7 w-7 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                                title="Elimina Studente e Codice"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {registrations.filter((r) => r.accessTier === 'ai-pro' || r.accessTier === 'both').length === 0 && (
                  <div className="p-10 text-center text-slate-400 text-xs space-y-2">
                    <Sparkles className="h-8 w-8 mx-auto text-indigo-400 opacity-60" />
                    <p className="font-semibold text-slate-300">Nessuno studente iscritto a Corso 2 al momento.</p>
                    <p className="text-slate-500">Puoi approvare le registrazioni come AI Pro o fare l'upgrade immediato dagli studenti di Corso 1.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TABELLA 4: LISTA D'ATTESA AI PRO */}
          {studentSubTab === 'waitlist' && (
            <div className="bg-[#ffffff] dark:bg-[#111114] rounded-lg border border-[#e5e3dc] dark:border-white/[0.08] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e3dc] dark:border-white/[0.08] bg-[#f7f6f3] dark:bg-[#141417]">
                <h4 className="font-[family-name:var(--font-mono)] font-medium text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#6366f1]" />
                  Leads Iscritti alla Lista d&apos;Attesa (Landing Page)
                </h4>
                <Button size="sm" variant="outline" onClick={loadWaitlistLeads} className="text-xs h-8 border-[#e5e3dc] dark:border-white/[0.08] bg-[#ffffff] dark:bg-[#111114]">
                  Aggiorna Lista
                </Button>
              </div>

              {waitlistLeads.length === 0 ? (
                <div className="p-10 text-center text-zinc-500 dark:text-zinc-400 text-xs">
                  Nessun contatto registrato in lista d&apos;attesa al momento.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#f7f6f3] dark:bg-[#141417] border-b border-[#e5e3dc] dark:border-white/[0.08] text-zinc-500 dark:text-zinc-400 font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-wider">
                      <tr>
                        <th className="py-2.5 px-4">Email</th>
                        <th className="py-2.5 px-4">Nome</th>
                        <th className="py-2.5 px-4">Corso Richiesto</th>
                        <th className="py-2.5 px-4">Data Iscrizione</th>
                        <th className="py-2.5 px-4">Stato</th>
                        <th className="py-2.5 px-4 text-right">Azioni Rapide</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e5e3dc] dark:divide-white/[0.08]">
                      {waitlistLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                            {lead.email}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                            {lead.name || '—'}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-purple-600 dark:text-purple-400">
                            {lead.course_interest}
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                            {new Date(lead.created_at).toLocaleString('it-IT')}
                          </td>
                          <td className="py-3.5 px-4">
                            {lead.converted_to_student ? (
                              <Badge variant="success" className="text-[9px] uppercase font-mono">
                                Sbloccato / Studente
                              </Badge>
                            ) : (
                              <Badge variant="warning" className="text-[9px] uppercase font-mono">
                                ⏳ In Attesa
                              </Badge>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {!lead.converted_to_student ? (
                              <Button
                                size="sm"
                                disabled={isConvertingLeadId === lead.id}
                                onClick={() => handleConvertLead(lead)}
                                className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] h-7 px-3 rounded-lg gap-1.5 shadow-xs"
                              >
                                {isConvertingLeadId === lead.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3 w-3" />
                                )}
                                <span>Converti in Corsista AI Pro</span>
                              </Button>
                            ) : (
                              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                                Già Abilitato ✓
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SUBTAB 5: AZIENDE & STANZE PRIVATE B2B */}
          {studentSubTab === 'b2b_cohorts' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-lg bg-[#ffffff] dark:bg-[#111114] border border-[#e5e3dc] dark:border-white/[0.08]">
                <div>
                  <h4 className="font-semibold text-sm text-[#111113] dark:text-[#f4f4f5] flex items-center gap-2 font-[family-name:var(--font-jakarta)]">
                    <Building2 className="h-4 w-4 text-emerald-500" />
                    <span>Stanze Aziendali B2B & Corsi Personalizzati</span>
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Crea ambienti privati isolati per aziende clienti, genera codici di accesso riservati e carica video/lezioni su misura.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    setCohortNameInput('')
                    setCohortPrefixInput('')
                    setCohortTrackInput('ai-start')
                    setCohortWelcomeInput('')
                    setCohortContactNameInput('')
                    setCohortContactEmailInput('')
                    setIsCreateCohortModalOpen(true)
                  }}
                  className="bg-[#111113] hover:bg-[#111113]/90 text-white dark:bg-[#f4f4f5] dark:hover:bg-[#f4f4f5]/90 dark:text-[#0d0d0f] font-medium text-xs h-9 px-3.5 rounded-md gap-1.5 shrink-0 cursor-pointer"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Nuova Stanza Aziendale</span>
                </Button>
              </div>

              {loadingCohorts ? (
                <div className="p-12 text-center text-zinc-500 dark:text-zinc-400 text-xs flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-[#6366f1]" />
                  <span>Caricamento aziende e stanze private...</span>
                </div>
              ) : corporateCohorts.length === 0 ? (
                <div className="p-12 text-center rounded-lg border border-dashed border-[#e5e3dc] dark:border-white/[0.12] bg-[#ffffff] dark:bg-[#111114] space-y-3">
                  <div className="h-11 w-11 rounded-md border border-[#e5e3dc] dark:border-white/[0.08] bg-[#f7f6f3] dark:bg-[#141417] text-emerald-500 flex items-center justify-center mx-auto">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <h4 className="font-semibold text-sm text-[#111113] dark:text-[#f4f4f5] font-[family-name:var(--font-jakarta)]">
                    Nessuna Azienda Configurata
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
                    Clicca su &quot;Nuova Stanza Aziendale&quot; per creare la prima edizione privata riservata a una PMI cliente.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {corporateCohorts.map((cohort) => (
                    <div
                      key={cohort.id}
                      className="p-5 rounded-lg bg-[#ffffff] dark:bg-[#111114] border border-[#e5e3dc] dark:border-white/[0.08] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <Badge className="bg-emerald-600 text-white text-[9px] font-mono px-1.5 py-0">
                                {cohort.company_code_prefix}
                              </Badge>
                              <Badge variant="outline" className="text-[9px] font-mono">
                                {cohort.base_track === 'ai-start'
                                  ? 'Corso Base'
                                  : cohort.base_track === 'ai-pro'
                                  ? 'Corso Pro'
                                  : cohort.base_track === 'both'
                                  ? 'Full (Base+Pro)'
                                  : 'Solo Custom'}
                              </Badge>
                            </div>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-1">
                              {cohort.company_name}
                            </h4>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">
                            {cohort.student_count || 0} dipendenti
                          </span>
                        </div>

                        {cohort.custom_welcome_message && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 italic line-clamp-2">
                            "{cohort.custom_welcome_message}"
                          </p>
                        )}

                        <div className="text-[11px] text-slate-500 space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                          {cohort.contact_person_name && (
                            <div>Referente: <strong className="text-slate-700 dark:text-slate-300">{cohort.contact_person_name}</strong></div>
                          )}
                          <div>Video/Lezioni Esclusive: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{cohort.custom_lesson_count || 0}</strong></div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setGenCodesCohort(cohort)
                            setGenCodesQtyInput(10)
                            setGenCodesTierInput(cohort.base_track === 'ai-pro' ? 'ai-pro' : cohort.base_track === 'both' ? 'both' : 'ai-start')
                            setIsGenerateCodesModalOpen(true)
                          }}
                          className="text-[11px] h-8 gap-1 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold"
                        >
                          <Key className="h-3 w-3 text-emerald-600" />
                          <span>+ Codici B2B</span>
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedCohortForManage(cohort)
                            setCustomLessonTitleInput('')
                            setCustomLessonInstructorInput('Team Aiutiamoci')
                            setCustomLessonVideoUrlInput('')
                            setCustomLessonDurationInput('15:00')
                            setCustomLessonDescInput('')
                            setCustomLessonPdfInput('')
                            setIsAddCustomLessonModalOpen(true)
                          }}
                          className="text-[11px] h-8 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                        >
                          <VideoIcon className="h-3 w-3" />
                          <span>+ Video Custom</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: NUOVA STANZA AZIENDALE B2B */}
      {isCreateCohortModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <span>🏢</span>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Crea Nuova Stanza Aziendale B2B</h3>
              </div>
              <button onClick={() => setIsCreateCohortModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                const res = await createCorporateCohortAction({
                  companyName: cohortNameInput,
                  codePrefix: cohortPrefixInput,
                  baseTrack: cohortTrackInput,
                  customWelcomeMessage: cohortWelcomeInput,
                  contactPersonName: cohortContactNameInput,
                  contactPersonEmail: cohortContactEmailInput,
                })
                if (res.success) {
                  alert(`✅ Stanza Aziendale creata per "${cohortNameInput}"!`)
                  setIsCreateCohortModalOpen(false)
                  const list = await getCorporateCohortsAction()
                  if (list.success && list.data) setCorporateCohorts(list.data)
                } else {
                  alert(`⚠️ Errore: ${res.error}`)
                }
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Nome Azienda Cliente *</label>
                  <Input
                    required
                    value={cohortNameInput}
                    onChange={(e) => setCohortNameInput(e.target.value)}
                    placeholder="Es. Studio Rossi & Partner"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Prefisso Codici (univoco) *</label>
                  <Input
                    required
                    value={cohortPrefixInput}
                    onChange={(e) => setCohortPrefixInput(e.target.value.toUpperCase())}
                    placeholder="Es. ROSSI"
                    className="font-mono uppercase dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Percorso Formativo Abilitato *</label>
                <select
                  value={cohortTrackInput}
                  onChange={(e) => setCohortTrackInput(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ai-start">Corso Base AI Start (20 Moduli Base nella loro Stanza Privata)</option>
                  <option value="ai-pro">Corso Avanzato AI Pro (Agenti & Automazioni)</option>
                  <option value="both">Bundle Completo (Tutti i Moduli Base + Pro)</option>
                  <option value="custom_only">Solo Moduli Personalizzati B2B (No programma standard)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Messaggio di Benvenuto Personalizzato</label>
                <Input
                  value={cohortWelcomeInput}
                  onChange={(e) => setCohortWelcomeInput(e.target.value)}
                  placeholder="Es. Benvenuti al programma AI Transformation 2026 di Studio Rossi!"
                  className="dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Nome Referente HR / Direttore</label>
                  <Input
                    value={cohortContactNameInput}
                    onChange={(e) => setCohortContactNameInput(e.target.value)}
                    placeholder="Es. Dott. Mario Rossi"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Email Referente</label>
                  <Input
                    type="email"
                    value={cohortContactEmailInput}
                    onChange={(e) => setCohortContactEmailInput(e.target.value)}
                    placeholder="mario.rossi@studiorossi.it"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateCohortModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  Crea Stanza Privata
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: GENERA CODICI DI ACCESSO B2B PER L'AZIENDA */}
      {isGenerateCodesModalOpen && genCodesCohort && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Genera Codici B2B: {genCodesCohort.company_name}
                </h3>
              </div>
              <button onClick={() => setIsGenerateCodesModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                setIsGeneratingB2bCodes(true)
                const res = await generateCorporateStudentCodesAction({
                  cohortId: genCodesCohort.id,
                  companyPrefix: genCodesCohort.company_code_prefix,
                  companyName: genCodesCohort.company_name,
                  quantity: genCodesQtyInput,
                  tier: genCodesTierInput,
                })
                setIsGeneratingB2bCodes(false)
                if (res.success && res.generatedCodes) {
                  alert(`🎉 Generati ${res.generatedCodes.length} codici di accesso per ${genCodesCohort.company_name}!\n\nEsempi:\n${res.generatedCodes.slice(0, 3).join('\n')}...`)
                  setIsGenerateCodesModalOpen(false)
                  loadStudentCodes()
                  const list = await getCorporateCohortsAction()
                  if (list.success && list.data) setCorporateCohorts(list.data)
                } else {
                  alert(`⚠️ Errore: ${res.error}`)
                }
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Numero di Posti / Codici da Generare *</label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={genCodesQtyInput}
                  onChange={(e) => setGenCodesQtyInput(parseInt(e.target.value) || 1)}
                  className="font-bold dark:bg-slate-800 dark:border-slate-700"
                />
                <p className="text-[11px] text-slate-400">
                  I codici avranno il formato: <code className="font-bold text-emerald-600">AI-{genCodesCohort.company_code_prefix}-XXXX</code>
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Tier di Accesso *</label>
                <select
                  value={genCodesTierInput}
                  onChange={(e) => setGenCodesTierInput(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ai-start">Corso Base (AI Start)</option>
                  <option value="ai-pro">Corso Pro (AI Pro)</option>
                  <option value="both">Tutti i Corsi (Base + Pro)</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsGenerateCodesModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" disabled={isGeneratingB2bCodes} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5">
                  {isGeneratingB2bCodes ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Key className="h-3.5 w-3.5" />}
                  <span>Genera {genCodesQtyInput} Codici</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: AGGIUNGI VIDEO / LEZIONE PERSONALIZZATA PER L'AZIENDA */}
      {isAddCustomLessonModalOpen && selectedCohortForManage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <VideoIcon className="h-4 w-4 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Aggiungi Video Custom: {selectedCohortForManage.company_name}
                </h3>
              </div>
              <button onClick={() => setIsAddCustomLessonModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault()
                setIsSavingCustomLesson(true)
                const res = await saveCorporateCustomLessonAction({
                  cohortId: selectedCohortForManage.id,
                  title: customLessonTitleInput,
                  instructorName: customLessonInstructorInput,
                  videoUrl: customLessonVideoUrlInput,
                  duration: customLessonDurationInput,
                  description: customLessonDescInput,
                  resourcesPdfUrl: customLessonPdfInput,
                })
                setIsSavingCustomLesson(false)
                if (res.success) {
                  alert(`✅ Video personalizzato "${customLessonTitleInput}" aggiunto con successo per ${selectedCohortForManage.company_name}!`)
                  setIsAddCustomLessonModalOpen(false)
                  const list = await getCorporateCohortsAction()
                  if (list.success && list.data) setCorporateCohorts(list.data)
                } else {
                  alert(`⚠️ Errore: ${res.error}`)
                }
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Titolo Lezione / Video Personalizzato *</label>
                <Input
                  required
                  value={customLessonTitleInput}
                  onChange={(e) => setCustomLessonTitleInput(e.target.value)}
                  placeholder="Es. Automazione Pratica su CRM Interno Rossi SpA"
                  className="dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Docente / Relatore *</label>
                  <Input
                    required
                    value={customLessonInstructorInput}
                    onChange={(e) => setCustomLessonInstructorInput(e.target.value)}
                    placeholder="Es. Marco & Lorenzo oppure Docente Esterno: Ing. Neri"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Durata Stimata</label>
                  <Input
                    value={customLessonDurationInput}
                    onChange={(e) => setCustomLessonDurationInput(e.target.value)}
                    placeholder="18:30"
                    className="font-mono dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Link Video (MP4 / YouTube Unlisted / Vimeo / Loom) *</label>
                <Input
                  required
                  type="url"
                  value={customLessonVideoUrlInput}
                  onChange={(e) => setCustomLessonVideoUrlInput(e.target.value)}
                  placeholder="https://..."
                  className="font-mono text-emerald-600 dark:text-emerald-400 dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Descrizione o Obiettivi</label>
                <Input
                  value={customLessonDescInput}
                  onChange={(e) => setCustomLessonDescInput(e.target.value)}
                  placeholder="Sintesi della lezione e indicazioni operative..."
                  className="dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Link Dispensa / Slide PDF (opzionale)</label>
                <Input
                  type="url"
                  value={customLessonPdfInput}
                  onChange={(e) => setCustomLessonPdfInput(e.target.value)}
                  placeholder="https://... oppure /dispense/..."
                  className="font-mono dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsAddCustomLessonModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" disabled={isSavingCustomLesson} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
                  {isSavingCustomLesson ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Salva Lezione B2B'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Aggiungi Video Bonus, News & Tutorial */}
      {isAddBonusVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Aggiungi Video Bonus / Tutorial</h3>
              </div>
              <button onClick={() => setIsAddBonusVideoModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBonusVideo} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Titolo Video *</label>
                <Input
                  required
                  value={bonusTitleInput}
                  onChange={(e) => setBonusTitleInput(e.target.value)}
                  placeholder="Es. Novità DeepSeek R1 & Tecniche di Prompting"
                  className="dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Categoria *</label>
                  <select
                    value={bonusCategoryInput}
                    onChange={(e) => setBonusCategoryInput(e.target.value as any)}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="News">News & Novità</option>
                    <option value="Tutorial">Tutorial Pratico</option>
                    <option value="Approfondimento">Approfondimento</option>
                    <option value="Tool AI">Nuovo Tool AI</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Durata stimata</label>
                  <Input
                    value={bonusDurationInput}
                    onChange={(e) => setBonusDurationInput(e.target.value)}
                    placeholder="Es. 15:30"
                    className="dark:bg-slate-800 dark:border-slate-700 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Link Video (MP4 / Stream / URL) *</label>
                <Input
                  required
                  value={bonusUrlInput}
                  onChange={(e) => setBonusUrlInput(e.target.value)}
                  placeholder="https://www.malaradio.com/CorsoAI/...mp4"
                  className="font-mono text-[11px] dark:bg-slate-800 dark:border-slate-700"
                />
                <span className="text-[10px] text-slate-400">Basta inserire il link diretto al video: il player integrato lo riprodurrà all'istante.</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Data Pubblicazione</label>
                  <Input
                    value={bonusDateInput}
                    onChange={(e) => setBonusDateInput(e.target.value)}
                    placeholder="Es. 10/09/2026"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Link Risorse Collegate (opzionale)</label>
                  <Input
                    value={bonusResUrlInput}
                    onChange={(e) => setBonusResUrlInput(e.target.value)}
                    placeholder="https://..."
                    className="font-mono text-[11px] dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Descrizione sintetica (opzionale)</label>
                <textarea
                  value={bonusDescInput}
                  onChange={(e) => setBonusDescInput(e.target.value)}
                  placeholder="Breve spiegazione di cosa mostra il tutorial o la novità..."
                  rows={2}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button type="button" variant="outline" onClick={() => setIsAddBonusVideoModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
                  <Save className="h-4 w-4" />
                  Pubblica Video Bonus
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Aggiungi Registrazione Zoom */}
      {isAddZoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <VideoIcon className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Aggiungi Registrazione Zoom</h3>
              </div>
              <button onClick={() => setIsAddZoomModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveZoomRecording} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Titolo *</label>
                  <Input
                    required
                    value={zoomTitleInput}
                    onChange={(e) => setZoomTitleInput(e.target.value)}
                    placeholder="Es. Lezione 15 e 16"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Data registrazione</label>
                  <Input
                    value={zoomDateInput}
                    onChange={(e) => setZoomDateInput(e.target.value)}
                    placeholder="Es. 16/06/2026"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Link registrazione *</label>
                <Input
                  required
                  value={zoomUrlInput}
                  onChange={(e) => setZoomUrlInput(e.target.value)}
                  placeholder="https://www.malaradio.com/CorsoAI/RegistrazioniZoom/Zoom8/..."
                  className="font-mono text-[11px] dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Descrizione</label>
                <textarea
                  value={zoomDescInput}
                  onChange={(e) => setZoomDescInput(e.target.value)}
                  placeholder="Descrizione sintetica degli argomenti trattati nella registrazione..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsAddZoomModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
                  <Save className="h-4 w-4" />
                  Salva Registrazione
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Aggiungi Registrazione Meet */}
      {isAddMeetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <VideoIcon className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Aggiungi Registrazione Meet (Certificazione)</h3>
              </div>
              <button onClick={() => setIsAddMeetModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMeetRecording} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Titolo *</label>
                  <Input
                    required
                    value={meetTitleInput}
                    onChange={(e) => setMeetTitleInput(e.target.value)}
                    placeholder="Es. Sessione Live Meet #1"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Data registrazione</label>
                  <Input
                    value={meetDateInput}
                    onChange={(e) => setMeetDateInput(e.target.value)}
                    placeholder="Es. 10/11/2026"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Link registrazione *</label>
                <Input
                  required
                  value={meetUrlInput}
                  onChange={(e) => setMeetUrlInput(e.target.value)}
                  placeholder="https://aiutiamoci.cloud/videos/..."
                  className="font-mono text-[11px] dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Descrizione</label>
                <textarea
                  value={meetDescInput}
                  onChange={(e) => setMeetDescInput(e.target.value)}
                  placeholder="Descrizione sintetica degli argomenti trattati nella sessione Meet..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  rows={3}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsAddMeetModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2">
                  <Save className="h-4 w-4" />
                  Salva Registrazione Meet
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Aggiungi Risorsa / Manuale PDF */}
      {isAddResourceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {editingResourceId ? 'Modifica Risorsa o Manuale' : 'Aggiungi Nuova Risorsa o Manuale'}
                </h3>
              </div>
              <button onClick={() => setIsAddResourceModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveResource} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Titolo Documento *</label>
                  <Input
                    required
                    value={resTitleInput}
                    onChange={(e) => setResTitleInput(e.target.value)}
                    placeholder="Es. Manuale Prompting Avanzato"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Categoria</label>
                  <select
                    value={resCategoryInput}
                    onChange={(e) => setResCategoryInput(e.target.value)}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Manuali">Manuali</option>
                    <option value="Cheatsheet">Cheatsheet</option>
                    <option value="Template">Template</option>
                    <option value="Risorse Bonus">Risorse Bonus</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Link URL del File PDF / Documento *</label>
                <Input
                  required
                  value={resUrlInput}
                  onChange={(e) => setResUrlInput(e.target.value)}
                  placeholder="https://www.malaradio.com/CorsoAI/Risorse/Manuale.pdf"
                  className="font-mono text-[11px] dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Dimensione indicativa</label>
                  <Input
                    value={resSizeInput}
                    onChange={(e) => setResSizeInput(e.target.value)}
                    placeholder="Es. 2.5 MB"
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Descrizione</label>
                  <Input
                    value={resDescInput}
                    onChange={(e) => setResDescInput(e.target.value)}
                    placeholder="Sintetica descrizione del contenuto..."
                    className="dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsAddResourceModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
                  <Save className="h-4 w-4" />
                  Salva Risorsa
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Iscrizione Studente */}
      {isEnrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Iscrivi Nuovo Studente</h3>
              </div>
              <button onClick={() => setIsEnrollModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEnrollStudent} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Nome e Cognome *</label>
                <Input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Es. Giuseppe Rossi"
                  className="dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Email *</label>
                <Input
                  required
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="Es. g.rossi@azienda.it"
                  className="font-mono dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Livello di Accesso Abilitato</label>
                <select
                  value={enrollAccessTier}
                  onChange={(e) => setEnrollAccessTier(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  <option value="ai-start">📘 Solo Corso Base (AI Start - 20 Lezioni)</option>
                  <option value="ai-pro">🚀 Solo Corso Avanzato (AI Pro - Automazioni & Agenti)</option>
                  <option value="both">🌟 Pacchetto Completo (AI Start + AI Pro)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsEnrollModalOpen(false)}>
                  Annulla
                </Button>
                <Button
                  type="submit"
                  disabled={isRegistering}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2"
                >
                  {isRegistering ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {isRegistering ? 'Registrazione...' : 'Iscrivi & Genera Codice'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Modifica Titolo & Video Link */}
      {isEditVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Edit className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">Modifica Video Link — Lezione {activeLesson.id}</h3>
              </div>
              <button onClick={() => setIsEditVideoModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!customVideoUrlInput.trim()) return
                const updatedLessons = lessons.map((l) =>
                  l.id === activeLesson.id ? { ...l, videoUrl: customVideoUrlInput.trim() } : l
                )
                setLessons(updatedLessons)
                setActiveLesson({ ...activeLesson, videoUrl: customVideoUrlInput.trim() })
                try {
                  localStorage.setItem('ti_aiuto_lessons_custom', JSON.stringify(updatedLessons))
                } catch (e) { }
                setIsEditVideoModalOpen(false)
                alert(`Video link della Lezione ${activeLesson.id} aggiornato!`)
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Titolo Lezione</label>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{activeLesson.title}</p>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">URL Video (MP4 o embed) *</label>
                <Input
                  required
                  value={customVideoUrlInput}
                  onChange={(e) => setCustomVideoUrlInput(e.target.value)}
                  placeholder="https://www.malaradio.com/CorsoAI/..."
                  className="font-mono text-[11px] dark:bg-slate-800 dark:border-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsEditVideoModalOpen(false)}>
                  Annulla
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
                  <Save className="h-4 w-4" />
                  Salva Video Link
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Attestato Ufficiale di Completamento */}
      {isCertificateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-4xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Attestato Ufficiale di Completamento — {certificateStudentName}
                </h3>
              </div>
              <button onClick={() => setIsCertificateModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {certificateDataUrl ? (
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={certificateDataUrl}
                    alt="Attestato di Completamento"
                    className="w-full h-auto object-contain"
                  />
                </div>
              ) : (
                <div className="p-12 text-center text-slate-400">Generazione attestato in corso...</div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="text-xs text-slate-500 font-mono">
                  Certificato ID: <strong className="text-indigo-600 dark:text-indigo-400">{certificateCode}</strong>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={handleShareLinkedIn}
                    className="text-xs gap-1.5 text-blue-600 border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Condividi su LinkedIn
                  </Button>
                  <Button
                    onClick={handleDownloadCertificate}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1.5 shadow-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Scarica Certificato PNG
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Quiz @AI di Lezione */}
      {isQuizModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-purple-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Quiz Autovalutazione @AI — Lezione {quizTargetLesson.id}
                </h3>
              </div>
              <button onClick={() => setIsQuizModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {isGeneratingQuiz ? (
                <div className="p-12 text-center space-y-3">
                  <Loader2 className="h-8 w-8 text-purple-600 animate-spin mx-auto" />
                  <p className="text-xs text-slate-500 font-medium">Gemini sta creando 3 domande personalizzate per questa lezione...</p>
                </div>
              ) : currentQuizQuestions.length > 0 ? (
                <div className="space-y-6">
                  {currentQuizQuestions.map((q, qIdx) => (
                    <div key={qIdx} className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {qIdx + 1}. {q.question}
                      </p>

                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = quizAnswers[qIdx] === optIdx
                          const isCorrect = q.correctIndex === optIdx
                          let buttonClass = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'

                          if (quizSubmitted) {
                            if (isCorrect) {
                              buttonClass = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                            } else if (isSelected && !isCorrect) {
                              buttonClass = 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-bold'
                            }
                          } else if (isSelected) {
                            buttonClass = 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold'
                          }

                          return (
                            <button
                              key={optIdx}
                              disabled={quizSubmitted}
                              onClick={() => setQuizAnswers({ ...quizAnswers, [qIdx]: optIdx })}
                              className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between ${buttonClass}`}
                            >
                              <span>{opt}</span>
                              {quizSubmitted && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                              {quizSubmitted && isSelected && !isCorrect && <X className="h-4 w-4 text-red-600 shrink-0" />}
                            </button>
                          )
                        })}
                      </div>

                      {quizSubmitted && (
                        <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-[11px] text-purple-900 dark:text-purple-200">
                          💡 <strong>Spiegazione:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="flex justify-end gap-2 pt-2">
                    {!quizSubmitted ? (
                      <Button
                        disabled={Object.keys(quizAnswers).length < currentQuizQuestions.length}
                        onClick={() => {
                          setQuizSubmitted(true)
                          playNotificationSound('chat')
                          // Se il quiz viene completato, segna automaticamente la lezione come completata se non lo era
                          if (quizTargetLesson && !quizTargetLesson.completed) {
                            toggleLessonCompleted(quizTargetLesson.id)
                          }
                        }}
                        className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
                      >
                        Verifica Risposte & Completa Modulo
                      </Button>
                    ) : (
                      <Button
                        onClick={() => setIsQuizModalOpen(false)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                      >
                        Chiudi Finestra
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 text-xs">Nessuna domanda disponibile per questa lezione.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal 3 Test Checkpoint Obbligatori (Inizio, Metà, Fine) */}
      {isCheckpointModalOpen && activeCheckpointTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[85vh]">
            {/* Header Modal */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <Award className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {activeCheckpointTest.title}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {activeCheckpointTest.subtitle} • Soglia minima: {activeCheckpointTest.passThresholdPercent}%
                  </p>
                </div>
              </div>
              <button onClick={() => setIsCheckpointModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body Domande */}
            <div className="p-6 space-y-5 overflow-y-auto">
              {activeCheckpointTest.questions.map((q, qIdx) => {
                const isAnswered = checkpointAnswers[qIdx] !== undefined
                return (
                  <div key={qIdx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {qIdx + 1}. {q.question}
                    </p>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = checkpointAnswers[qIdx] === optIdx
                        const isCorrect = q.correctIndex === optIdx
                        let btnStyle = 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'

                        if (checkpointSubmitted) {
                          if (isCorrect) {
                            btnStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                          } else if (isSelected && !isCorrect) {
                            btnStyle = 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 font-bold'
                          }
                        } else if (isSelected) {
                          btnStyle = 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        }

                        return (
                          <button
                            key={optIdx}
                            disabled={checkpointSubmitted}
                            onClick={() => setCheckpointAnswers({ ...checkpointAnswers, [qIdx]: optIdx })}
                            className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between ${btnStyle}`}
                          >
                            <span>{opt}</span>
                            {checkpointSubmitted && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                            {checkpointSubmitted && isSelected && !isCorrect && <X className="h-4 w-4 text-red-600 shrink-0" />}
                          </button>
                        )
                      })}
                    </div>

                    {checkpointSubmitted && (
                      <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-900 dark:text-indigo-200">
                        💡 <strong>Spiegazione:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Box Esito del Test */}
              {checkpointSubmitted && (
                <div className="p-4 rounded-2xl border text-center space-y-2 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
                  {(() => {
                    const total = activeCheckpointTest.questions.length
                    let correct = 0
                    activeCheckpointTest.questions.forEach((q, i) => {
                      if (checkpointAnswers[i] === q.correctIndex) correct++
                    })
                    const score = Math.round((correct / total) * 100)
                    const passed = score >= activeCheckpointTest.passThresholdPercent

                    return (
                      <>
                        <div className="text-2xl font-black">
                          {passed ? '🎉 TEST SUPERATO!' : '⚠️ TEST NON SUPERATO'}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Punteggio conseguito: <strong>{correct}/{total}</strong> ({score}%) • Soglia minima: {activeCheckpointTest.passThresholdPercent}%
                        </p>
                        {passed ? (
                          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                            Il checkpoint è stato registrato con successo. I moduli collegati sono stati sbloccati!
                          </p>
                        ) : (
                          <p className="text-[11px] text-red-500 font-semibold">
                            Rivedi i concetti delle lezioni e riprova il test per proseguire il percorso.
                          </p>
                        )}
                      </>
                    )
                  })()}
                </div>
              )}
            </div>

            {/* Footer Modal */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 shrink-0">
              <span className="text-[11px] text-slate-500">
                {Object.keys(checkpointAnswers).length} di {activeCheckpointTest.questions.length} risposte selezionate
              </span>
              <div className="flex gap-2">
                {!checkpointSubmitted ? (
                  <Button
                    disabled={Object.keys(checkpointAnswers).length < activeCheckpointTest.questions.length}
                    onClick={handleCompleteCheckpointTest}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-4"
                  >
                    Valuta Risposte
                  </Button>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setCheckpointAnswers({})
                        setCheckpointSubmitted(false)
                      }}
                      className="text-xs h-9 px-3"
                    >
                      Ripeti Test
                    </Button>
                    <Button
                      onClick={() => setIsCheckpointModalOpen(false)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-4"
                    >
                      Chiudi e Continua
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Importazione Massiva Studenti */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Importazione Massiva Studenti (CSV / Incolla)
                </h3>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBulkImport} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Livello di Accesso per questa Importazione
                </label>
                <select
                  value={bulkAccessTier}
                  onChange={(e) => setBulkAccessTier(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 px-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  <option value="ai-start">📘 Solo Corso Base (AI Start)</option>
                  <option value="ai-pro">🚀 Solo Corso Avanzato (AI Pro: Automazioni & Agenti)</option>
                  <option value="both">🌟 Pacchetto Completo (AI Start + AI Pro)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300">
                  Incolla Lista Studenti (1 per riga) *
                </label>
                <p className="text-[11px] text-slate-400">
                  Formato: <code>Nome Cognome, email@dominio.it</code>
                </p>
                <textarea
                  required
                  rows={5}
                  value={bulkInputText}
                  onChange={(e) => setBulkInputText(e.target.value)}
                  placeholder="Mario Rossi, mario.rossi@email.com&#10;Luigi Verdi, luigi.verdi@email.com&#10;Giulia Bianchi, giulia@azienda.it"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 p-3 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="bulkEmailCheckbox"
                  checked={bulkSendEmail}
                  onChange={(e) => setBulkSendEmail(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="bulkEmailCheckbox" className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Invia subito email di benvenuto con codice univoco via Resend
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsBulkModalOpen(false)}>
                  Annulla
                </Button>
                <Button
                  type="submit"
                  disabled={isBulkImporting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-2"
                >
                  {isBulkImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
                  {isBulkImporting ? 'Importazione in corso...' : 'Importa e Genera Codici'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL DETTAGLIATO: LETTURA MANUALE & PROMPT OPERATIVI */}
      {selectedGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-4xl border border-slate-200 dark:border-slate-800 overflow-hidden my-8 max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 shrink-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-indigo-600/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="purple" className="text-[9px] uppercase font-mono font-bold">{selectedGuide.badge}</Badge>
                    <span className="text-[11px] text-slate-400 font-medium">{selectedGuide.readTime}</span>
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white mt-0.5">
                    {selectedGuide.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedGuide(null)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body Scorrevole */}
            <div className="p-6 overflow-y-auto space-y-6 text-slate-800 dark:text-slate-200">
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                {selectedGuide.description}
              </p>

              {/* CONFRONTO COMPLETO: PIANO FREE VS PAGAMENTO */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-3">
                  <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                    <h4 className="font-bold text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                      <span>🟢 Cosa Puoi Fare con il Piano GRATUITO</span>
                    </h4>
                    <span className="text-[10px] font-mono bg-emerald-500/10 text-emerald-500 px-2 py-0.5 rounded-full font-bold">Free Tier</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {selectedGuide.freeFeatures.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-2xl bg-purple-500/5 border border-purple-500/20 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                    <h4 className="font-bold text-sm text-purple-600 dark:text-purple-400 flex items-center gap-2">
                      <span>⭐ Vantaggi del Piano a PAGAMENTO (Pro/Plus/Advanced)</span>
                    </h4>
                    <span className="text-[10px] font-mono bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full font-bold">Subscription</span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                    {selectedGuide.paidFeatures.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Sparkles className="h-4 w-4 text-purple-500 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* GUIDA PASSO-PASSO DI PERSONALIZZAZIONE CON PROMPT COPIABILI */}
              <div className="space-y-4 pt-2">
                <h4 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-500" />
                  Procedura Passo-Passo per la Massima Personalizzazione
                </h4>

                <div className="space-y-4">
                  {selectedGuide.customizationSteps.map((step, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                      <h5 className="font-bold text-xs sm:text-sm text-indigo-600 dark:text-indigo-400">
                        {step.title}
                      </h5>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {step.instruction}
                      </p>

                      {step.promptExample && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                            <span>Prompt / Configurazione Consigliata:</span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(step.promptExample || '')
                                alert('Prompt copiato negli appunti!')
                              }}
                              className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Copia Testo</span>
                            </button>
                          </div>
                          <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-200 text-xs font-mono whitespace-pre-wrap leading-relaxed border border-slate-800">
                            {step.promptExample}
                          </pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* CONSIGLI OPERATIVI BEST PRACTICE */}
              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40 space-y-2">
                <h5 className="font-bold text-xs uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Best Practice & Impostazioni Consigliate per Professionisti
                </h5>
                <ul className="space-y-1.5 text-xs text-indigo-900 dark:text-indigo-200">
                  {selectedGuide.recommendedSettings.map((rec, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-indigo-500 font-bold">•</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 shrink-0">
              <span className="text-xs text-slate-400">Piattaforma Corsi Aiutiamoci • Manuale Operativo</span>
              <Button
                onClick={() => setSelectedGuide(null)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-5 rounded-xl"
              >
                Chiudi Manuale
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* MODAL GUIDA RAPIDA & ISTRUZIONI PIATTAFORMA STUDENTE */}
      {isHelpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header Modal */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-indigo-950/50 via-slate-900/80 to-purple-950/50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <HelpCircle className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="purple" className="text-[10px] uppercase font-mono px-2 py-0.5">
                      🎓 Guida Corsista
                    </Badge>
                    <span className="text-xs text-amber-400 font-semibold font-mono">Masterclass AIutiamoci</span>
                  </div>
                  <h3 className="font-bold text-base sm:text-lg text-white">
                    Istruzioni & Funzioni della Piattaforma
                  </h3>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setIsHelpModalOpen(false)
                  try {
                    localStorage.setItem('ti_aiuto_has_seen_help_guide_v1', 'true')
                  } catch (e) {}
                }}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Contenuto Istruzioni Step by Step */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-600 dark:text-slate-300">
              {/* Box Benvenuto */}
              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex items-start gap-3.5">
                <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-slate-900 dark:text-slate-200">
                  <h4 className="font-extrabold text-xs sm:text-sm">Come seguire il corso in 4 semplici passi:</h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tutto il percorso è strutturato per darti il massimo della concretezza con 20 video Full HD, checkpoint obbligatori e compiti pratici.
                  </p>
                </div>
              </div>

              {/* Guida alle sezioni e ai pulsanti */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Step 1: Video Player & Lezioni */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                      1
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs">🎬 Player Video & Moduli</h5>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Guarda i video in ordine. A destra trovi la scaletta di tutte le 20 lezioni con durate e dispense PDF allegate per ogni modulo.
                  </p>
                </div>

                {/* Step 2: Checkpoint & Test */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                      2
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs">🏁 3 Checkpoint Obbligatori</h5>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Sotto il video trovi i 3 test: <strong>Test Ingresso (Mod 1)</strong>, <strong>Test Metà Corso (Mod 10)</strong> ed <strong>Esame Finale (Mod 20)</strong> per sbloccare l'attestato ufficiale.
                  </p>
                </div>

                {/* Step 3: Tutor AI, Community & Assistenza */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
                      3
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs">🤖 Assistente @AI, Community & Supporto</h5>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Nella colonna a destra puoi chattare con l&apos;assistente @AI, mentre in alto trovi il <strong>Canale Studenti</strong> (#community-studenti) e l&apos;<strong>Assistenza 1-a-1</strong> diretta con i docenti.
                  </p>
                </div>

                {/* Step 4: Compiti & Attestato */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
                      4
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs">🎓 Compiti & Attestato</h5>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Nel tab <strong>I Miei Compiti & Attestato</strong> puoi inviare le tue consegne pratiche e scaricare il certificato nominale ad alta risoluzione.
                  </p>
                </div>
              </div>

              {/* Spiegazione Tasti Chiave */}
              <div className="space-y-2 p-4 rounded-2xl bg-slate-900 text-white border border-slate-800">
                <h5 className="font-bold text-xs uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Key className="h-3.5 w-3.5" />
                  Funzioni dei Tasti Principali:
                </h5>
                <ul className="space-y-2 text-[11px] text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Segna Completata:</strong> Salva i tuoi progressi e aggiorna la barra di completamento.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Quiz di Modulo:</strong> Genera un rapido quiz interattivo creato dall'AI per testare quello che hai appena appreso.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Download className="h-3.5 w-3.5 text-purple-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Dispensa PDF:</strong> Scarica la guida rapida e i prompt pronti della lezione attiva.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <MessageCircle className="h-3.5 w-3.5 text-indigo-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Canale Studenti (in alto a destra):</strong> Bacheca <code className="text-indigo-300">#community-studenti</code> per confrontarti con gli altri corsisti e sezione <strong>Messaggi Diretti</strong> per scrivere in privato 1-a-1 ai docenti. Quando ci sono novità vedrai un bollino rosso <strong className="text-rose-400">N nuovi</strong>.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <LifeBuoy className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Assistenza 1-a-1 (in alto a destra):</strong> Apri un ticket diretto con il team per dubbi didattici, problemi tecnici o richieste commerciali; ogni risposta viene notificata anche via Email.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Bell className="h-3.5 w-3.5 text-sky-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Attiva Notifiche (in alto a destra):</strong> Abilita le notifiche push sul telefono o computer per essere avvisato subito quando un docente risponde ai tuoi ticket o pubblica un avviso. <em>(Su iPhone/iPad aggiungi prima il sito alla schermata Home da Safari.)</em></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <HelpCircle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white">Guida & Istruzioni (in alto a destra):</strong> Puoi riaprire questa finestra in qualsiasi momento quando ne hai bisogno.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60 shrink-0">
              <span className="text-[11px] text-slate-400">Masterclass AI • Aiutiamoci.cloud</span>
              <Button
                onClick={() => {
                  setIsHelpModalOpen(false)
                  try {
                    localStorage.setItem('ti_aiuto_has_seen_help_guide_v1', 'true')
                  } catch (e) {}
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 px-6 rounded-xl shadow-xs"
              >
                Ho Capito, Inizia il Corso 🚀
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Fase 5: Modale Canale Studenti (#community-studenti & DM Docenti 1-a-1) */}
      {effectivePortalStudentCode && (
        <StudentCommunityModal
          isOpen={isCommunityModalOpen}
          onClose={() => {
            setIsCommunityModalOpen(false)
            setCommunityInitialChannel(null)
            refreshStudentBadges()
          }}
          studentCode={effectivePortalStudentCode}
          studentName={activeStudent?.name || 'Docente (Preview)'}
          initialView={communityInitialView}
          initialChannel={communityInitialChannel}
          onUnreadCountChange={(cnt) => setUnreadCommunityCount(cnt)}
        />
      )}

      {/* Fase 5: Modale Assistenza 1-a-1 (Studenti & Aziende B2B) */}
      {effectivePortalStudentCode && (
        <StudentSupportModal
          isOpen={isSupportModalOpen}
          onClose={() => {
            setIsSupportModalOpen(false)
            setSupportInitialCreateMode(false)
            setSupportInitialTicketId(null)
            refreshStudentBadges()
          }}
          studentCode={effectivePortalStudentCode}
          studentName={activeStudent?.name || 'Docente (Preview)'}
          courseId={selectedCourseId}
          lessonId={(selectedCourseId === 'ai-pro' ? activeLessonPro : activeLesson).id}
          lessonTitle={(selectedCourseId === 'ai-pro' ? activeLessonPro : activeLesson).title}
          companyName={activeCorporateCohort?.company_name || null}
          initialTicketId={supportInitialTicketId}
          initialCreateMode={supportInitialCreateMode}
          onUnreadCountChange={(cnt) => setUnreadSupportCount(cnt)}
        />
      )}
    </div>
  )
}

export default function CorsiPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center font-mono text-xs">Caricamento Portale Corsi...</div>}>
      <CorsiInnerContent />
    </Suspense>
  )
}
