import axios from 'axios'
import { supabase } from '../auth/supabaseClient.js'

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
})

apiClient.interceptors.request.use(async (config) => {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
   (res) => res,
   (error) => {
   if (error?.response?.status === 401) {     
    supabase.auth.signOut({ scope: 'local' }).then(() => {       
      window.location.href = '/login'     
    })    
    }
    const detail = error?.response?.data?.detail
    const message = typeof detail === 'string' ? detail : error.message || 'Request failed'
    return Promise.reject(new Error(message))
   }
 )

export default apiClient