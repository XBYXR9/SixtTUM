interface StarRatingProps {
  value: number;
  max?: number;
}

export function StarRating({ value, max = 5 }: StarRatingProps) {
  return (
    <div className="star-rating" aria-label={`Rating: ${value} out of ${max}`}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < value;
        return (
          <span key={i} className={filled ? 'star star-filled' : 'star star-empty'}>
            ★
          </span>
        );
      })}
    </div>
  );
}
