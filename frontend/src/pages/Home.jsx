import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import FacilityCard from '../components/FacilityCard'

const FEATURES = [
  {
    icon: '🔍',
    title: 'Browse facilities',
    text: 'Search and filter courts and pitches by sport, name or location.',
  },
  {
    icon: '📅',
    title: 'Book in minutes',
    text: 'Pick a date, choose a free time slot and see the total price instantly.',
  },
  {
    icon: '⭐',
    title: 'Rate & review',
    text: 'Review facilities after your visit and help other players choose.',
  },
]

export default function Home() {
  const [featured, setFeatured] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/facilities/')
      .then((res) => setFeatured(res.data.slice(0, 3)))
      .catch(() => setError('Could not load facilities — is the Django backend running?'))
  }, [])

  return (
    <div>
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-br from-brand-600 to-emerald-800 px-8 py-16 text-center text-white">
        <h1 className="text-4xl font-extrabold sm:text-5xl">
          Book your next game in seconds
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-emerald-100">
          Football pitches, basketball courts, tennis clubs and more — browse,
          book and play. No phone calls, no double bookings.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            to="/facilities"
            className="rounded-xl bg-white px-6 py-3 font-semibold text-brand-700 shadow transition hover:bg-emerald-50"
          >
            Browse facilities
          </Link>
          <Link
            to="/register"
            className="rounded-xl border border-emerald-200 px-6 py-3 font-semibold text-white transition hover:bg-emerald-700"
          >
            Create an account
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mt-12 grid gap-6 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card text-center">
            <div className="text-4xl">{f.icon}</div>
            <h3 className="mt-3 font-semibold text-slate-800">{f.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{f.text}</p>
          </div>
        ))}
      </section>

      {/* Featured facilities */}
      <section className="mt-12">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-800">Featured venues</h2>
          <Link to="/facilities" className="text-sm font-semibold text-brand-600 hover:underline">
            View all →
          </Link>
        </div>
        {error && <p className="error-text">{error}</p>}
        {!error && featured.length === 0 && (
          <p className="text-slate-400">Loading venues…</p>
        )}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((f) => (
            <FacilityCard key={f.id} facility={f} />
          ))}
        </div>
      </section>
    </div>
  )
}
