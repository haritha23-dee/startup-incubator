import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[supabaseClient] Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. Add them to your .env file.'
  )
}

const rememberMeStorage = {
  getItem: (key) => {
    const remembered = localStorage.getItem('sb-remember-me') !== 'false'
    const primary = remembered ? localStorage : sessionStorage
    return primary.getItem(key) ?? localStorage.getItem(key) ?? sessionStorage.getItem(key)
  },
  setItem: (key, value) => {
    const remembered = localStorage.getItem('sb-remember-me') !== 'false'
    ;(remembered ? localStorage : sessionStorage).setItem(key, value)
  },
  removeItem: (key) => {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: rememberMeStorage,
  },
})
