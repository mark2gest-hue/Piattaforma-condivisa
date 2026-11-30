import { createAdminClient } from '@/lib/supabase/server'

export interface ResolvedStudentIdentity {
  studentId: string
  code: string
  name: string
  email: string
  accessTier: string
  cohortId: string | null
  companyName: string | null
}

/**
 * Risolve l'identità univoca dello studente a partire dal codice di accesso.
 */
export async function resolveStudentIdentityByCode(
  studentCode: string
): Promise<ResolvedStudentIdentity | null> {
  const cleanCode = (studentCode || '').trim().toUpperCase()
  if (!cleanCode) return null

  if (
    process.env.NODE_ENV !== 'production' &&
    (cleanCode === 'DEMO2026' || cleanCode === 'SUPERADMIN')
  ) {
    return {
      studentId: `student-${cleanCode.toLowerCase()}`,
      code: cleanCode,
      name: cleanCode === 'SUPERADMIN' ? 'Super Admin' : 'Utente Demo',
      email: 'demo@aiutiamoci.cloud',
      accessTier: 'both',
      cohortId: null,
      companyName: null,
    }
  }

  const admin = createAdminClient()

  // 1. Ricerca primaria in student_codes
  const { data: codeRow } = await (admin.from('student_codes') as any)
    .select('id, code, student_name, student_email, access_tier, cohort_id, is_active')
    .ilike('code', cleanCode)
    .eq('is_active', true)
    .maybeSingle()

  if (codeRow) {
    let companyName: string | null = null
    if (codeRow.cohort_id) {
      try {
        const { data: cohort } = await (admin.from('corporate_cohorts') as any)
          .select('company_name')
          .eq('id', codeRow.cohort_id)
          .maybeSingle()
        if (cohort?.company_name) {
          companyName = cohort.company_name
        }
      } catch {
        // Ignora se tabella cohort non presente
      }
    }

    return {
      studentId: `student-${codeRow.id}`,
      code: codeRow.code,
      name: (codeRow.student_name || 'Studente').trim(),
      email: (codeRow.student_email || '').trim().toLowerCase(),
      accessTier: codeRow.access_tier || 'ai-start',
      cohortId: codeRow.cohort_id || null,
      companyName,
    }
  }

  // 2. Fallback su course_registrations approvate
  const { data: regRow } = await (admin.from('course_registrations') as any)
    .select('id, name, email, access_code, approved, status')
    .ilike('access_code', cleanCode)
    .maybeSingle()

  if (regRow && (regRow.approved === true || regRow.status === 'approved')) {
    return {
      studentId: `student-${regRow.id}`,
      code: regRow.access_code || cleanCode,
      name: (regRow.name || 'Studente').trim(),
      email: (regRow.email || '').trim().toLowerCase(),
      accessTier: 'ai-start',
      cohortId: null,
      companyName: null,
    }
  }

  return null
}
