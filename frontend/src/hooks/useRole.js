import { useAuth } from '../auth/useAuth.js'

export function useRole() {
  const { role } = useAuth()
  return role
}
