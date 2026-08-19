import { Link } from 'react-router-dom'
import StarRating from './StarRating'

const SPORT_ICONS = {
  football: '⚽',
  basketball: '🏀',
  tennis: '🎾',
  volleyball: '🏐',
  badminton: '🏸',
  swimming: '🏊',
  padel: '🎾',
  other: '🏟️',
}

export default function FacilityCard({ facility }) {
  return (
    <Link
      to={`/facilities/${facility.id}`}
      className="card group flex flex-col overflow-hidden p-0 transition hover:shadow-md"
    >
      {facility.image_url ? (
        <img
          src={facility.image_url}
          alt={facility.name}
          className="h-40 w-full object-cover"
        />
      ) : (
        <div className="grid h-40 w-full place-items-center bg-gradient-to-br from-brand-100 to-brand-500 text-6xl">
          {SPORT_ICONS[facility.sport_type] || '🏟️'}
        </div>
      )}

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-800 group-hover:text-brand-600">
            {facility.name}
          </h3>
          <StarRating rating={facility.rating_avg} size="text-sm" />
        </div>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
          📍 {facility.location}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="badge">{facility.sport_type}</span>
          <span className="text-sm font-bold text-brand-600">
            ${facility.price_per_hour}
            <span className="text-xs font-normal text-slate-400"> /hour</span>
          </span>
        </div>
      </div>
    </Link>
  )
}
