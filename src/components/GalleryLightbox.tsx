import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  PointerEvent as ReactPointerEvent,
  TouchEvent as ReactTouchEvent,
  WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { fetchPhotoMediaDataUrl } from '../lib/firestoreService';
import { formatMonthEs } from '../lib/validation';
import { CATEGORY_LABELS, PhotoRecord } from '../types/menque';

type SlideDirection = 'initial' | 'next' | 'prev';

interface GalleryLightboxProps {
  photos: PhotoRecord[];
  activeIndex: number;
  likedPhotoIds: Set<string>;
  canDelete: (photo: PhotoRecord) => boolean;
  likingId: string | null;
  deletingId: string | null;
  onSelectIndex: (index: number) => void;
  onToggleLike: (photo: PhotoRecord) => Promise<void>;
  onDelete: (photo: PhotoRecord) => Promise<void>;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

function LightboxPhotoAsset({
  photo,
  className,
  draggable = false,
}: {
  photo: PhotoRecord;
  className: string;
  draggable?: boolean;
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
        className={`${className} bg-[#0E3D3A]/60 flex flex-col items-center justify-center p-6 text-center text-[#D7E1DD]`}
      >
        <ImageIcon className="w-8 h-8 mb-2 opacity-75" />
        <span className="text-sm font-medium">{photo.title}</span>
      </div>
    );
  }

  if (!src) {
    return (
      <div
        className={`${className} bg-[#13423F] animate-pulse`}
        aria-hidden="true"
      />
    );
  }

  return (
    <img
      src={src}
      alt={photo.title}
      referrerPolicy="no-referrer"
      draggable={draggable}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function GalleryLightbox({
  photos,
  activeIndex,
  likedPhotoIds,
  canDelete,
  likingId,
  deletingId,
  onSelectIndex,
  onToggleLike,
  onDelete,
  onClose,
}: GalleryLightboxProps) {
  const [closing, setClosing] = useState(false);
  const [direction, setDirection] = useState<SlideDirection>('initial');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const activeThumbRef = useRef<HTMLButtonElement>(null);

  const total = photos.length;
  const safeIndex = total > 0 ? Math.min(Math.max(0, activeIndex), total - 1) : 0;
  const photo = photos[safeIndex];

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  const triggerClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      onClose();
    }, 180);
  }, [closing, onClose]);

  const navigateTo = useCallback(
    (nextIdx: number, dir: SlideDirection) => {
      if (total <= 1) return;
      const wrapped = (nextIdx + total) % total;
      if (wrapped === safeIndex) return;
      resetZoom();
      setDirection(dir);
      onSelectIndex(wrapped);
    },
    [total, safeIndex, resetZoom, onSelectIndex]
  );

  const goPrev = useCallback(() => {
    navigateTo(safeIndex - 1, 'prev');
  }, [navigateTo, safeIndex]);

  const goNext = useCallback(() => {
    navigateTo(safeIndex + 1, 'next');
  }, [navigateTo, safeIndex]);

  const applyZoom = useCallback((nextZoomRaw: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoomRaw.toFixed(2))));
    setZoom(clamped);
    if (clamped <= 1) {
      setPan({ x: 0, y: 0 });
    } else {
      // Keep pan bounded as zoom decreases
      const maxOffset = (clamped - 1) * 260;
      setPan((prev) => ({
        x: Math.min(maxOffset, Math.max(-maxOffset, prev.x)),
        y: Math.min(maxOffset, Math.max(-maxOffset, prev.y)),
      }));
    }
  }, []);

  // Lock body scroll while lightbox is mounted
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Keep active thumbnail visible in strip
  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [safeIndex]);

  // Keyboard shortcuts: Escape, Arrows, +, -, 0
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(zoom + ZOOM_STEP);
      } else if (e.key === '-') {
        e.preventDefault();
        applyZoom(zoom - ZOOM_STEP);
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [triggerClose, goPrev, goNext, applyZoom, zoom, resetZoom]);

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    // Allow smooth wheel zoom directly on the image stage
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.3 : -0.3;
    applyZoom(zoom + delta);
  };

  const handleDoubleClick = () => {
    if (zoom > 1) {
      resetZoom();
    } else {
      applyZoom(2);
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= 1 || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current || zoom <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    const maxOffsetX = (zoom - 1) * (stageRef.current?.clientWidth ? stageRef.current.clientWidth * 0.42 : 280);
    const maxOffsetY = (zoom - 1) * (stageRef.current?.clientHeight ? stageRef.current.clientHeight * 0.42 : 220);
    setPan({
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, dragStartRef.current.panX + dx)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, dragStartRef.current.panY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (zoom > 1 || e.touches.length !== 1) {
      touchStartXRef.current = null;
      return;
    }
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (zoom > 1 || touchStartXRef.current === null || touchStartYRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dx = endX - touchStartXRef.current;
    const dy = endY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  if (!photo) return null;

  const slideAnimClass =
    direction === 'next'
      ? 'animate-lightbox-slide-next'
      : direction === 'prev'
        ? 'animate-lightbox-slide-prev'
        : 'animate-lightbox-zoom-enter';

  const liked = likedPhotoIds.has(photo.id);
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista ampliada: ${photo.title}`}
      className={`fixed inset-0 z-50 bg-[#061D1C]/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 ${
        closing ? 'animate-lightbox-backdrop-out' : 'animate-lightbox-backdrop-in'
      }`}
      onClick={triggerClose}
    >
      <div
        className={`relative max-w-6xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 max-h-[92vh] ${
          closing ? 'animate-lightbox-dialog-out' : 'animate-lightbox-dialog-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Interactive Zoomable & Slidable Photo Stage */}
        <div className="lg:col-span-8 bg-[#082220] flex flex-col min-h-0">
          <div
            ref={stageRef}
            onWheel={handleWheel}
            onDoubleClick={handleDoubleClick}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`relative flex-1 min-h-[260px] h-[50vh] sm:h-[56vh] lg:h-[70vh] overflow-hidden flex items-center justify-center select-none ${
              zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
            }`}
            style={{ touchAction: zoom > 1 ? 'none' : 'pan-y' }}
          >
            {/* Top floating bar: Photo Counter + Zoom Controls */}
            <div
              className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none"
              onClick={(e) => e.stopPropagation()}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              <span className="pointer-events-auto inline-flex items-center px-2.5 py-1 rounded-full bg-[#092B29]/80 backdrop-blur-sm border border-white/15 text-xs font-semibold text-[#FAF3E8] tabular-nums">
                {safeIndex + 1} / {total}
              </span>

              <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-xl bg-[#092B29]/82 backdrop-blur-sm border border-white/15 text-[#FAF3E8]">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - ZOOM_STEP)}
                  disabled={zoom <= MIN_ZOOM}
                  aria-label="Alejar foto"
                  title="Alejar (-)"
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-1.5 text-[11px] font-semibold tabular-nums min-w-[40px] text-center">
                  {zoomPercent}%
                </span>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + ZOOM_STEP)}
                  disabled={zoom >= MAX_ZOOM}
                  aria-label="Acercar foto"
                  title="Acercar (+)"
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {zoom > 1 && (
                  <button
                    type="button"
                    onClick={resetZoom}
                    aria-label="Restablecer zoom"
                    title="Restablecer zoom (0)"
                    className="p-1.5 rounded-lg hover:bg-white/15 transition-colors cursor-pointer text-[#F0B078]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Keyed animated slide wrapper */}
            <div
              key={photo.id}
              className={`w-full h-full flex items-center justify-center ${slideAnimClass}`}
            >
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: isDragging
                    ? 'none'
                    : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                  willChange: 'transform',
                }}
              >
                <LightboxPhotoAsset
                  photo={photo}
                  className="max-w-full max-h-full w-full h-full object-contain pointer-events-none"
                />
              </div>
            </div>

            {/* Prev / Next slide buttons */}
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                  aria-label="Foto anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#092B29]/80 hover:bg-[#0E3D3A] backdrop-blur-sm border border-white/20 text-[#FAF3E8] flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  onDoubleClick={(e) => e.stopPropagation()}
                  aria-label="Siguiente foto"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#092B29]/80 hover:bg-[#0E3D3A] backdrop-blur-sm border border-white/20 text-[#FAF3E8] flex items-center justify-center shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58]"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Subtle zoom hint */}
            {zoom === 1 && (
              <p className="pointer-events-none hidden sm:block absolute bottom-3 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-[#092B29]/72 text-[11px] text-[#DCE7E3] backdrop-blur-sm whitespace-nowrap">
                Doble clic o rueda para acercar · Flechas para navegar
              </p>
            )}
          </div>

          {/* Thumbnail strip for quick jumping */}
          {total > 1 && (
            <div className="bg-[#061A18] border-t border-white/10 px-3 py-2.5 flex items-center gap-2 overflow-x-auto">
              {photos.map((thumb, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={thumb.id}
                    ref={isActive ? activeThumbRef : undefined}
                    type="button"
                    onClick={() =>
                      navigateTo(idx, idx > safeIndex ? 'next' : 'prev')
                    }
                    aria-label={`Ver foto ${idx + 1}: ${thumb.title}`}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative w-14 h-10 rounded-md overflow-hidden shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E89B58] ${
                      isActive
                        ? 'ring-2 ring-[#E89B58] opacity-100 scale-105'
                        : 'opacity-55 hover:opacity-90'
                    }`}
                  >
                    <LightboxPhotoAsset
                      photo={thumb}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Editorial Details & Actions */}
        <div className="lg:col-span-4 p-5 sm:p-6 flex flex-col overflow-y-auto bg-white">
          <div className="flex items-start justify-between gap-4 mb-4">
            <p className="text-xs text-[#55635E]">
              <span>{CATEGORY_LABELS[photo.activityCategory]}</span>
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span>{formatMonthEs(photo.takenMonth)}</span>
              {photo.isFeatured && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-semibold text-[#C56F34]">Destacada</span>
                </>
              )}
            </p>
            <button
              type="button"
              onClick={triggerClose}
              aria-label="Cerrar vista ampliada"
              className="p-2 -mr-2 -mt-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] hover:text-[#1A2220] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h3
            key={`title-${photo.id}`}
            className="font-display text-2xl font-semibold text-[#0E3D3A] mb-3 leading-snug animate-lightbox-zoom-enter"
          >
            {photo.title}
          </h3>

          {photo.caption && (
            <p
              key={`cap-${photo.id}`}
              className="text-sm text-[#55635E] leading-relaxed mb-6 animate-lightbox-zoom-enter"
            >
              {photo.caption}
            </p>
          )}

          <p className="text-xs text-[#55635E] mb-6">
            Compartida por{' '}
            <span className="font-medium text-[#1A2220]">{photo.authorName}</span>
          </p>

          <div className="mt-auto pt-4 border-t border-[#E2DED6] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void onToggleLike(photo)}
              disabled={likingId === photo.id}
              aria-pressed={liked}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer tabular-nums ${
                liked
                  ? 'bg-[#C56F34] text-white'
                  : 'bg-[#F4ECE0] text-[#0E3D3A] hover:bg-[#E9E2D6]'
              }`}
            >
              <Heart className={`w-4 h-4 ${liked ? 'fill-white' : ''}`} />
              <span>{photo.likeCount}</span>
            </button>

            {canDelete(photo) && (
              <button
                type="button"
                onClick={() => void onDelete(photo)}
                disabled={deletingId === photo.id}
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
  );
}
