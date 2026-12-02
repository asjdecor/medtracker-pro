import { createContext, useContext, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { supabase, cloudEnabled, supabaseUrl, supabaseKey } from './supabase'
import { setDbMode, setDbUser } from './db'

/*
 * Two ways in:
 *  - cloud: Supabase account (magic link or Google) → data synced across devices.
 *  - local: no account; data stays in this browser. Always available.
 */
const AuthContext = createContext(null)
const LOCAL_KEY = 'mt.localUser'

const fromSupabase = (u) => u && ({
  id: u.id,
  email: u.email,
  name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'Você',
  picture: u.user_metadata?.avatar_url || u.user_metadata?.picture || null,
  mode: 'cloud',
})

const readLocal = () => { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null') } catch { return null } }

// Supabase reports OAuth / magic-link failures in the query string or the hash.
function readAuthError() {
  const params = new URLSearchParams(window.location.search)
  const hash = new URLSearchParams(window.location.hash.replace(/^#\/?/, ''))
  const code = params.get('error_code') || hash.get('error_code') || params.get('error') || hash.get('error')
  const desc = params.get('error_description') || hash.get('error_description')
  return code || desc ? { code, desc } : null
}

function explainAuthError({ code, desc } = {}) {
  const t = `${code || ''} ${desc || ''}`.toLowerCase()
  if (t.includes('expired') || t.includes('otp')) return 'Esse link de acesso expirou ou já foi usado. Peça um novo link.'
  if (t.includes('code verifier') || t.includes('flow state') || t.includes('pkce'))
    return 'Abra o link no mesmo navegador em que você pediu o acesso. No app do Gmail, toque em ⋮ e escolha "Abrir no navegador".'
  if (t.includes('provider') && t.includes('not enabled')) return 'O login com Google ainda não está ativado. Use o link por e-mail.'
  if (t.includes('access_denied')) return 'Login cancelado.'
  return 'Não foi possível entrar. Tente de novo ou use o link por e-mail.'
}

// Drops ?code=… / ?error=… left by the auth redirect, keeping the in-app route.
function cleanAuthParams() {
  const url = new URL(window.location.href)
  let changed = false
  for (const k of ['code', 'error', 'error_code', 'error_description', 'state']) if (url.searchParams.has(k)) { url.searchParams.delete(k); changed = true }
  if (/error_description=|access_token=/.test(url.hash)) { url.hash = '#/'; changed = true }
  if (changed) window.history.replaceState(null, '', url.toString())
}

// Asks the project which providers are switched on, so a disabled Google button is never shown.
async function fetchProviders() {
  try {
    const r = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey } })
    const d = await r.json()
    return { google: Boolean(d?.external?.google), email: d?.external?.email !== false }
  } catch { return { google: false, email: true } }
}

function activate(user) {
  setDbMode(user?.mode || 'local')
  setDbUser(user?.mode === 'cloud' ? user.id : 'local')
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [providers, setProviders] = useState({ google: false, email: true })

  useEffect(() => {
    let unsub = () => {}
    ;(async () => {
      if (cloudEnabled) {
        fetchProviders().then(setProviders)
        const urlError = readAuthError()
        const { data, error } = await supabase.auth.getSession()
        if (urlError || error) toast.error(explainAuthError(urlError || { desc: error.message }), { duration: 10000 })
        cleanAuthParams()
        const u = fromSupabase(data.session?.user)
        const next = u || readLocal()
        activate(next); setUser(next)
        const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
          const su = fromSupabase(session?.user)
          if (su) { activate(su); setUser(su) }
        })
        unsub = () => sub.subscription.unsubscribe()
      } else {
        const l = readLocal()
        activate(l); setUser(l)
      }
      setLoading(false)
    })()
    return () => unsub()
  }, [])

  const redirectTo = () => window.location.origin + window.location.pathname

  const value = {
    user,
    loading,
    cloudEnabled,
    googleEnabled: cloudEnabled && providers.google,
    explainAuthError,
    async signInWithEmail(email) {
      const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo() } })
      if (error) throw error
    },
    async signInWithGoogle() {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } })
      if (error) throw error
    },
    startLocal(name) {
      const u = { id: 'local', name: name?.trim() || 'Você', email: '', picture: null, mode: 'local' }
      localStorage.setItem(LOCAL_KEY, JSON.stringify(u))
      activate(u); setUser(u)
    },
    updateLocalName(name) {
      if (user?.mode !== 'local') return
      const u = { ...user, name }
      localStorage.setItem(LOCAL_KEY, JSON.stringify(u)); setUser(u)
    },
    async signOut() {
      if (user?.mode === 'cloud') await supabase.auth.signOut()
      else localStorage.removeItem(LOCAL_KEY)
      activate(null); setUser(null)
      window.location.hash = '#/'
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
