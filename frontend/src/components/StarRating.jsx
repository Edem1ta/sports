export default function StarRating({ rating, size = 'text-lg' }) {
  const value = Math.round(rating ?? 0)
  return (
    <span className={`${size} text-amber-400`}>
      {'★'.repeat(value)}
      {'☆'.repeat(5 - value)}
      {rating ? (
        <span className="ml-1 text-sm font-medium text-slate-500">
          {Number(rating).toFixed(1)}
        </span>
      ) : (
        <span className="ml-1 text-sm font-normal text-slate-400">No reviews</span>
      )}
    </span>
  )
}
