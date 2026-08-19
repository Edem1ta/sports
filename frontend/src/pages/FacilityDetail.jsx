import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../api'
import StarRating from '../components/StarRating'
import { useAuth } from '../context/AuthContext'

const fmt = (t) => (t || '').slice(0, 5)

export default function FacilityDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [facility, setFacility] = useState(null)
  const [reviews, setReviews] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get(`/facilities/${id}/`), api.get('/reviews/', { params: { facility: id } })])
      .then(([f, r]) => {
        setFacility(f.data)
        setReviews(r.data)
      })
      .catch(() => setError('Could not load this facility.'))
  }, [id])

  if (error) return <p className="error-text">{error}</p>
  if (!facility) return <p className="text-slate-400">Loading facility…</p>

  const bookLink = user ? `/book/${facility.id}` : '/login'

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      {/* Left: details */}
      <div className="lg:col-span-2">
        {facility.image_url ? (
          <img src={facility.image_url} alt={facility.name}
            className="h-72 w-full rounded-2xl object-cover" />
        ) : (
          <div className="grid h-72 w-full place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-brand-500 text-8xl">🏟️</div>
        )}

        <div className="mt-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-slate-800">{facility.name}</h1>
            <StarRating rating={facility.rating_avg} size="text-2xl" />
          </div>
          <p className="mt-2 text-slate-500">📍 {facility.location}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="badge">{facility.sport_type}</span>
            <span className="badge">Open {fmt(facility.opening_time)} – {fmt(facility.closing_time)}</span>
            <span className="badge">Listed by {facility.owner}</span>
          </div>
          <p className="mt-4 whitespace-pre-line text-slate-600">{facility.description}</p>
        </div>

        {/* Reviews */}
        <div className="mt-8">
          <h2 className="text-xl font-bold text-slate-800">
            Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">No reviews yet — be the first after your visit!</p>
          ) : (
            <div className="mt-4 space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{r.customer_name}</span>
                    <StarRating rating={r.rating} size="text-sm" />
                  </div>
                  {r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: booking panel */}
      <div className="card h-fit lg:sticky lg:top-24">
        <p className="text-sm text-slate-500">Price</p>
        <p className="text-3xl font-extrabold text-brand-600">
          ${facility.price_per_hour}
          <span className="text-base font-normal text-slate-400"> /hour</span>
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Hours: {fmt(facility.opening_time)} – {fmt(facility.closing_time)}
        </p>
        <Link to={bookLink} className="btn-primary mt-5 w-full py-3 text-base">
          {user ? 'Book this facility' : 'Log in to book'}
        </Link>
        <p className="mt-3 text-center text-xs text-slate-400">
          Free cancellation up to the day before.
        </p>
      </div>
    </div>
  )
}
