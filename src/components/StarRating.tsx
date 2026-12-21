import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onChange?: (rating: number) => void;
  label?: string;
}

export function StarRating({
  value,
  size = 'md',
  interactive = false,
  onChange,
  label = 'Calificación',
}: StarRatingProps) {
  const iconClass = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-6 h-6' : 'w-4 h-4';

  if (!interactive) {
    return (
      <div
        className="inline-flex items-center gap-0.5 shrink-0"
        aria-label={`${value.toFixed(1)} de 5 estrellas`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = value >= star - 0.25;
          return (
            <Star
              key={star}
              className={`${iconClass} ${
                filled ? 'fill-[#C56F34] text-[#C56F34]' : 'fill-transparent text-[#C9C2B6]'
              }`}
              strokeWidth={1.75}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = value >= star;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} ${star === 1 ? 'estrella' : 'estrellas'}`}
            onClick={() => onChange?.(star)}
            className="p-1.5 rounded-lg hover:bg-[#F4ECE0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E3D3A] cursor-pointer"
          >
            <Star
              className={`${iconClass} transition-transform ${
                active ? 'fill-[#C56F34] text-[#C56F34] scale-105' : 'fill-transparent text-[#A8A095]'
              }`}
              strokeWidth={1.75}
            />
          </button>
        );
      })}
    </div>
  );
}
