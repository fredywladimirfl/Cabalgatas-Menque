import { MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { formatMonthEs } from '../lib/validation';
import {
  ActivityCategory,
  CATEGORY_LABELS,
  CATEGORY_SHORT_LABELS,
  ReviewRecord,
} from '../types/menque';
import { StarRating } from './StarRating';

interface ReviewsSectionProps {
  reviews: ReviewRecord[];
  loading: boolean;
  error: string | null;
  activeCategory: ActivityCategory | 'todas';
  onCategoryChange: (cat: ActivityCategory | 'todas') => void;
  onOpenNewReview: () => void;
  onEditReview: (review: ReviewRecord) => void;
  onDeleteReview: (review: ReviewRecord) => Promise<void>;
  onRetry: () => void;
}

const FILTER_OPTIONS: Array<{ value: ActivityCategory | 'todas'; label: string }> = [
  { value: 'todas', label: 'Todas' },
  { value: 'cabalgata_trekking', label: CATEGORY_SHORT_LABELS.cabalgata_trekking },
  { value: 'paseo_aire_libre', label: CATEGORY_SHORT_LABELS.paseo_aire_libre },
  { value: 'equinoterapia', label: CATEGORY_SHORT_LABELS.equinoterapia },
  { value: 'otras_actividades', label: CATEGORY_SHORT_LABELS.otras_actividades },
];

export function ReviewsSection({
  reviews,
  loading,
  error,
  activeCategory,
  onCategoryChange,
  onOpenNewReview,
  onEditReview,
  onDeleteReview,
  onRetry,
}: ReviewsSectionProps) {
  const { user, isAdmin } = useAuth();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviews) {
      counts[r.rating] = (counts[r.rating] ?? 0) + 1;
      sum += r.rating;
    }
    const avg = reviews.length > 0 ? sum / reviews.length : null;
    return { counts, avg, total: reviews.length };
  }, [reviews]);

  const handleDelete = async (review: ReviewRecord) => {
    setDeletingId(review.id);
    try {
      await onDeleteReview(review);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="resenas" className="py-16 lg:py-24 border-b border-[#E2DED6]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C56F34] mb-2">
              Calificaciones y reseñas
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
              style={{ textWrap: 'balance' }}
            >
              Lo que cuentan quienes ya nos visitaron
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenNewReview}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] focus-visible:ring-offset-2"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Escribir reseña</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Summary column */}
          <aside className="lg:col-span-4 bg-white border border-[#E2DED6] rounded-2xl p-6 sm:p-8 lg:sticky lg:top-24">
            <div className="flex items-baseline gap-2.5 mb-2">
              <span className="font-display text-5xl font-semibold text-[#0E3D3A] tabular-nums">
                {stats.avg !== null ? stats.avg.toFixed(1) : '—'}
              </span>
              <span className="text-sm text-[#55635E]">/ 5.0</span>
            </div>

            <div className="mb-2">
              <StarRating value={stats.avg ?? 0} size="md" />
            </div>

            <p className="text-sm text-[#55635E] mb-6 tabular-nums">
              {stats.total === 0
                ? 'Todavía no hay calificaciones en esta categoría.'
                : `Basado en ${stats.total} ${stats.total === 1 ? 'reseña publicada' : 'reseñas publicadas'}`}
            </p>

            <div className="space-y-2.5 border-t border-[#E2DED6] pt-5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.counts[star] ?? 0;
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-3 text-xs">
                    <span className="w-12 text-[#55635E] tabular-nums whitespace-nowrap">
                      {star} {star === 1 ? 'estrella' : 'estrellas'}
                    </span>
                    <div className="flex-1 h-2 bg-[#EFE6D8] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C56F34] rounded-full transition-transform origin-left"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-7 text-right text-[#55635E] tabular-nums">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Reviews feed */}
          <div className="lg:col-span-8">
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E9E2D6] rounded-lg mb-6"
              role="tablist"
              aria-label="Filtrar reseñas por actividad"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = activeCategory === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onCategoryChange(opt.value)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E3D3A] ${
                      active
                        ? 'bg-white text-[#0E3D3A] shadow-sm'
                        : 'text-[#55635E] hover:text-[#1A2220]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {loading ? (
              <div className="space-y-4">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#E2DED6] rounded-2xl p-6 animate-pulse space-y-3"
                  >
                    <div className="h-4 w-1/3 bg-[#E9E2D6] rounded" />
                    <div className="h-5 w-1/2 bg-[#E9E2D6] rounded" />
                    <div className="h-3 w-full bg-[#EFE6D8] rounded" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="bg-white border border-[#E2DED6] rounded-2xl p-8 text-center">
                <p className="text-sm text-[#55635E] mb-4">{error}</p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="px-4 py-2 text-sm font-semibold text-[#0E3D3A] border border-[#C9C2B6] rounded-lg hover:bg-[#F4ECE0] transition-colors cursor-pointer"
                >
                  Reintentar
                </button>
              </div>
            ) : reviews.length === 0 ? (
              <div className="bg-white border border-[#E2DED6] rounded-2xl p-10 text-center">
                <h3 className="font-display text-2xl font-semibold text-[#0E3D3A] mb-2">
                  Tu opinión ayuda a crecer a Menque
                </h3>
                <p className="text-sm sm:text-base text-[#55635E] max-w-md mx-auto mb-6 leading-relaxed">
                  Aún no hay reseñas publicadas en esta sección. Comparte tu experiencia para orientar a próximos visitantes.
                </p>
                <button
                  type="button"
                  onClick={onOpenNewReview}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Dejar la primera reseña</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2DED6] border-t border-b border-[#E2DED6]">
                {reviews.map((review) => {
                  const isOwner = Boolean(user && user.uid === review.authorId);
                  const canDelete = isOwner || isAdmin;

                  return (
                    <article key={review.id} className="py-7 first:pt-6 last:pb-6">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <span
                            className="w-9 h-9 rounded-full bg-[#0E3D3A] text-[#F4ECE0] text-xs font-semibold flex items-center justify-center shrink-0"
                            aria-hidden="true"
                          >
                            {review.authorInitials}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#1A2220] leading-tight">
                              {review.authorName}
                            </p>
                            <p className="text-xs text-[#55635E] mt-0.5">
                              <span>{CATEGORY_LABELS[review.activityCategory]}</span>
                              <span aria-hidden="true" className="mx-1.5">·</span>
                              <span>{formatMonthEs(review.visitMonth)}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <StarRating value={review.rating} size="sm" />
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => onEditReview(review)}
                              aria-label="Editar mi reseña"
                              className="p-1.5 rounded-lg text-[#55635E] hover:text-[#0E3D3A] hover:bg-[#F4ECE0] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(review)}
                              disabled={deletingId === review.id}
                              aria-label="Eliminar reseña"
                              className="p-1.5 rounded-lg text-[#55635E] hover:text-[#9A2E26] hover:bg-[#9A2E26]/10 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <h3 className="font-display text-lg font-semibold text-[#1A2220] mb-2">
                        {review.title}
                      </h3>

                      <p className="text-sm sm:text-base text-[#55635E] leading-relaxed max-w-[68ch]">
                        {review.comment}
                      </p>

                      {review.ownerReply && (
                        <div className="mt-4 rounded-xl bg-[#F4ECE0]/70 p-4 text-sm">
                          <p className="text-xs font-semibold text-[#0E3D3A] mb-1">
                            Respuesta de Cabalgatas Menque
                          </p>
                          <p className="text-[#1A2220] leading-relaxed">
                            {review.ownerReply}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
