import Navbar from './Navbar.jsx'
import Sidebar from './Sidebar.jsx'
import { useAuth } from '../../auth/useAuth.js'

export default function DashboardLayout({ children }) {
  const { role } = useAuth()

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="max-w-7xl mx-auto w-full flex flex-1">
        <Sidebar role={role} />
        <main className="page-enter flex-1 px-6 py-8 min-w-0">{children}</main>
      </div>
    </div>
  )
}
