import { Camera, Heart, Image as ImageIcon, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { fetchPhotoMediaDataUrl } from '../lib/firestoreService';
import { formatMonthEs } from '../lib/validation';
import {
  ActivityCategory,
  CATEGORY_LABELS,
  CATEGORY_SHORT_LABELS,
  PhotoRecord,
} from '../types/menque';

interface GallerySectionProps {
  photos: PhotoRecord[];
  loading: boolean;
  error: string | null;
  activeCategory: ActivityCategory | 'todas';
  onCategoryChange: (cat: ActivityCategory | 'todas') => void;
  likedPhotoIds: Set<string>;
  onToggleLike: (photo: PhotoRecord) => Promise<void>;
  onDeletePhoto: (photo: PhotoRecord) => Promise<void>;
  onOpenUpload: () => void;
  onRetry: () => void;
}

const FILTER_OPTIONS: Array<{ value: ActivityCategory | 'todas'; label: string }> = [
  { value: 'todas', label: 'Todas' },
  { value: 'cabalgata_trekking', label: CATEGORY_SHORT_LABELS.cabalgata_trekking },
  { value: 'paseo_aire_libre', label: CATEGORY_SHORT_LABELS.paseo_aire_libre },
  { value: 'equinoterapia', label: CATEGORY_SHORT_LABELS.equinoterapia },
  { value: 'otras_actividades', label: CATEGORY_SHORT_LABELS.otras_actividades },
];

function PhotoImage({
  photo,
  className,
}: {
  photo: PhotoRecord;
  className: string;
}) {
  const [src, setSrc] = useState<string | null>(
    photo.sourceType === 'url' ? photo.externalUrl : null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (photo.sourceType === 'url') {
      setSrc(photo.externalUrl || null);
      return;
    }

    fetchPhotoMediaDataUrl(photo)
      .then((url) => {
        if (!active) return;
        if (url) setSrc(url);
        else setFailed(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
    };
  }, [photo]);

  if (failed || (!src && photo.sourceType === 'url')) {
    return (
      <div
        className={`${className} bg-[#EFE6D8] flex flex-col items-center justify-center p-4 text-center text-[#55635E]`}
      >
        <ImageIcon className="w-6 h-6 mb-2 opacity-70" />
        <span className="text-xs font-medium line-clamp-2">{photo.title}</span>
      </div>
    );
  }

  if (!src) {
    return <div className={`${className} bg-[#EFE6D8] animate-pulse`} aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      alt={photo.title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function GallerySection({
  photos,
  loading,
  error,
  activeCategory,
  onCategoryChange,
  likedPhotoIds,
  onToggleLike,
  onDeletePhoto,
  onOpenUpload,
  onRetry,
}: GallerySectionProps) {
  const { user, isAdmin } = useAuth();
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoRecord | null>(null);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxPhoto]);

  const handleLikeClick = async (photo: PhotoRecord) => {
    setLikingId(photo.id);
    try {
      await onToggleLike(photo);
    } finally {
      setLikingId(null);
    }
  };

  const handleDeleteClick = async (photo: PhotoRecord) => {
    setDeletingId(photo.id);
    try {
      await onDeletePhoto(photo);
      if (lightboxPhoto?.id === photo.id) {
        setLightboxPhoto(null);
      }
    } finally {
      setDeletingId(null);
    }
  };

  const activeLightbox = lightboxPhoto
    ? photos.find((p) => p.id === lightboxPhoto.id) ?? null
    : null;

  return (
    <section id="galeria" className="py-16 lg:py-24 bg-[#F4ECE0]/45 border-b border-[#E2DED6]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C56F34] mb-2">
              Galería comunitaria
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
              style={{ textWrap: 'balance' }}
            >
              Momentos reales de cada salida
            </h2>
            <p className="text-sm sm:text-base text-[#55635E] mt-3 max-w-[58ch] leading-relaxed">
              Sube fotografías desde tu celular o computador para mostrar senderos, caballos, atardeceres y sesiones de equinoterapia.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] focus-visible:ring-offset-2"
          >
            <Upload className="w-4 h-4" />
            <span>Subir foto</span>
          </button>
        </div>

        {/* Interactive filter bar */}
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E9E2D6] rounded-lg mb-8"
          role="tablist"
          aria-label="Filtrar fotos por actividad"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E2DED6] rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#E9E2D6]" />
                <div className="p-5 space-y-2.5">
                  <div className="h-4 w-2/3 bg-[#E9E2D6] rounded" />
                  <div className="h-3 w-1/2 bg-[#EFE6D8] rounded" />
                </div>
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
        ) : photos.length === 0 ? (
          <div className="bg-white border border-[#E2DED6] rounded-2xl p-10 sm:p-14 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#F4ECE0] text-[#0E3D3A] flex items-center justify-center mx-auto mb-4">
              <Camera className="w-6 h-6" strokeWidth={1.7} />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#0E3D3A] mb-2">
              {activeCategory === 'todas'
                ? 'Aún no hay fotos publicadas'
                : `Aún no hay fotos en ${CATEGORY_LABELS[activeCategory]}`}
            </h3>
            <p className="text-sm sm:text-base text-[#55635E] max-w-md mx-auto mb-6 leading-relaxed">
              Sé la primera persona en compartir una imagen de tus cabalgatas, paseos al aire libre o sesiones en Menque.
            </p>
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Subir primera foto</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {photos.map((photo) => {
              const liked = likedPhotoIds.has(photo.id);
              const canDelete = Boolean(user && (user.uid === photo.authorId || isAdmin));

              return (
                <article
                  key={photo.id}
                  className="bg-white border border-[#E2DED6] rounded-2xl overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    className="block w-full text-left overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C56F34] group"
                    aria-label={`Ampliar foto: ${photo.title}`}
                  >
                    <PhotoImage
                      photo={photo}
                      className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="p-5 flex flex-col flex-1">
                    <p className="text-xs text-[#55635E] mb-2">
                      <span>{CATEGORY_SHORT_LABELS[photo.activityCategory]}</span>
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span>{formatMonthEs(photo.takenMonth)}</span>
                      {photo.isFeatured && (
                        <>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-semibold text-[#C56F34]">Destacada</span>
                        </>
                      )}
                    </p>

                    <h3 className="font-display text-lg font-semibold text-[#1A2220] mb-1.5 leading-snug">
                      {photo.title}
                    </h3>

                    {photo.caption && (
                      <p className="text-sm text-[#55635E] line-clamp-2 leading-relaxed mb-4">
                        {photo.caption}
                      </p>
                    )}

                    <div className="mt-auto pt-3 border-t border-[#E2DED6]/80 flex items-center justify-between gap-3">
                      <span className="text-xs text-[#55635E] truncate">
                        Por {photo.authorName}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLikeClick(photo)}
                          disabled={likingId === photo.id}
                          aria-pressed={liked}
                          aria-label={liked ? 'Quitar me gusta' : 'Me gusta'}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] ${
                            liked
                              ? 'text-[#C56F34] bg-[#C56F34]/10'
                              : 'text-[#55635E] hover:bg-[#F4ECE0] hover:text-[#1A2220]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${liked ? 'fill-[#C56F34]' : ''}`}
                            strokeWidth={1.9}
                          />
                          <span>{photo.likeCount}</span>
                        </button>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(photo)}
                            disabled={deletingId === photo.id}
                            aria-label={`Eliminar foto ${photo.title}`}
                            className="p-1.5 rounded-lg text-[#55635E] hover:text-[#9A2E26] hover:bg-[#9A2E26]/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9A2E26]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {activeLightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightbox.title}
          className="fixed inset-0 z-50 bg-[#092B29]/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="lg:col-span-8 bg-[#092B29] flex items-center justify-center max-h-[55vh] lg:max-h-[85vh]">
              <PhotoImage
                photo={activeLightbox}
                className="w-full h-full max-h-[55vh] lg:max-h-[85vh] object-contain"
              />
            </div>

            <div className="lg:col-span-4 p-6 flex flex-col overflow-y-auto">
              <div className="flex items-start justify-between gap-4 mb-4">
                <p className="text-xs text-[#55635E]">
                  <span>{CATEGORY_LABELS[activeLightbox.activityCategory]}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{formatMonthEs(activeLightbox.takenMonth)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="Cerrar vista ampliada"
                  className="p-2 -mr-2 -mt-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] hover:text-[#1A2220] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <h3 className="font-display text-2xl font-semibold text-[#0E3D3A] mb-3">
                {activeLightbox.title}
              </h3>

              {activeLightbox.caption && (
                <p className="text-sm text-[#55635E] leading-relaxed mb-6">
                  {activeLightbox.caption}
                </p>
              )}

              <p className="text-xs text-[#55635E] mb-6">
                Compartida por <span className="font-medium text-[#1A2220]">{activeLightbox.authorName}</span>
              </p>

              <div className="mt-auto pt-4 border-t border-[#E2DED6] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleLikeClick(activeLightbox)}
                  disabled={likingId === activeLightbox.id}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums ${
                    likedPhotoIds.has(activeLightbox.id)
                      ? 'bg-[#C56F34] text-white'
                      : 'bg-[#F4ECE0] text-[#0E3D3A] hover:bg-[#E9E2D6]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${likedPhotoIds.has(activeLightbox.id) ? 'fill-white' : ''}`}
                  />
                  <span>{activeLightbox.likeCount}</span>
                </button>

                {user && (user.uid === activeLightbox.authorId || isAdmin) && (
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(activeLightbox)}
                    disabled={deletingId === activeLightbox.id}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#9A2E26] hover:bg-[#9A2E26]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
