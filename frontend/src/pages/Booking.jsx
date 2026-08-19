import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { getApiError } from '../api'

const fmt = (t) => (t || '').slice(0, 5)

function addHours(start, hours) {
  const [h, m] = start.split(':').map(Number)
  return `${String((h + hours) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export default function Booking() {
  const { facilityId } = useParams()
  const [facility, setFacility] = useState(null)
  const [date, setDate] = useState('')
  const [slots, setSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [start, setStart] = useState('')
  const [hours, setHours] = useState(1)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)

  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    api
      .get(`/facilities/${facilityId}/`)
      .then((res) => setFacility(res.data))
      .catch((err) => setError(getApiError(err)))
  }, [facilityId])

  useEffect(() => {
    if (!date) {
      setSlots([])
      setStart('')
      return
    }
    setLoadingSlots(true)
    setError('')
    api
      .get('/bookings/slots/', { params: { facility: facilityId, date } })
      .then((res) => setSlots(res.data))
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoadingSlots(false))
  }, [date, facilityId])

  // How many consecutive free hours follow the chosen start slot
  const maxHours = useMemo(() => {
    const idx = slots.findIndex((s) => s.start === start)
    if (idx === -1) return 1
    let count = 1
    for (let i = idx + 1; i < slots.length; i++) {
      if (slots[i].start === slots[i - 1].end) count++
      else break
    }
    return count
  }, [slots, start])

  useEffect(() => {
    setHours(1) // reset when the start slot changes
  }, [start])

  const totalPrice = facility && start ? Number(facility.price_per_hour) * hours : 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    const end = addHours(start, hours)
    try {
      const { data } = await api.post('/bookings/', {
        facility: facilityId,
        date,
        start_time: start,
        end_time: end,
      })
      setSuccess(data)
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (error && !facility) return <p className="error-text">{error}</p>
  if (!facility) return <p className="text-slate-400">Loading facility…</p>

  // Confirmation screen
  if (success) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <div className="card">
          <div className="text-5xl">✅</div>
          <h1 className="mt-3 text-2xl font-bold text-slate-800">Booking confirmed!</h1>
          <div className="mt-4 space-y-1 rounded-xl bg-slate-50 p-4 text-left text-sm">
            <p><span className="font-semibold">Facility:</span> {success.facility_name}</p>
            <p><span className="font-semibold">Date:</span> {success.date}</p>
            <p><span className="font-semibold">Time:</span> {fmt(success.start_time)} – {fmt(success.end_time)}</p>
            <p><span className="font-semibold">Total:</span> ${success.total_price}</p>
          </div>
          <Link to="/dashboard" className="btn-primary mt-5 w-full">Go to my bookings</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-800">Book {facility.name}</h1>
      <p className="mt-1 text-sm text-slate-500">
        {facility.location} · ${facility.price_per_hour}/hour · Open {fmt(facility.opening_time)}–{fmt(facility.closing_time)}
      </p>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-6">
        {/* Step 1: date */}
        <div>
          <label className="label">1. Choose a date</label>
          <input
            type="date"
            className="input max-w-xs"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        {/* Step 2: time slot */}
        <div>
          <label className="label">2. Choose a start time</label>
          {!date ? (
            <p className="text-sm text-slate-400">Pick a date first.</p>
          ) : loadingSlots ? (
            <p className="text-sm text-slate-400">Loading available slots…</p>
          ) : slots.length === 0 ? (
            <p className="text-sm text-amber-600">No free slots on this date — try another day.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => (
                <button
                  key={s.start}
                  type="button"
                  onClick={() => setStart(s.start)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    start === s.start
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400'
                  }`}
                >
                  {s.start}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Step 3: duration */}
        {start && (
          <div>
            <label className="label">3. Duration (max {maxHours}h on this day)</label>
            <select className="input max-w-[160px]" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
              {Array.from({ length: maxHours }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n} hour{n > 1 ? 's' : ''}</option>
              ))}
            </select>
            <p className="mt-2 text-sm text-slate-500">
              {start} – {addHours(start, hours)} · {hours}h × ${facility.price_per_hour}
            </p>
          </div>
        )}

        {error && <p className="error-text">{error}</p>}

        {/* Step 4: confirm */}
        {start && (
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div>
              <p className="text-sm text-slate-500">Total price</p>
              <p className="text-2xl font-extrabold text-brand-600">${totalPrice.toFixed(2)}</p>
            </div>
            <button type="submit" className="btn-primary px-8 py-3 text-base" disabled={submitting}>
              {submitting ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
