'use server'

import { requireAdmin } from '@/lib/supabase/auth-guards'
import { createAdminClient } from '@/lib/supabase/server'

export interface WorkspaceUserMfaStatus {
  id: string
  fullName: string
  email: string
  role: string
  verifiedTotpCount: number
  unverifiedTotpCount: number
}

export async function listWorkspaceMfaStatusAction(): Promise<{
  success: boolean
  error?: string
  users: WorkspaceUserMfaStatus[]
}> {
  try {
    await requireAdmin()
    const admin = createAdminClient()

    const [profilesRes, authUsersRes] = await Promise.all([
      (admin.from('profiles') as any)
        .select('id, full_name, email, role, is_active, is_agent')
        .order('full_name', { ascending: true }),
      admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
    ])

    if (profilesRes.error) {
      return {
        success: false,
        error: profilesRes.error.message || 'Errore lettura profili',
        users: [],
      }
    }

    if (authUsersRes.error) {
      return {
        success: false,
        error: authUsersRes.error.message || 'Errore lettura utenti Auth',
        users: [],
      }
    }

    const authUserMap = new Map<string, any>()
    for (const authUser of authUsersRes.data?.users ?? []) {
      if (authUser?.id) {
        authUserMap.set(authUser.id, authUser)
      }
    }

    const activeHumanProfiles = ((profilesRes.data ?? []) as any[]).filter(
      (profile) => profile?.is_active !== false && profile?.is_agent !== true
    )

    const users = await Promise.all(
      activeHumanProfiles.map(async (profile) => {
        const authUser = authUserMap.get(profile.id)
        const effectiveRole =
          authUser?.user_metadata?.role === 'collaborator'
            ? 'collaborator'
            : profile.role || authUser?.user_metadata?.role || 'member'

        let verifiedTotpCount = 0
        let unverifiedTotpCount = 0

        try {
          const { data: factorsData } = await admin.auth.admin.mfa.listFactors({
            userId: profile.id,
          })
          const factors = (factorsData as any)?.factors ?? []
          for (const factor of factors) {
            if (factor?.factor_type !== 'totp') continue
            if (factor.status === 'verified') {
              verifiedTotpCount += 1
            } else {
              unverifiedTotpCount += 1
            }
          }
        } catch {
          // Mantiene i conteggi a 0 se la lettura fattori del singolo utente fallisce
        }

        return {
          id: profile.id,
          fullName:
            profile.full_name ||
            authUser?.user_metadata?.full_name ||
            profile.email ||
            authUser?.email ||
            'Utente',
          email: profile.email || authUser?.email || '',
          role: effectiveRole,
          verifiedTotpCount,
          unverifiedTotpCount,
        }
      })
    )

    return { success: true, users }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Errore lettura stato 2FA',
      users: [],
    }
  }
}

export async function resetUserMfaAction(targetUserId: string): Promise<{
  success: boolean
  error?: string
  removedCount: number
}> {
  try {
    await requireAdmin()

    const cleanTargetId = typeof targetUserId === 'string' ? targetUserId.trim() : ''
    if (!cleanTargetId) {
      return { success: false, error: 'ID utente non valido', removedCount: 0 }
    }

    const admin = createAdminClient()
    const { data: factorsData, error: listError } = await admin.auth.admin.mfa.listFactors({
      userId: cleanTargetId,
    })

    if (listError) {
      return {
        success: false,
        error: listError.message || 'Errore recupero fattori 2FA utente',
        removedCount: 0,
      }
    }

    const factors = ((factorsData as any)?.factors ?? []).filter(
      (f: any) => !f?.factor_type || f.factor_type === 'totp'
    )

    let removedCount = 0
    for (const factor of factors) {
      if (!factor?.id) continue
      const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({
        id: factor.id,
        userId: cleanTargetId,
      })
      if (deleteError) {
        return {
          success: false,
          error: deleteError.message || 'Errore eliminazione fattore 2FA',
          removedCount,
        }
      }
      removedCount += 1
    }

    return { success: true, removedCount }
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Errore reset 2FA',
      removedCount: 0,
    }
  }
}
