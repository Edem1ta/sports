import { useEffect, useState } from 'react'
import api from '../api'
import FacilityCard from '../components/FacilityCard'

const SPORTS = ['football', 'basketball', 'tennis', 'volleyball', 'badminton', 'swimming', 'padel', 'other']

export default function Facilities() {
  const [facilities, setFacilities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [sport, setSport] = useState('')

  const load = async (params = {}) => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/facilities/', { params })
      setFacilities(data)
    } catch (err) {
      setError('Could not load facilities. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const applyFilters = (e) => {
    e.preventDefault()
    const params = {}
    if (search.trim()) params.search = search.trim()
    if (sport) params.sport = sport
    load(params)
  }

  const reset = () => {
    setSearch('')
    setSport('')
    load()
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-800">Find a facility</h1>

      {/* Filters */}
      <form onSubmit={applyFilters} className="mt-6 flex flex-wrap gap-3">
        <input
          className="input max-w-xs"
          placeholder="Search name, location…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="input max-w-[180px]" value={sport} onChange={(e) => setSport(e.target.value)}>
          <option value="">All sports</option>
          {SPORTS.map((s) => (
            <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        <button type="submit" className="btn-primary">Search</button>
        {(search || sport) && (
          <button type="button" className="btn-outline" onClick={reset}>Clear</button>
        )}
      </form>

      {/* Results */}
      {error && <p className="error-text mt-6">{error}</p>}
      {loading ? (
        <p className="mt-8 text-slate-400">Loading facilities…</p>
      ) : facilities.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-400">
          No facilities match your search.
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((f) => (
            <FacilityCard key={f.id} facility={f} />
          ))}
        </div>
      )}
    </div>
  )
}
