import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navLink = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-100 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold text-brand-600">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white">
            ⚽
          </span>
          SportBook
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink to="/" className={navLink} end>
            Home
          </NavLink>
          <NavLink to="/facilities" className={navLink}>
            Facilities
          </NavLink>

          {user ? (
            <>
              <NavLink
                to={user.role === 'owner' ? '/owner' : '/dashboard'}
                className={navLink}
              >
                {user.role === 'owner' ? 'Owner Dashboard' : 'My Bookings'}
              </NavLink>
              <span className="ml-2 hidden items-center gap-2 sm:flex">
                <span className="badge">{user.role}</span>
                <span className="text-sm text-slate-600">{user.username}</span>
              </span>
              <button onClick={handleLogout} className="btn-outline ml-2">
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLink}>
                Login
              </NavLink>
              <Link to="/register" className="btn-primary ml-2">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
