import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivitiesSection } from './components/ActivitiesSection';
import { AdminPanelModal } from './components/AdminPanelModal';
import { ContactSection } from './components/ContactSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExperienceRibbon } from './components/ExperienceRibbon';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { GallerySection } from './components/GallerySection';
import { GiftVouchersSection } from './components/GiftVouchersSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InviteBanner } from './components/InviteBanner';
import { LocationAndScheduleSection } from './components/LocationAndScheduleSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhotoUploadModal } from './components/PhotoUploadModal';
import { ReviewModal } from './components/ReviewModal';
import { ReviewsSection } from './components/ReviewsSection';
import { RoutesSection } from './components/RoutesSection';
import { TeamAndHorsesSection } from './components/TeamAndHorsesSection';
import { VisitJourneySection } from './components/VisitJourneySection';
import { WhatsAppFab } from './components/WhatsAppFab';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DEFAULT_ACTIVITIES, DEFAULT_ROUTES } from './data/defaultCatalog';
import {
  fetchActivities,
  fetchPhotos,
  fetchReviews,
  fetchRoutes,
  fetchSiteSettings,
  fetchUserLikedPhotoIds,
  removePhoto,
  removeReview,
  togglePhotoLike,
} from './lib/firestoreService';
import {
  ActivityCategory,
  ActivityRecord,
  DEFAULT_SITE_SETTINGS,
  PhotoRecord,
  ReviewRecord,
  RoutePricingItem,
  SiteSettingsRecord,
} from './types/menque';

function MenqueAppContent() {
  const { user, authReady, isAdmin, signInWithGoogle } = useAuth();

  const [activities, setActivities] = useState<ActivityRecord[]>(DEFAULT_ACTIVITIES);
  const [routes, setRoutes] = useState<RoutePricingItem[]>(
    DEFAULT_ROUTES.map((r) => ({ ...r, active: true, isDefaultFallback: true }))
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettingsRecord>(DEFAULT_SITE_SETTINGS);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [allReviewsCount, setAllReviewsCount] = useState(0);
  const [allReviewsAvg, setAllReviewsAvg] = useState<number | null>(null);
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [allPhotosCount, setAllPhotosCount] = useState(0);
  const [likedPhotoIds, setLikedPhotoIds] = useState<Set<string>>(new Set());
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [loadingReviews, setLoadingReviews] = useState(true);
  const [loadingPhotos, setLoadingPhotos] = useState(true);
  const [reviewsError, setReviewsError] = useState<string | null>(null);
  const [photosError, setPhotosError] = useState<string | null>(null);

  const [galleryCategory, setGalleryCategory] = useState<ActivityCategory | 'todas'>('todas');
  const [reviewCategory, setReviewCategory] = useState<ActivityCategory | 'todas'>('todas');
  const [bookingCategory, setBookingCategory] = useState<ActivityCategory>('cabalgata_trekking');
  const [bookingRouteId, setBookingRouteId] = useState<string>('');

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<ReviewRecord | null>(null);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    const origin = window.location.origin;
    const currentUrl = `${origin}${window.location.pathname}`;
    const absoluteOgImage = `${origin}/og-cabalgatas-menque.jpg`;

    const setMeta = (selector: string, attr: 'content' | 'href', value: string) => {
      let el = document.querySelector(selector);
      if (!el && selector.includes('canonical')) {
        el = document.createElement('link');
        el.setAttribute('rel', 'canonical');
        document.head.appendChild(el);
      } else if (!el && selector.includes('og:url')) {
        el = document.createElement('meta');
        el.setAttribute('property', 'og:url');
        document.head.appendChild(el);
      }
      if (el) el.setAttribute(attr, value);
    };

    setMeta('link[rel="canonical"]', 'href', currentUrl);
    setMeta('meta[property="og:url"]', 'content', currentUrl);
    setMeta('meta[property="og:image"]', 'content', absoluteOgImage);
    setMeta('meta[name="twitter:image"]', 'content', absoluteOgImage);
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  const loadActivities = useCallback(async () => {
    try {
      const list = await fetchActivities(false);
      setActivities(list.length > 0 ? list : DEFAULT_ACTIVITIES);
    } catch {
      setActivities(DEFAULT_ACTIVITIES);
    }
  }, []);

  const loadRoutes = useCallback(async () => {
    const fallbackRoutes = DEFAULT_ROUTES.map((r) => ({
      ...r,
      active: true,
      isDefaultFallback: true,
    }));
    try {
      const list = await fetchRoutes(isAdmin);
      setRoutes(list.length > 0 ? list : fallbackRoutes);
    } catch {
      setRoutes(fallbackRoutes);
    }
  }, [isAdmin]);

  const loadSettings = useCallback(async () => {
    try {
      const data = await fetchSiteSettings();
      setSiteSettings(data);
    } catch {
      setSiteSettings(DEFAULT_SITE_SETTINGS);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    setLoadingReviews(true);
    setReviewsError(null);
    try {
      const list = await fetchReviews({ includeHidden: isAdmin });
      setReviews(list);
      const published = list.filter((r) => r.status === 'publicada');
      setAllReviewsCount(published.length);
      if (published.length > 0) {
        const sum = published.reduce((acc, item) => acc + item.rating, 0);
        setAllReviewsAvg(sum / published.length);
      } else {
        setAllReviewsAvg(null);
      }
    } catch {
      setReviewsError('No fue posible cargar las reseñas en este momento.');
    } finally {
      setLoadingReviews(false);
    }
  }, [isAdmin]);

  const loadPhotos = useCallback(async () => {
    setLoadingPhotos(true);
    setPhotosError(null);
    try {
      const list = await fetchPhotos({ includeHidden: isAdmin });
      setPhotos(list);
      setAllPhotosCount(list.filter((p) => p.status === 'publicada').length);
    } catch {
      setPhotosError('No fue posible cargar la galería en este momento.');
    } finally {
      setLoadingPhotos(false);
    }
  }, [isAdmin]);

  const loadLikes = useCallback(async () => {
    if (!user) {
      setLikedPhotoIds(new Set());
      return;
    }
    try {
      const liked = await fetchUserLikedPhotoIds(user.uid);
      setLikedPhotoIds(liked);
    } catch {
      setLikedPhotoIds(new Set());
    }
  }, [user]);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadActivities(),
      loadRoutes(),
      loadSettings(),
      loadReviews(),
      loadPhotos(),
      loadLikes(),
    ]);
  }, [loadActivities, loadRoutes, loadSettings, loadReviews, loadPhotos, loadLikes]);

  useEffect(() => {
    if (!authReady) return;
    void refreshAll();
  }, [authReady, refreshAll]);

  const visibleReviews = useMemo(() => {
    const published = reviews.filter((r) => r.status === 'publicada');
    if (reviewCategory === 'todas') return published;
    return published.filter((r) => r.activityCategory === reviewCategory);
  }, [reviews, reviewCategory]);

  const visiblePhotos = useMemo(() => {
    const published = photos.filter((p) => p.status === 'publicada');
    const filtered =
      galleryCategory === 'todas'
        ? published
        : published.filter((p) => p.activityCategory === galleryCategory);
    return [...filtered].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
  }, [photos, galleryCategory]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleBookCategory = (category: ActivityCategory) => {
    setBookingCategory(category);
    if (category === 'equinoterapia') setBookingRouteId('equinoterapia_sesion');
    else if (category === 'otras_actividades') setBookingRouteId('otra_experiencia');
    else setBookingRouteId('');
    scrollToSection('contacto');
  };

  const handleReserveRoute = (route: RoutePricingItem) => {
    setBookingCategory(route.category);
    setBookingRouteId(route.id);
    scrollToSection('contacto');
  };

  const handleFilterGalleryByCategory = (category: ActivityCategory) => {
    setGalleryCategory(category);
    scrollToSection('galeria');
  };

  const handleToggleLike = async (photo: PhotoRecord) => {
    if (!user) {
      const signed = await signInWithGoogle();
      if (!signed) return;
      notify('Ahora puedes marcar tus fotos favoritas.');
      return;
    }
    const currentlyLiked = likedPhotoIds.has(photo.id);
    try {
      const nowLiked = await togglePhotoLike(user, photo.id, currentlyLiked);
      setLikedPhotoIds((prev) => {
        const next = new Set(prev);
        if (nowLiked) next.add(photo.id);
        else next.delete(photo.id);
        return next;
      });
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photo.id
            ? { ...p, likeCount: Math.max(0, p.likeCount + (nowLiked ? 1 : -1)) }
            : p
        )
      );
    } catch {
      notify('No se pudo actualizar el me gusta.');
    }
  };

  const handleDeletePhoto = async (photo: PhotoRecord) => {
    if (!user) return;
    try {
      await removePhoto(user, photo, likedPhotoIds.has(photo.id));
      await loadPhotos();
      notify('Foto eliminada de la galería.');
    } catch {
      notify('No se pudo eliminar la foto.');
    }
  };

  const handleDeleteReview = async (review: ReviewRecord) => {
    try {
      await removeReview(review.id);
      await loadReviews();
      notify('Reseña eliminada.');
    } catch {
      notify('No se pudo eliminar la reseña.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A2220] flex flex-col">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header onReserveClick={() => scrollToSection('contacto')} />

      <main className="flex-1">
        <HeroSection
          activityCount={activities.length}
          reviewCount={allReviewsCount}
          averageRating={allReviewsAvg}
          photoCount={allPhotosCount}
          settings={siteSettings}
          onExploreActivities={() => scrollToSection('actividades')}
          onOpenGallery={() => scrollToSection('galeria')}
        />

        <ExperienceRibbon />

        <VisitJourneySection />

        <ActivitiesSection
          activities={activities}
          onBookCategory={handleBookCategory}
          onFilterGalleryByCategory={handleFilterGalleryByCategory}
        />

        <TeamAndHorsesSection />

        <RoutesSection
          routes={routes.filter((r) => r.active !== false)}
          settings={siteSettings}
          onReserveRoute={handleReserveRoute}
        />

        <GiftVouchersSection
          routes={routes.filter((r) => r.active !== false)}
          settings={siteSettings}
          onNotify={notify}
        />

        <LocationAndScheduleSection
          activities={activities}
          routes={routes.filter((r) => r.active !== false)}
          settings={siteSettings}
        />

        <GallerySection
          photos={visiblePhotos}
          loading={loadingPhotos}
          error={photosError}
          activeCategory={galleryCategory}
          onCategoryChange={setGalleryCategory}
          likedPhotoIds={likedPhotoIds}
          onToggleLike={handleToggleLike}
          onDeletePhoto={handleDeletePhoto}
          onOpenUpload={() => setUploadModalOpen(true)}
          onRetry={() => void loadPhotos()}
        />

        <ReviewsSection
          reviews={visibleReviews}
          loading={loadingReviews}
          error={reviewsError}
          activeCategory={reviewCategory}
          onCategoryChange={setReviewCategory}
          onOpenNewReview={() => {
            setEditingReview(null);
            setReviewModalOpen(true);
          }}
          onEditReview={(rev) => {
            setEditingReview(rev);
            setReviewModalOpen(true);
          }}
          onDeleteReview={handleDeleteReview}
          onRetry={() => void loadReviews()}
        />

        <InviteBanner
          settings={siteSettings}
          onReserveClick={() => scrollToSection('contacto')}
        />

        <FaqSection />

        <ContactSection
          selectedCategory={bookingCategory}
          onCategoryChange={setBookingCategory}
          selectedRouteId={bookingRouteId}
          onRouteChange={setBookingRouteId}
          routes={routes.filter((r) => r.active !== false)}
          settings={siteSettings}
        />
      </main>

      <Footer settings={siteSettings} onOpenAdmin={() => setAdminModalOpen(true)} />

      <PhotoUploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onUploaded={async () => {
          await loadPhotos();
          notify('Tu foto ya está publicada en la galería.');
        }}
        defaultCategory={galleryCategory === 'todas' ? 'cabalgata_trekking' : galleryCategory}
      />

      <ReviewModal
        open={reviewModalOpen}
        editingReview={editingReview}
        onClose={() => {
          setReviewModalOpen(false);
          setEditingReview(null);
        }}
        onSaved={async () => {
          await loadReviews();
          notify(editingReview ? 'Reseña actualizada.' : 'Gracias por compartir tu reseña.');
        }}
      />

      <AdminPanelModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        activities={activities}
        routes={routes}
        reviews={reviews}
        photos={photos}
        settings={siteSettings}
        likedPhotoIds={likedPhotoIds}
        onRefreshAll={refreshAll}
      />

      <WhatsAppFab settings={siteSettings} />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#0E3D3A] text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MenqueAppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
