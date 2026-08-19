import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ role }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (role && user.role !== role) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-700">Access denied</h1>
        <p className="mt-2 text-slate-500">
          This page is reserved for {role === 'owner' ? 'facility owners' : 'customers'}.
        </p>
      </div>
    )
  }

  return <Outlet />
}
