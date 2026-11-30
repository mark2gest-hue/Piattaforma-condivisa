import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { Database } from '@/types/database.types'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse
  }

  const supabase = createServerClient<Database>(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/mfa')
  const isApiRoute = pathname.startsWith('/api')
  const isCorsiRoute = pathname.startsWith('/corsi')
  const isDispenseRoute = pathname.startsWith('/dispense')
  const isCervelloRoute = pathname.startsWith('/cervello')
  const isCorsoBaseRoute = pathname.startsWith('/corso-base')
  const isZonaCompitiRoute = pathname.startsWith('/zona-compiti')
  const isGraziaRoute = pathname.startsWith('/grazia')
  const isN8nScreencastRoute = pathname.startsWith('/n8n-screencast')
  const isServiziAiRoute = pathname.startsWith('/servizi-ai')
  const isAcademyRoute = pathname.startsWith('/academy') || pathname.startsWith('/accademy')
  const isPrenotaRoute = pathname.startsWith('/prenota')
  const isPwaAsset = pathname === '/manifest.json' || pathname === '/manifest-student.json' || pathname === '/sw.js'
  const isRootRoute = pathname === '/'

  // Rotte pubbliche accessibili a studenti e visitatori (senza richiedere login amministratore Supabase Auth)
  // NOTA BENE: /cervello è blindato e riservato ESCLUSIVAMENTE al team autenticato (contiene note interne e log)
  const isPublicRoute = isRootRoute || isAcademyRoute || isCorsiRoute || isDispenseRoute || isCorsoBaseRoute || isServiziAiRoute || isZonaCompitiRoute || isGraziaRoute || isAuthRoute || isApiRoute || isN8nScreencastRoute || isPrenotaRoute || isPwaAsset

  // Se l'utente non è autenticato su /mfa in produzione, reindirizza a /login
  if (!user && pathname.startsWith('/mfa') && process.env.NODE_ENV === 'production') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Se l'utente non è autenticato come membro del team e cerca di accedere a rotte riservate (/lavori, /posta, /chat, /files...),
  // viene reindirizzato a /login (solo in produzione per evitare loop di cookie bloccati nelle webview IDE)
  if (!user && !isPublicRoute && process.env.NODE_ENV === 'production') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  let cachedProfile: { role?: string | null; is_agent?: boolean | null } | null = null
  const getProfileInfo = async () => {
    if (cachedProfile !== null || !user) return cachedProfile
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role, is_agent')
        .eq('id', user.id)
        .single()
      cachedProfile = (profile as any) || {}
    } catch {
      cachedProfile = {}
    }
    return cachedProfile
  }

  // Enforcement 2FA TOTP per utenti umani del team su rotte non pubbliche
  if (user && !isPublicRoute && !pathname.startsWith('/mfa') && !pathname.startsWith('/login') && !isApiRoute) {
    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    const requireMfa =
      process.env.REQUIRE_TEAM_MFA === 'true' ||
      process.env.NEXT_PUBLIC_REQUIRE_TEAM_MFA === 'true'

    if (aalData && aalData.currentLevel !== 'aal2') {
      if (aalData.nextLevel === 'aal2') {
        const url = request.nextUrl.clone()
        url.pathname = '/mfa'
        return NextResponse.redirect(url)
      }
      if (requireMfa) {
        const profile = await getProfileInfo()
        if (profile?.is_agent !== true) {
          const url = request.nextUrl.clone()
          url.pathname = '/mfa'
          return NextResponse.redirect(url)
        }
      }
    }
  }

  // Isolamento Zero-Leak per Collaboratori Esterni (Guest / Collaborator):
  // Accesso consentito esclusivamente a /chat (oltre alle rotte auth/pubbliche/API).
  // Ogni altro percorso interno viene reindirizzato a /chat.
  if (user) {
    const isMetaCollaborator = user.user_metadata?.role === 'collaborator'
    const profile = isMetaCollaborator ? null : await getProfileInfo()
    const isCollaborator = isMetaCollaborator || profile?.role === 'collaborator'

    if (isCollaborator) {
      const isAllowedForCollaborator =
        pathname.startsWith('/chat') ||
        pathname.startsWith('/mfa') ||
        pathname.startsWith('/login') ||
        isApiRoute ||
        isPwaAsset ||
        isRootRoute ||
        isAcademyRoute ||
        isDispenseRoute ||
        isCorsoBaseRoute ||
        isServiziAiRoute ||
        isGraziaRoute ||
        isN8nScreencastRoute ||
        isPrenotaRoute

      if (!isAllowedForCollaborator) {
        const url = request.nextUrl.clone()
        url.pathname = '/chat'
        return NextResponse.redirect(url)
      }
    }
  }

  return supabaseResponse
}
