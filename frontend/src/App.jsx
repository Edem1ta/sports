import { Route, Routes } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Facilities from './pages/Facilities'
import FacilityDetail from './pages/FacilityDetail'
import Booking from './pages/Booking'
import Dashboard from './pages/Dashboard'
import OwnerDashboard from './pages/OwnerDashboard'
import { useAuth } from './context/AuthContext'

export default function App() {
  const { loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        Loading your session…
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/facilities" element={<Facilities />} />
          <Route path="/facilities/:id" element={<FacilityDetail />} />

          {/* Authenticated routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/book/:facilityId" element={<Booking />} />
            <Route path="/dashboard" element={<Dashboard />} />
          </Route>

          {/* Owner-only route */}
          <Route element={<ProtectedRoute role="owner" />}>
            <Route path="/owner" element={<OwnerDashboard />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-500">
        SportBook · Business Scheduling Assignment · Django REST + React
      </footer>
    </div>
  )
}

function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold text-slate-700">404</h1>
      <p className="mt-2 text-slate-500">Page not found.</p>
    </div>
  )
}
