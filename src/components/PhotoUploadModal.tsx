import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { ImagePlus, Link2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { createExternalUrlPhoto, createUploadedPhoto } from '../lib/firestoreService';
import { CompressedImageResult, compressImageForGallery } from '../lib/imageCompressor';
import { getCurrentMonthStr, LIMITS, REGEX } from '../lib/validation';
import { ActivityCategory, CATEGORY_LABELS } from '../types/menque';

interface PhotoUploadModalProps {
  open: boolean;
  onClose: () => void;
  onUploaded: () => Promise<void>;
  defaultCategory?: ActivityCategory;
}

export function PhotoUploadModal({
  open,
  onClose,
  onUploaded,
  defaultCategory = 'cabalgata_trekking',
}: PhotoUploadModalProps) {
  const { user, signInWithGoogle, signingIn, authError } = useAuth();
  const [sourceType, setSourceType] = useState<'upload' | 'url'>('upload');
  const [authorName, setAuthorName] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<ActivityCategory>(defaultCategory);
  const [takenMonth, setTakenMonth] = useState(getCurrentMonthStr());
  const [externalUrl, setExternalUrl] = useState('');
  const [compressed, setCompressed] = useState<CompressedImageResult | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCategory(defaultCategory);
    setError(null);
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName.slice(0, LIMITS.authorNameMax));
    }
  }, [open, defaultCategory, user, authorName]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const result = await compressImageForGallery(file);
      setCompressed(result);
    } catch (err) {
      setCompressed(null);
      setError(err instanceof Error ? err.message : 'No se pudo procesar la foto.');
    } finally {
      setCompressing(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setCaption('');
    setExternalUrl('');
    setCompressed(null);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);

    if (title.trim().length < LIMITS.titleMin) {
      setError('Escribe un título corto para tu foto.');
      return;
    }

    if (sourceType === 'upload' && !compressed) {
      setError('Selecciona una imagen desde tu dispositivo.');
      return;
    }

    if (sourceType === 'url' && !REGEX.httpsUrl.test(externalUrl.trim())) {
      setError('Ingresa un enlace válido que comience con https://');
      return;
    }

    setSubmitting(true);
    try {
      if (sourceType === 'upload' && compressed) {
        await createUploadedPhoto(user, {
          authorName: authorName || user.displayName || 'Visitante',
          title,
          caption,
          activityCategory: category,
          takenMonth,
          compressed,
        });
      } else {
        await createExternalUrlPhoto(user, {
          authorName: authorName || user.displayName || 'Visitante',
          title,
          caption,
          activityCategory: category,
          takenMonth,
          externalUrl,
        });
      }
      await onUploaded();
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar la foto. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Subir foto a la galería"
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
              Subir foto a la galería
            </h2>
            <p className="text-sm text-[#55635E] mt-1">
              Comparte recuerdos de tus cabalgatas, paseos o equinoterapia.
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
              Inicia sesión con tu cuenta de Google para subir fotografías reales y poder administrarlas cuando lo necesites.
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
            <div className="inline-flex p-1 bg-[#F4ECE0] rounded-lg w-full">
              <button
                type="button"
                onClick={() => {
                  setSourceType('upload');
                  setError(null);
                }}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  sourceType === 'upload'
                    ? 'bg-white text-[#0E3D3A] shadow-sm'
                    : 'text-[#55635E] hover:text-[#1A2220]'
                }`}
              >
                <ImagePlus className="w-4 h-4" />
                <span>Desde dispositivo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceType('url');
                  setError(null);
                }}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  sourceType === 'url'
                    ? 'bg-white text-[#0E3D3A] shadow-sm'
                    : 'text-[#55635E] hover:text-[#1A2220]'
                }`}
              >
                <Link2 className="w-4 h-4" />
                <span>Desde enlace HTTPS</span>
              </button>
            </div>

            {sourceType === 'upload' ? (
              <div>
                <label className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Archivo de imagen (JPG, PNG o WebP)
                </label>
                <label className="flex flex-col items-center justify-center border border-dashed border-[#C9C2B6] rounded-xl p-5 bg-[#FAF9F6] hover:bg-[#F4ECE0]/50 transition-colors cursor-pointer text-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  {compressing ? (
                    <p className="text-sm text-[#55635E]">Optimizando imagen...</p>
                  ) : compressed ? (
                    <div className="w-full space-y-2">
                      <img
                        src={compressed.dataUrl}
                        alt="Vista previa de la foto seleccionada"
                        className="w-full max-h-48 object-cover rounded-lg"
                      />
                      <p className="text-xs text-[#55635E] tabular-nums">
                        Lista para publicar ({compressed.width}×{compressed.height} px ·{' '}
                        {Math.round(compressed.byteSize / 1024)} KB) — haz clic para cambiar
                      </p>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="w-6 h-6 text-[#0E3D3A] mb-2" />
                      <span className="text-sm font-medium text-[#0E3D3A]">
                        Seleccionar fotografía
                      </span>
                      <span className="text-xs text-[#55635E] mt-1">
                        Se optimiza automáticamente para cargar rápido en celulares.
                      </span>
                    </>
                  )}
                </label>
              </div>
            ) : (
              <div>
                <label htmlFor="photo-external-url" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Enlace directo de la imagen (https://)
                </label>
                <input
                  id="photo-external-url"
                  type="url"
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  maxLength={LIMITS.externalUrlMax}
                  placeholder="https://ejemplo.com/mi-foto.jpg"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="photo-category" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Actividad
                </label>
                <select
                  id="photo-category"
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
                <label htmlFor="photo-month" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Mes de la foto
                </label>
                <input
                  id="photo-month"
                  type="month"
                  value={takenMonth}
                  onChange={(e) => setTakenMonth(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="photo-author" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                Tu nombre visible
              </label>
              <input
                id="photo-author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                minLength={LIMITS.authorNameMin}
                maxLength={LIMITS.authorNameMax}
                required
                placeholder="Ej: Camila Soto"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
              />
            </div>

            <div>
              <label htmlFor="photo-title" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                Título de la foto
              </label>
              <input
                id="photo-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                minLength={LIMITS.titleMin}
                maxLength={LIMITS.titleMax}
                required
                placeholder="Ej: Atardecer cruzando el sendero principal"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="photo-caption" className="text-xs font-semibold text-[#1A2220]">
                  Descripción (opcional)
                </label>
                <span className="text-[11px] text-[#55635E] tabular-nums">
                  {caption.length}/{LIMITS.captionMax}
                </span>
              </div>
              <textarea
                id="photo-caption"
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={LIMITS.captionMax}
                placeholder="Cuenta brevemente dónde fue tomada o qué vivieron ese día."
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
                disabled={submitting || compressing}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? 'Publicando...' : 'Publicar foto'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
