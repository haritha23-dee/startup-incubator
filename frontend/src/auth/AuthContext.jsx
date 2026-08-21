import { createContext, useCallback, useEffect, useState } from 'react'
import { supabase } from './supabaseClient.js'
import { getMyProfile } from '../api/profiles.js'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState(null)

  const loadProfile = useCallback(async () => {
    setProfileLoading(true)
    setProfileError(null)
    try {
      const data = await getMyProfile()
      setProfile(data)
      return data
    } catch (err) {
      setProfile(null)
      setProfileError(err)
      return null
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setLoading(false)
      if (data.session) loadProfile()
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      if (newSession) {
        loadProfile()
      } else {
        setProfile(null)
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut({scope:'local'})
    setSession(null)
    setProfile(null)
  }, [])

  const value = {
    session,
    user: session?.user ?? null,
    token: session?.access_token ?? null,
    profile,
    role: profile?.role ?? null,
    isVerified: profile?.role === 'admin' || profile?.verification_status === 'verified',
    loading,
    profileLoading,
    profileError,
    refreshProfile: loadProfile,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
