import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getApiError } from '../api'

const fmtTime = (t) => (t || '').slice(0, 5)
const fmtDate = (d) =>
  new Date(d + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric',
  })

/* ---------- Booking row used for both sections ---------- */
function BookingRow({ booking, showReview, onCancel, onReview }) {
  const isUpcoming = booking.status === 'confirmed' && booking.date >= new Date().toISOString().slice(0, 10)
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-slate-800">{booking.facility_name}</p>
          <p className="text-sm text-slate-500">
            {fmtDate(booking.date)} · {fmtTime(booking.start_time)}–{fmtTime(booking.end_time)}
          </p>
          <p className="mt-1 text-sm text-slate-400">📍 {booking.facility_location}</p>
        </div>
        <div className="text-right">
          <span className={`badge ${booking.status === 'cancelled' ? 'bg-red-100 text-red-700' : ''}`}>
            {booking.status}
          </span>
          <p className="mt-1 text-sm font-semibold text-brand-600">${booking.total_price}</p>
        </div>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        {isUpcoming && (
          <button
            onClick={() => onCancel(booking)}
            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            Cancel
          </button>
        )}
        {showReview && booking.status === 'completed' && (
          <button
            onClick={() => onReview(booking)}
            className="btn-primary px-3 py-1.5 text-sm"
          >
            ⭐ Review
          </button>
        )}
      </div>
    </div>
  )
}

/* ---------- Review modal ---------- */
function ReviewModal({ booking, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      await api.post('/reviews/', {
        facility: booking.facility,
        rating,
        comment,
      })
      onSubmitted()
      onClose()
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-800">Review {booking.facility_name}</h3>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <div>
            <label className="label">Rating</label>
            <div className="flex gap-1 text-3xl">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className={n <= rating ? 'text-amber-400' : 'text-slate-300'}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Comment (optional)</label>
            <textarea className="input min-h-[80px]" value={comment}
              onChange={(e) => setComment(e.target.value)} />
          </div>
          {error && <p className="error-text">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Submitting…' : 'Submit review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ---------- Main dashboard ---------- */
export default function Dashboard() {
  const [upcoming, setUpcoming] = useState([])
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reviewTarget, setReviewTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [up, hist] = await Promise.all([
        api.get('/bookings/', { params: { status: 'upcoming' } }),
        api.get('/bookings/', { params: { status: 'history' } }),
      ])
      setUpcoming(up.data)
      setHistory(hist.data)
    } catch (err) {
      setError(getApiError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const cancelBooking = async (booking) => {
    if (!window.confirm(`Cancel your booking at ${booking.facility_name}?`)) return
    try {
      await api.post(`/bookings/${booking.id}/cancel/`)
      setNotice('Booking cancelled.')
      load()
    } catch (err) {
      setError(getApiError(err))
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-800">My bookings</h1>
      {notice && <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
      {error && <p className="error-text mt-4">{error}</p>}

      {loading ? (
        <p className="mt-6 text-slate-400">Loading…</p>
      ) : (
        <>
          {/* Upcoming */}
          <section className="mt-8">
            <h2 className="mb-3 text-xl font-semibold text-slate-700">Upcoming</h2>
            {upcoming.length === 0 ? (
              <EmptyState message="No upcoming bookings." link="/facilities" linkText="Browse facilities" />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {upcoming.map((b) => (
                  <BookingRow key={b.id} booking={b}
                    onCancel={cancelBooking} onReview={setReviewTarget} />
                ))}
              </div>
            )}
          </section>

          {/* History */}
          <section className="mt-10">
            <h2 className="mb-3 text-xl font-semibold text-slate-700">History</h2>
            {history.length === 0 ? (
              <p className="text-slate-400">No bookings yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {history.map((b) => (
                  <BookingRow key={b.id} booking={b} showReview
                    onCancel={cancelBooking} onReview={setReviewTarget} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {reviewTarget && (
        <ReviewModal
          booking={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onSubmitted={() => setNotice('Review submitted — thank you!')}
        />
      )}
    </div>
  )
}

function EmptyState({ message, link, linkText }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center">
      <p className="text-slate-400">{message}</p>
      <Link to={link} className="btn-primary mt-3 inline-flex">{linkText}</Link>
    </div>
  )
}
