import { useEffect, useState } from 'react'
import api, { getApiError } from '../api'
import { useAuth } from '../context/AuthContext'

const SPORTS = ['football', 'basketball', 'tennis', 'volleyball', 'badminton', 'swimming', 'padel', 'other']
const fmtTime = (t) => (t || '').slice(0, 5)
const fmtDate = (d) =>
  new Date(d + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

/* ---------- Create / edit facility form ---------- */
function FacilityForm({ initial, onDone, onCancel }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    sport_type: initial?.sport_type || 'football',
    location: initial?.location || '',
    description: initial?.description || '',
    price_per_hour: initial?.price_per_hour || '',
    opening_time: initial ? fmtTime(initial.opening_time) : '08:00',
    closing_time: initial ? fmtTime(initial.closing_time) : '22:00',
  })
  const [image, setImage] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    const data = new FormData()
    Object.entries(form).forEach(([k, v]) => data.append(k, v))
    if (image) data.append('image', image)
    try {
      if (initial) await api.patch(`/facilities/${initial.id}/`, data)
      else await api.post('/facilities/', data)
      onDone()
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-20 grid place-items-center overflow-y-auto bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-800">
          {initial ? `Edit ${initial.name}` : 'Add a facility'}
        </h3>
        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Name</label>
            <input name="name" className="input" value={form.name} onChange={handleChange} required />
          </div>
          <div>
            <label className="label">Sport</label>
            <select name="sport_type" className="input" value={form.sport_type} onChange={handleChange}>
              {SPORTS.map((s) => (
                <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Price per hour ($)</label>
            <input name="price_per_hour" type="number" min="0" step="0.01" className="input"
              value={form.price_per_hour} onChange={handleChange} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Location</label>
            <input name="location" className="input" value={form.location} onChange={handleChange} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea name="description" className="input min-h-[70px]" value={form.description} onChange={handleChange} />
          </div>
          <div>
            <label className="label">Opens</label>
            <input name="opening_time" type="time" className="input" value={form.opening_time} onChange={handleChange} required />
          </div>
          <div>
            <label className="label">Closes</label>
            <input name="closing_time" type="time" className="input" value={form.closing_time} onChange={handleChange} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Image (optional)</label>
            <input type="file" accept="image/*" className="input"
              onChange={(e) => setImage(e.target.files[0] || null)} />
          </div>
          {error && <p className="error-text sm:col-span-2">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" className="btn-outline" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : initial ? 'Save changes' : 'Create facility'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ---------- Main owner dashboard ---------- */
export default function OwnerDashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [facilities, setFacilities] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [statRes, facRes, upRes, histRes] = await Promise.all([
        api.get('/bookings/stats/'),
        api.get('/facilities/', { params: { owner: user.id } }),
        api.get('/bookings/', { params: { status: 'upcoming' } }),
        api.get('/bookings/', { params: { status: 'history' } }),
      ])
      setStats(statRes.data)
      setFacilities(facRes.data)
      setUpcoming(upRes.data)
      setHistory(histRes.data)
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) load()
  }, [user])

  const deleteFacility = async (facility) => {
    if (!window.confirm(`Delete "${facility.name}"? This also removes its bookings and reviews.`)) return
    try {
      await api.delete(`/facilities/${facility.id}/`)
      load()
    } catch (err) {
      setError(getApiError(err))
    }
  }

  const cancelBooking = async (booking) => {
    if (!window.confirm(`Cancel booking for ${booking.facility_name}?`)) return
    try {
      await api.post(`/bookings/${booking.id}/cancel/`)
      load()
    } catch (err) {
      setError(getApiError(err))
    }
  }

  const statCards = stats
    ? [
        { label: 'Total revenue', value: `$${stats.total_revenue.toFixed(2)}`, icon: '💰' },
        { label: 'Revenue (30d)', value: `$${stats.revenue_last_30_days.toFixed(2)}`, icon: '📈' },
        { label: 'Upcoming bookings', value: stats.upcoming_bookings, icon: '📅' },
        { label: 'Completed', value: stats.completed_bookings, icon: '✅' },
        { label: 'Cancelled', value: stats.cancelled_bookings, icon: '🚫' },
        { label: 'My facilities', value: stats.facility_count, icon: '🏟️' },
      ]
    : []

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-800">Owner dashboard</h1>
        <button className="btn-primary" onClick={() => { setEditing(null); setShowForm(true) }}>
          + Add facility
        </button>
      </div>

      {error && <p className="error-text mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-400">Loading…</p>
      ) : (
        <>
          {/* Stats */}
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {statCards.map((s) => (
              <div key={s.label} className="card p-4">
                <div className="text-2xl">{s.icon}</div>
                <p className="mt-1 text-xl font-bold text-slate-800">{s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>

          {/* My facilities */}
          <section className="mt-10">
            <h2 className="mb-3 text-xl font-semibold text-slate-700">My facilities</h2>
            {facilities.length === 0 ? (
              <p className="text-slate-400">You haven't listed any facilities yet.</p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Facility</th>
                      <th className="px-4 py-3">Sport</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Price/h</th>
                      <th className="px-4 py-3">Hours</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {facilities.map((f) => (
                      <tr key={f.id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">{f.name}</td>
                        <td className="px-4 py-3 text-slate-500">{f.sport_type}</td>
                        <td className="px-4 py-3 text-slate-500">{f.location}</td>
                        <td className="px-4 py-3 font-semibold text-brand-600">${f.price_per_hour}</td>
                        <td className="px-4 py-3 text-slate-500">
                          {fmtTime(f.opening_time)}–{fmtTime(f.closing_time)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button className="text-sm font-medium text-blue-600 hover:underline"
                            onClick={() => { setEditing(f); setShowForm(true) }}>
                            Edit
                          </button>
                          <button className="ml-3 text-sm font-medium text-red-600 hover:underline"
                            onClick={() => deleteFacility(f)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Bookings on my facilities */}
          <div className="mt-10 grid gap-8 lg:grid-cols-2">
            <section>
              <h2 className="mb-3 text-xl font-semibold text-slate-700">Upcoming bookings</h2>
              {upcoming.length === 0 ? (
                <p className="text-slate-400">No upcoming bookings.</p>
              ) : (
                <div className="space-y-3">
                  {upcoming.map((b) => (
                    <Row key={b.id} booking={b} onCancel={cancelBooking} />
                  ))}
                </div>
              )}
            </section>
            <section>
              <h2 className="mb-3 text-xl font-semibold text-slate-700">History</h2>
              {history.length === 0 ? (
                <p className="text-slate-400">No past bookings.</p>
              ) : (
                <div className="space-y-3">
                  {history.map((b) => (
                    <Row key={b.id} booking={b} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {showForm && (
        <FacilityForm
          initial={editing}
          onCancel={() => setShowForm(false)}
          onDone={() => { setShowForm(false); load() }}
        />
      )}
    </div>
  )
}

function Row({ booking, onCancel }) {
  const isUpcoming = booking.status === 'confirmed' && booking.date >= new Date().toISOString().slice(0, 10)
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-semibold text-slate-800">{booking.facility_name}</p>
          <p className="text-sm text-slate-500">
            {booking.customer_name} · {fmtDate(booking.date)} {fmtTime(booking.start_time)}–{fmtTime(booking.end_time)}
          </p>
        </div>
        <div className="text-right">
          <span className={`badge ${booking.status === 'cancelled' ? 'bg-red-100 text-red-700' : ''}`}>
            {booking.status}
          </span>
          <p className="mt-1 text-sm font-semibold text-brand-600">${booking.total_price}</p>
        </div>
      </div>
      {isUpcoming && onCancel && (
        <div className="mt-2 text-right">
          <button onClick={() => onCancel(booking)}
            className="text-sm font-medium text-red-600 hover:underline">
            Cancel booking
          </button>
        </div>
      )}
    </div>
  )
}
