import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { createReview, updateOwnReview } from '../lib/firestoreService';
import { getCurrentMonthStr, LIMITS } from '../lib/validation';
import { ActivityCategory, CATEGORY_LABELS, ReviewRecord } from '../types/menque';
import { StarRating } from './StarRating';

interface ReviewModalProps {
  open: boolean;
  editingReview: ReviewRecord | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function ReviewModal({ open, editingReview, onClose, onSaved }: ReviewModalProps) {
  const { user, signInWithGoogle, signingIn, authError } = useAuth();
  const [authorName, setAuthorName] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('cabalgata_trekking');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [visitMonth, setVisitMonth] = useState(getCurrentMonthStr());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingReview) {
      setAuthorName(editingReview.authorName);
      setCategory(editingReview.activityCategory);
      setRating(editingReview.rating);
      setTitle(editingReview.title);
      setComment(editingReview.comment);
      setVisitMonth(editingReview.visitMonth);
    } else {
      setAuthorName((user?.displayName ?? '').slice(0, LIMITS.authorNameMax));
      setCategory('cabalgata_trekking');
      setRating(5);
      setTitle('');
      setComment('');
      setVisitMonth(getCurrentMonthStr());
    }
  }, [open, editingReview, user]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setSubmitting(true);

    try {
      if (editingReview) {
        await updateOwnReview(editingReview.id, {
          activityCategory: category,
          rating,
          title,
          comment,
          visitMonth,
        });
      } else {
        await createReview(user, {
          authorName: authorName || user.displayName || 'Visitante',
          activityCategory: category,
          rating,
          title,
          comment,
          visitMonth,
        });
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu reseña. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingReview ? 'Editar reseña' : 'Escribir reseña'}
      className="fixed inset-0 z-50 bg-[#092B29]/70 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#E2DED6] rounded-2xl p-6 sm:p-8 max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0E3D3A]">
              {editingReview ? 'Editar tu reseña' : 'Comparte tu experiencia'}
            </h2>
            <p className="text-sm text-[#55635E] mt-1">
              No publicamos tu correo ni datos privados; solo tu nombre visible.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-2 -mr-2 -mt-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!user ? (
          <div className="py-6 text-center space-y-4">
            <p className="text-sm text-[#55635E] max-w-sm mx-auto leading-relaxed">
              Inicia sesión con Google para publicar una calificación verificada y poder editarla más adelante.
            </p>
            {authError && (
              <p className="text-xs text-[#9A2E26] bg-[#9A2E26]/10 rounded-lg px-3 py-2">
                {authError}
              </p>
            )}
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={signingIn}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer disabled:opacity-60"
            >
              {signingIn ? 'Abriendo Google...' : 'Continuar con Google'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <span className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                Tu calificación
              </span>
              <div className="flex items-center gap-3">
                <StarRating
                  value={rating}
                  size="lg"
                  interactive
                  onChange={setRating}
                  label="Selecciona de 1 a 5 estrellas"
                />
                <span className="text-sm font-medium text-[#55635E] tabular-nums">
                  {rating} / 5
                </span>
              </div>
            </div>

            {!editingReview && (
              <div>
                <label htmlFor="review-author" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Nombre visible
                </label>
                <input
                  id="review-author"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  minLength={LIMITS.authorNameMin}
                  maxLength={LIMITS.authorNameMax}
                  required
                  placeholder="Ej: Diego Paredes"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="review-category" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Actividad realizada
                </label>
                <select
                  id="review-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ActivityCategory)}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                >
                  {(Object.keys(CATEGORY_LABELS) as ActivityCategory[]).map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="review-month" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Mes de visita
                </label>
                <input
                  id="review-month"
                  type="month"
                  value={visitMonth}
                  onChange={(e) => setVisitMonth(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="review-title" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                Título breve
              </label>
              <input
                id="review-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                minLength={LIMITS.reviewTitleMin}
                maxLength={LIMITS.reviewTitleMax}
                required
                placeholder="Ej: Un recorrido tranquilo y muy bien guiado"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="review-comment" className="text-xs font-semibold text-[#1A2220]">
                  Tu reseña
                </label>
                <span className="text-[11px] text-[#55635E] tabular-nums">
                  {comment.length}/{LIMITS.commentMax}
                </span>
              </div>
              <textarea
                id="review-comment"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                minLength={LIMITS.commentMin}
                maxLength={LIMITS.commentMax}
                required
                placeholder="Cuéntanos qué te pareció la ruta, los caballos, el entorno y la atención."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A] resize-none"
              />
            </div>

            {error && (
              <p className="text-xs text-[#9A2E26] bg-[#9A2E26]/10 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#55635E] hover:text-[#1A2220] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {submitting
                  ? 'Guardando...'
                  : editingReview
                  ? 'Guardar cambios'
                  : 'Publicar reseña'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
