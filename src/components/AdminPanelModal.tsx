import { Check, Copy, Eye, EyeOff, MessageCircle, Plus, ShieldCheck, Star, Tag, Trash2, UserPlus, X } from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  addAdminEmailAsAdmin,
  buildWhatsAppHref,
  createCouponAsAdmin,
  fetchAdminEmailsAsAdmin,
  fetchAllCouponsAsAdmin,
  fetchAllInquiriesAsAdmin,
  fetchAllVouchersAsAdmin,
  moderatePhotoAsAdmin,
  removeActivity,
  removeAdminEmailAsAdmin,
  removeCouponAsAdmin,
  removePhoto,
  removeReview,
  replyToReviewAsAdmin,
  saveActivity,
  saveSiteSettings,
  seedDefaultActivitiesForAdmin,
  setCouponActiveAsAdmin,
  setReviewStatusAsAdmin,
  syncSlotAvailabilityForDateAsAdmin,
  updateAdminEmailLabelAsAdmin,
  updateCouponAsAdmin,
  updateInquiryAsAdmin,
} from '../lib/firestoreService';
import {
  formatClp,
  formatDateEs,
  formatDiscountLabel,
  formatMonthEs,
  getTodayDateStr,
  LIMITS,
  normalizeCouponCode,
  REGEX,
} from '../lib/validation';
import {
  ActivityCategory,
  ActivityDifficulty,
  ActivityRecord,
  ADMIN_EMAIL,
  AdminEmailRecord,
  CATEGORY_LABELS,
  CouponCategoryScope,
  CouponRecord,
  DIFFICULTY_LABELS,
  DiscountType,
  INQUIRY_STATUS_LABELS,
  InquiryRecord,
  InquiryStatus,
  PhotoRecord,
  ReviewRecord,
  RoutePricingItem,
  SiteSettingsRecord,
  VoucherRecord,
} from '../types/menque';
import {
  AdminParadasGpsTab,
  AdminResumenTab,
  AdminRutasTab,
  AdminVouchersTab,
} from './AdminExtraTabs';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  activities: ActivityRecord[];
  routes: RoutePricingItem[];
  reviews: ReviewRecord[];
  photos: PhotoRecord[];
  settings: SiteSettingsRecord;
  likedPhotoIds: Set<string>;
  onRefreshAll: () => Promise<void>;
}

type AdminTab =
  | 'resumen'
  | 'solicitudes'
  | 'vouchers'
  | 'cupones'
  | 'rutas'
  | 'paradas'
  | 'resenas'
  | 'galeria'
  | 'actividades'
  | 'negocio'
  | 'admins';

export function AdminPanelModal({
  open,
  onClose,
  activities,
  routes,
  reviews,
  photos,
  settings,
  likedPhotoIds,
  onRefreshAll,
}: AdminPanelModalProps) {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('resumen');
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [loadingInq, setLoadingInq] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Admin review reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Admin inquiry notes state
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<Record<string, InquiryStatus>>({});

  // Activity form state
  const [actTitle, setActTitle] = useState('');
  const [actCategory, setActCategory] = useState<ActivityCategory>('cabalgata_trekking');
  const [actSummary, setActSummary] = useState('');
  const [actDuration, setActDuration] = useState('2 horas');
  const [actDifficulty, setActDifficulty] = useState<ActivityDifficulty>('moderada');
  const [actPrice, setActPrice] = useState('Consultar valor');
  const [actHighlights, setActHighlights] = useState('');
  const [editingActId, setEditingActId] = useState<string | null>(null);
  const [savingAct, setSavingAct] = useState(false);

  // Business contact & settings state
  const [setContactName, setSetContactName] = useState(settings.contactName);
  const [setContactEmail, setSetContactEmail] = useState(settings.contactEmail);
  const [setInstagram, setSetInstagram] = useState(settings.instagramHandle);
  const [setWhatsapp, setSetWhatsapp] = useState(settings.whatsappNumber);
  const [setWhatsappMsg, setSetWhatsappMsg] = useState(settings.whatsappMessage);
  const [setLocationLabel, setSetLocationLabel] = useState(settings.locationLabel);
  const [setMapQuery, setSetMapQuery] = useState(settings.mapQuery);
  const [setMeetingNotes, setSetMeetingNotes] = useState(settings.meetingNotes);
  const [setScheduleText, setSetScheduleText] = useState(settings.scheduleText);
  const [setPriceNote, setSetPriceNote] = useState(settings.priceNote);
  const [setLat, setSetLat] = useState(settings.latitude !== undefined ? String(settings.latitude) : '');
  const [setLng, setSetLng] = useState(settings.longitude !== undefined ? String(settings.longitude) : '');
  const [blockedDates, setBlockedDates] = useState<string[]>(settings.blockedDates ?? []);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [maxGuestsPerSlot, setMaxGuestsPerSlot] = useState(
    String(settings.maxGuestsPerSlot ?? 10)
  );
  const [paymentUrl, setPaymentUrl] = useState(settings.paymentUrl ?? '');
  const [paymentInstructions, setPaymentInstructions] = useState(
    settings.paymentInstructions ?? ''
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Vouchers state
  const [vouchers, setVouchers] = useState<VoucherRecord[]>([]);
  const [loadingVouchers, setLoadingVouchers] = useState(false);

  // Delegated admins state
  const [adminEmails, setAdminEmails] = useState<AdminEmailRecord[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [labelDrafts, setLabelDrafts] = useState<Record<string, string>>({});
  const [savingAdmin, setSavingAdmin] = useState(false);

  // Discount coupons state
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [editingCouponCode, setEditingCouponCode] = useState<string | null>(null);
  const [coupCode, setCoupCode] = useState('');
  const [coupDesc, setCoupDesc] = useState('');
  const [coupType, setCoupType] = useState<DiscountType>('percent');
  const [coupValue, setCoupValue] = useState('10');
  const [coupCategory, setCoupCategory] = useState<CouponCategoryScope>('todas');
  const [coupMinGroup, setCoupMinGroup] = useState('1');
  const [coupExpiresAt, setCoupExpiresAt] = useState('');
  const [coupMaxUses, setCoupMaxUses] = useState('0');
  const [coupUsedCount, setCoupUsedCount] = useState('0');
  const [coupActive, setCoupActive] = useState(true);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  const loadInquiries = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingInq(true);
    try {
      const list = await fetchAllInquiriesAsAdmin();
      setInquiries(list);
      const notes: Record<string, string> = {};
      const statuses: Record<string, InquiryStatus> = {};
      for (const inq of list) {
        notes[inq.id] = inq.adminNotes ?? '';
        statuses[inq.id] = inq.status;
      }
      setNoteDrafts(notes);
      setStatusDrafts(statuses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las solicitudes.');
    } finally {
      setLoadingInq(false);
    }
  }, [isAdmin]);

  const loadAdminEmails = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingAdmins(true);
    try {
      const list = await fetchAdminEmailsAsAdmin();
      setAdminEmails(list);
      const drafts: Record<string, string> = {};
      for (const item of list) {
        drafts[item.email] = item.label;
      }
      setLabelDrafts(drafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la lista de administradores.');
    } finally {
      setLoadingAdmins(false);
    }
  }, [isAdmin]);

  const loadCoupons = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingCoupons(true);
    try {
      const list = await fetchAllCouponsAsAdmin();
      setCoupons(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los cupones.');
    } finally {
      setLoadingCoupons(false);
    }
  }, [isAdmin]);

  const loadVouchers = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingVouchers(true);
    try {
      const list = await fetchAllVouchersAsAdmin();
      setVouchers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los vouchers.');
    } finally {
      setLoadingVouchers(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!open || !isAdmin) return;
    setError(null);
    setFeedback(null);
    void loadInquiries();
    void loadCoupons();
    void loadVouchers();
    void loadAdminEmails();
    const initialReplies: Record<string, string> = {};
    for (const r of reviews) {
      initialReplies[r.id] = r.ownerReply ?? '';
    }
    setReplyDrafts(initialReplies);
    setSetContactName(settings.contactName);
    setSetContactEmail(settings.contactEmail);
    setSetInstagram(settings.instagramHandle);
    setSetWhatsapp(settings.whatsappNumber);
    setSetWhatsappMsg(settings.whatsappMessage);
    setSetLocationLabel(settings.locationLabel);
    setSetMapQuery(settings.mapQuery);
    setSetMeetingNotes(settings.meetingNotes);
    setSetScheduleText(settings.scheduleText);
    setSetPriceNote(settings.priceNote);
    setSetLat(settings.latitude !== undefined ? String(settings.latitude) : '');
    setSetLng(settings.longitude !== undefined ? String(settings.longitude) : '');
    setBlockedDates(settings.blockedDates ?? []);
    setMaxGuestsPerSlot(String(settings.maxGuestsPerSlot ?? 10));
    setPaymentUrl(settings.paymentUrl ?? '');
    setPaymentInstructions(settings.paymentInstructions ?? '');
  }, [open, isAdmin, loadInquiries, loadCoupons, loadVouchers, loadAdminEmails, reviews, settings]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open || !isAdmin || !user) return null;

  const showSuccess = (msg: string) => {
    setError(null);
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleSaveInquiry = async (inq: InquiryRecord) => {
    try {
      const nextStatus = statusDrafts[inq.id] ?? inq.status;
      await updateInquiryAsAdmin(inq.id, nextStatus, noteDrafts[inq.id] ?? '', {
        previousStatus: inq.status,
        couponCode: inq.couponCode,
      });

      // Automatically sync non-PII aggregated slot availability when confirmation status changes
      if (nextStatus !== inq.status && (nextStatus === 'confirmada' || inq.status === 'confirmada')) {
        const slotTotals: Record<string, number> = {};
        inquiries.forEach((item) => {
          const effStatus = item.id === inq.id ? nextStatus : item.status;
          if (
            effStatus === 'confirmada' &&
            item.preferredDate === inq.preferredDate &&
            item.preferredTimeSlot &&
            item.preferredTimeSlot !== 'A convenir'
          ) {
            slotTotals[item.preferredTimeSlot] =
              (slotTotals[item.preferredTimeSlot] ?? 0) + item.groupSize;
          }
        });
        await syncSlotAvailabilityForDateAsAdmin(inq.preferredDate, slotTotals);
      }

      await Promise.all([loadInquiries(), loadCoupons()]);
      showSuccess(
        inq.couponCode && nextStatus === 'confirmada' && inq.status !== 'confirmada'
          ? `Solicitud confirmada, cupos actualizados y uso del cupón ${inq.couponCode} contabilizado.`
          : nextStatus === 'confirmada' && inq.status !== 'confirmada'
            ? 'Solicitud confirmada y cupos del horario actualizados.'
            : 'Solicitud actualizada.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la solicitud.');
    }
  };

  const resetCouponForm = () => {
    setEditingCouponCode(null);
    setCoupCode('');
    setCoupDesc('');
    setCoupType('percent');
    setCoupValue('10');
    setCoupCategory('todas');
    setCoupMinGroup('1');
    setCoupExpiresAt('');
    setCoupMaxUses('0');
    setCoupUsedCount('0');
    setCoupActive(true);
  };

  const handleEditCoupon = (c: CouponRecord) => {
    setEditingCouponCode(c.code);
    setCoupCode(c.code);
    setCoupDesc(c.description);
    setCoupType(c.discountType);
    setCoupValue(String(c.discountValue));
    setCoupCategory(c.applicableCategory);
    setCoupMinGroup(String(c.minGroupSize));
    setCoupExpiresAt(c.expiresAt);
    setCoupMaxUses(String(c.maxUses));
    setCoupUsedCount(String(c.usedCount));
    setCoupActive(c.active);
    setError(null);
  };

  const handleSaveCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCoupon(true);
    setError(null);
    try {
      const payload = {
        code: editingCouponCode ?? coupCode,
        description: coupDesc,
        discountType: coupType,
        discountValue: Number(coupValue),
        applicableCategory: coupCategory,
        minGroupSize: Number(coupMinGroup) || 1,
        expiresAt: coupExpiresAt,
        maxUses: Number(coupMaxUses) || 0,
        usedCount: Number(coupUsedCount) || 0,
        active: coupActive,
      };
      if (editingCouponCode) {
        await updateCouponAsAdmin(payload);
        showSuccess(`Cupón ${editingCouponCode} actualizado.`);
      } else {
        await createCouponAsAdmin(user, payload);
        showSuccess(`Cupón ${normalizeCouponCode(coupCode)} creado.`);
      }
      resetCouponForm();
      await loadCoupons();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el cupón.');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCouponActive = async (c: CouponRecord) => {
    try {
      await setCouponActiveAsAdmin(c.code, !c.active);
      await loadCoupons();
      showSuccess(!c.active ? `Cupón ${c.code} activado.` : `Cupón ${c.code} pausado.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado del cupón.');
    }
  };

  const handleCopyCouponCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCoupon(code);
      window.setTimeout(() => setCopiedCoupon(null), 2000);
    } catch {
      setCopiedCoupon(null);
    }
  };

  const handleReplyReview = async (review: ReviewRecord) => {
    try {
      await replyToReviewAsAdmin(review.id, replyDrafts[review.id] ?? '');
      await onRefreshAll();
      showSuccess('Respuesta guardada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la respuesta.');
    }
  };

  const handleToggleReviewVisibility = async (review: ReviewRecord) => {
    try {
      const next = review.status === 'publicada' ? 'oculta' : 'publicada';
      await setReviewStatusAsAdmin(review.id, next);
      await onRefreshAll();
      showSuccess(next === 'oculta' ? 'Reseña ocultada.' : 'Reseña publicada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar estado.');
    }
  };

  const handleToggleFeaturedPhoto = async (photo: PhotoRecord) => {
    try {
      await moderatePhotoAsAdmin(photo.id, { isFeatured: !photo.isFeatured });
      await onRefreshAll();
      showSuccess(!photo.isFeatured ? 'Foto destacada.' : 'Foto quitada de destacadas.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar foto.');
    }
  };

  const handleTogglePhotoStatus = async (photo: PhotoRecord) => {
    try {
      const next = photo.status === 'publicada' ? 'oculta' : 'publicada';
      await moderatePhotoAsAdmin(photo.id, { status: next });
      await onRefreshAll();
      showSuccess(next === 'oculta' ? 'Foto ocultada.' : 'Foto visible nuevamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al moderar foto.');
    }
  };

  const handleSeedCatalog = async () => {
    setSavingAct(true);
    try {
      await seedDefaultActivitiesForAdmin(user);
      await onRefreshAll();
      showSuccess('Catálogo inicial guardado en la base de datos.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo publicar el catálogo.');
    } finally {
      setSavingAct(false);
    }
  };

  const handleSaveActivity = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAct(true);
    setError(null);
    try {
      await saveActivity(user, {
        id: editingActId ?? undefined,
        title: actTitle,
        category: actCategory,
        summary: actSummary,
        duration: actDuration,
        difficulty: actDifficulty,
        priceLabel: actPrice,
        highlights: actHighlights
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .slice(0, LIMITS.highlightsMaxCount),
        sortOrder: editingActId
          ? activities.find((a) => a.id === editingActId)?.sortOrder ?? activities.length + 1
          : activities.length + 1,
        active: true,
      });
      setEditingActId(null);
      setActTitle('');
      setActSummary('');
      setActDuration('2 horas');
      setActPrice('Consultar valor');
      setActHighlights('');
      await onRefreshAll();
      showSuccess('Actividad guardada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la actividad.');
    } finally {
      setSavingAct(false);
    }
  };

  const handleEditActivity = (act: ActivityRecord) => {
    if (act.isDefaultFallback) return;
    setEditingActId(act.id);
    setActTitle(act.title);
    setActCategory(act.category);
    setActSummary(act.summary);
    setActDuration(act.duration);
    setActDifficulty(act.difficulty);
    setActPrice(act.priceLabel);
    setActHighlights(act.highlights.join('\n'));
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      const parsedLat = setLat.trim() ? Number(setLat.trim()) : undefined;
      const parsedLng = setLng.trim() ? Number(setLng.trim()) : undefined;
      await saveSiteSettings({
        contactName: setContactName,
        contactEmail: setContactEmail,
        instagramHandle: setInstagram,
        whatsappNumber: setWhatsapp,
        whatsappMessage: setWhatsappMsg,
        locationLabel: setLocationLabel,
        mapQuery: setMapQuery,
        meetingNotes: setMeetingNotes,
        scheduleText: setScheduleText,
        priceNote: setPriceNote,
        latitude: Number.isFinite(parsedLat) ? parsedLat : undefined,
        longitude: Number.isFinite(parsedLng) ? parsedLng : undefined,
        blockedDates,
        maxGuestsPerSlot: Math.max(
          LIMITS.maxGuestsPerSlotMin,
          Math.min(LIMITS.maxGuestsPerSlotMax, Math.round(Number(maxGuestsPerSlot) || 10))
        ),
        paymentUrl,
        paymentInstructions,
        trailStopOverrides: settings.trailStopOverrides ?? [],
      });
      await onRefreshAll();
      showSuccess('Datos de contacto, cupos, pagos y configuración guardados.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la configuración.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSavingAdmin(true);
    setError(null);
    try {
      await addAdminEmailAsAdmin(user, newAdminEmail, newAdminLabel);
      setNewAdminEmail('');
      setNewAdminLabel('');
      await loadAdminEmails();
      showSuccess('Administrador agregado correctamente.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo agregar el administrador.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleUpdateAdminLabel = async (email: string) => {
    try {
      await updateAdminEmailLabelAsAdmin(email, labelDrafts[email] ?? '');
      await loadAdminEmails();
      showSuccess('Cargo o nota actualizada.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar.');
    }
  };

  const handleRemoveAdmin = async (email: string) => {
    try {
      await removeAdminEmailAsAdmin(email);
      await loadAdminEmails();
      showSuccess('Administrador eliminado.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el administrador.');
    }
  };

  const hasOnlyFallbackActivities = activities.every((a) => a.isDefaultFallback);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panel de administración"
      className="fixed inset-0 z-50 bg-[#092B29]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#FAF9F6] border border-[#E2DED6] rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 bg-white border-b border-[#E2DED6] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0E3D3A]">
              Administración Menque
            </h2>
            <p className="text-xs text-[#55635E] mt-0.5">
              Gestiona solicitudes de reserva, respuestas a reseñas, galería y actividades.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="p-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4 pb-3 bg-white border-b border-[#E2DED6]">
          <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F4ECE0] rounded-lg">
            {(
              [
                ['resumen', 'Resumen'],
                ['solicitudes', `Solicitudes (${inquiries.length})`],
                ['vouchers', `Vouchers (${vouchers.length})`],
                ['rutas', `Rutas (${routes.length})`],
                ['paradas', 'Paradas GPS'],
                ['cupones', `Cupones (${coupons.length})`],
                ['resenas', `Reseñas (${reviews.length})`],
                ['galeria', `Galería (${photos.length})`],
                ['actividades', `Actividades (${activities.length})`],
                ['negocio', 'Contacto y pagos'],
                ['admins', `Admins (${adminEmails.length + 1})`],
              ] as Array<[AdminTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer tabular-nums whitespace-nowrap ${
                  tab === key ? 'bg-white text-[#0E3D3A] shadow-sm' : 'text-[#55635E] hover:text-[#1A2220]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {feedback && (
            <p className="text-xs font-medium text-[#0E3D3A] bg-[#0E3D3A]/10 px-4 py-2.5 rounded-lg">
              {feedback}
            </p>
          )}
          {error && (
            <p className="text-xs font-medium text-[#9A2E26] bg-[#9A2E26]/10 px-4 py-2.5 rounded-lg">
              {error}
            </p>
          )}

          {tab === 'resumen' && (
            <AdminResumenTab
              inquiries={inquiries}
              coupons={coupons}
              vouchers={vouchers}
              routes={routes}
              reviews={reviews}
              photos={photos}
              settings={settings}
              onJumpTab={(nextTab) => setTab(nextTab)}
            />
          )}

          {tab === 'rutas' && (
            <AdminRutasTab
              user={user}
              routes={routes}
              onRefreshRoutes={onRefreshAll}
              onSuccess={showSuccess}
              onError={(msg) => setError(msg)}
            />
          )}

          {tab === 'paradas' && (
            <AdminParadasGpsTab
              settings={settings}
              onRefreshAll={onRefreshAll}
              onSuccess={showSuccess}
              onError={(msg) => setError(msg)}
            />
          )}

          {tab === 'vouchers' && (
            <AdminVouchersTab
              vouchers={vouchers}
              loading={loadingVouchers}
              settings={settings}
              onRefreshVouchers={loadVouchers}
              onSuccess={showSuccess}
              onError={(msg) => setError(msg)}
            />
          )}

          {tab === 'solicitudes' && (
            <div className="space-y-4">
              {loadingInq ? (
                <p className="text-sm text-[#55635E]">Cargando solicitudes...</p>
              ) : inquiries.length === 0 ? (
                <p className="text-sm text-[#55635E] bg-white border border-[#E2DED6] rounded-xl p-6 text-center">
                  Todavía no hay solicitudes de reserva registradas.
                </p>
              ) : (
                inquiries.map((inq) => {
                  const reminderHref = buildWhatsAppHref(
                    inq.phone,
                    `Hola ${inq.fullName}! Te recordamos tu salida con Cabalgatas Menque:\n• Experiencia: ${inq.routeName || CATEGORY_LABELS[inq.activityCategory]}\n• Fecha: ${formatDateEs(inq.preferredDate)}${inq.preferredTimeSlot ? ` (${inq.preferredTimeSlot})` : ''}\n• Personas: ${inq.groupSize}\n• Punto de encuentro: Menque, Tomé (36°33'24.2"S 72°51'51.7"W)\n• Sugerencia: pantalón largo, calzado cerrado y capa cortaviento. ¡Te esperamos!`
                  );
                  return (
                    <div
                      key={inq.id}
                      className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#1A2220]">{inq.fullName}</p>
                          <p className="text-xs text-[#55635E] mt-0.5 tabular-nums">
                            {inq.routeName || CATEGORY_LABELS[inq.activityCategory]} · {formatDateEs(inq.preferredDate)}
                            {inq.preferredTimeSlot ? ` (${inq.preferredTimeSlot})` : ''} · {inq.groupSize} pers.
                          </p>
                          <p className="text-xs text-[#55635E] mt-0.5">
                            {inq.contactEmail} · {inq.phone}
                            {typeof inq.estimatedTotalClp === 'number' && inq.estimatedTotalClp > 0
                              ? ` · Total est.: ${formatClp(inq.estimatedTotalClp)}`
                              : ''}
                          </p>
                          {inq.couponCode && inq.discountLabel && (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EEF6F1] border border-[#B8D8C6] text-xs font-semibold text-[#176B45] tabular-nums">
                              <Tag className="w-3 h-3 shrink-0" />
                              <span>
                                Cupón {inq.couponCode} · {inq.discountLabel}
                              </span>
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {reminderHref && (
                            <a
                              href={reminderHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Enviar recordatorio 24h por WhatsApp al cliente"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#176B45] bg-[#EEF6F1] border border-[#B8D8C6] rounded-lg hover:bg-[#DCECE2] transition-colors whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>Recordatorio 24h</span>
                            </a>
                          )}
                          <select
                            value={statusDrafts[inq.id] ?? inq.status}
                            onChange={(e) =>
                              setStatusDrafts((prev) => ({
                                ...prev,
                                [inq.id]: e.target.value as InquiryStatus,
                              }))
                            }
                            className="px-3 py-1.5 text-xs font-medium bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                          >
                            {(Object.keys(INQUIRY_STATUS_LABELS) as InquiryStatus[]).map((st) => (
                              <option key={st} value={st}>
                                {INQUIRY_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <p className="text-sm text-[#1A2220] bg-[#FAF9F6] rounded-lg p-3">
                        {inq.message}
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={noteDrafts[inq.id] ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))
                          }
                          maxLength={LIMITS.adminNotesMax}
                          placeholder="Nota interna (ej: Confirmado por teléfono)"
                          className="flex-1 px-3 py-2 text-xs bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => void handleSaveInquiry(inq)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer whitespace-nowrap"
                        >
                          Guardar
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'cupones' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2DED6] rounded-xl p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
                    Cupones y códigos promocionales
                  </h3>
                  <p className="text-xs text-[#55635E] mt-0.5 leading-relaxed">
                    Crea códigos para campañas en Instagram, clientes frecuentes o temporadas especiales. Los clientes los ingresan en el formulario de reservas y solo se aceptan si cumplen las reglas configuradas.
                  </p>
                </div>

                {loadingCoupons ? (
                  <p className="text-sm text-[#55635E]">Cargando cupones...</p>
                ) : coupons.length === 0 ? (
                  <p className="text-xs text-[#55635E] bg-[#FAF9F6] border border-[#E2DED6] rounded-xl p-5 text-center">
                    Aún no has creado códigos promocionales. Usa el formulario de abajo para crear el primero (por ejemplo, <strong className="text-[#1A2220]">MENQUE10</strong>).
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {coupons.map((c) => {
                      const isExpired = Boolean(c.expiresAt && c.expiresAt < getTodayDateStr());
                      const isMaxed = c.maxUses > 0 && c.usedCount >= c.maxUses;
                      const linkedInquiries = inquiries.filter(
                        (inq) => inq.couponCode === c.code
                      ).length;

                      return (
                        <li
                          key={c.code}
                          className="bg-[#FAF9F6] border border-[#E2DED6] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-base font-semibold text-[#0E3D3A] tracking-wide">
                                {c.code}
                              </span>
                              <span className="text-xs font-semibold text-[#176B45] bg-[#EEF6F1] border border-[#B8D8C6] px-2 py-0.5 rounded-full tabular-nums">
                                {formatDiscountLabel(c.discountType, c.discountValue)}
                              </span>
                              {!c.active && (
                                <span className="text-[11px] font-medium text-[#55635E] bg-white border border-[#E2DED6] px-2 py-0.5 rounded-full">
                                  Pausado
                                </span>
                              )}
                              {isExpired && (
                                <span className="text-[11px] font-medium text-[#9A2E26] bg-[#9A2E26]/10 px-2 py-0.5 rounded-full">
                                  Vencido
                                </span>
                              )}
                              {isMaxed && (
                                <span className="text-[11px] font-medium text-[#9A4E1A] bg-[#FDF4EC] px-2 py-0.5 rounded-full">
                                  Agotado
                                </span>
                              )}
                            </div>

                            {c.description && (
                              <p className="text-xs text-[#1A2220]">{c.description}</p>
                            )}

                            <p className="text-xs text-[#55635E] tabular-nums">
                              {c.applicableCategory === 'todas'
                                ? 'Todas las actividades'
                                : CATEGORY_LABELS[c.applicableCategory]}{' '}
                              · Mín. {c.minGroupSize} pers.
                              {c.expiresAt ? ` · Vence ${formatDateEs(c.expiresAt)}` : ' · Sin vencimiento'}
                            </p>
                            <p className="text-[11px] text-[#55635E] tabular-nums">
                              Usos confirmados: <strong className="text-[#1A2220]">{c.usedCount}</strong>
                              {c.maxUses > 0 ? ` / ${c.maxUses}` : ' (ilimitado)'} · Solicitudes con este código: {linkedInquiries}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 self-end sm:self-start shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleCopyCouponCode(c.code)}
                              className="p-2 rounded-lg text-[#0E3D3A] bg-white border border-[#E2DED6] hover:bg-[#F4ECE0] cursor-pointer"
                              title="Copiar código"
                              aria-label={`Copiar código ${c.code}`}
                            >
                              {copiedCoupon === c.code ? (
                                <Check className="w-4 h-4 text-[#176B45]" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleCouponActive(c)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#0E3D3A] bg-white border border-[#E2DED6] hover:bg-[#F4ECE0] cursor-pointer whitespace-nowrap"
                            >
                              {c.active ? 'Pausar' : 'Activar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditCoupon(c)}
                              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0E3D3A] hover:underline cursor-pointer"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await removeCouponAsAdmin(c.code);
                                await loadCoupons();
                                if (editingCouponCode === c.code) resetCouponForm();
                                showSuccess(`Cupón ${c.code} eliminado.`);
                              }}
                              className="p-2 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer"
                              title="Eliminar cupón"
                              aria-label={`Eliminar cupón ${c.code}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <form
                onSubmit={handleSaveCoupon}
                className="bg-white border border-[#E2DED6] rounded-xl p-5 sm:p-6 space-y-4"
              >
                <h4 className="font-display text-lg font-semibold text-[#0E3D3A] flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  <span>
                    {editingCouponCode ? `Editar cupón ${editingCouponCode}` : 'Crear nuevo cupón'}
                  </span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Código promocional
                    </label>
                    <input
                      type="text"
                      value={coupCode}
                      onChange={(e) => setCoupCode(e.target.value.toUpperCase())}
                      disabled={Boolean(editingCouponCode)}
                      required
                      minLength={LIMITS.couponCodeMin}
                      maxLength={LIMITS.couponCodeMax}
                      placeholder="Ej: MENQUE10"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg uppercase tracking-wide disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Aplica para
                    </label>
                    <select
                      value={coupCategory}
                      onChange={(e) => setCoupCategory(e.target.value as CouponCategoryScope)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    >
                      <option value="todas">Todas las actividades</option>
                      {(Object.keys(CATEGORY_LABELS) as ActivityCategory[]).map((k) => (
                        <option key={k} value={k}>
                          {CATEGORY_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Tipo de descuento
                    </label>
                    <select
                      value={coupType}
                      onChange={(e) => {
                        const next = e.target.value as DiscountType;
                        setCoupType(next);
                        setCoupValue(next === 'percent' ? '10' : '5000');
                      }}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    >
                      <option value="percent">Porcentaje (%)</option>
                      <option value="fixed">Monto fijo (CLP $)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      {coupType === 'percent' ? 'Descuento (%)' : 'Descuento ($ CLP)'}
                    </label>
                    <input
                      type="number"
                      value={coupValue}
                      onChange={(e) => setCoupValue(e.target.value)}
                      required
                      min={coupType === 'percent' ? LIMITS.percentMin : LIMITS.fixedMin}
                      max={coupType === 'percent' ? LIMITS.percentMax : LIMITS.fixedMax}
                      step={coupType === 'percent' ? 1 : 500}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Mínimo de personas
                    </label>
                    <input
                      type="number"
                      value={coupMinGroup}
                      onChange={(e) => setCoupMinGroup(e.target.value)}
                      required
                      min={LIMITS.groupSizeMin}
                      max={LIMITS.groupSizeMax}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Fecha de vencimiento (opcional)
                    </label>
                    <input
                      type="date"
                      value={coupExpiresAt}
                      onChange={(e) => setCoupExpiresAt(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Límite de usos (0 = ilimitado)
                    </label>
                    <input
                      type="number"
                      value={coupMaxUses}
                      onChange={(e) => setCoupMaxUses(e.target.value)}
                      min={0}
                      max={LIMITS.couponMaxUsesCap}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                    />
                  </div>
                  {editingCouponCode && (
                    <div>
                      <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                        Usos confirmados actuales
                      </label>
                      <input
                        type="number"
                        value={coupUsedCount}
                        onChange={(e) => setCoupUsedCount(e.target.value)}
                        min={0}
                        max={100000}
                        className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Descripción visible para el cliente (opcional)
                  </label>
                  <input
                    type="text"
                    value={coupDesc}
                    onChange={(e) => setCoupDesc(e.target.value)}
                    maxLength={LIMITS.couponDescMax}
                    placeholder="Ej: Descuento especial para familias y seguidores de Instagram"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1A2220] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={coupActive}
                    onChange={(e) => setCoupActive(e.target.checked)}
                    className="rounded border-[#C9C2B6] text-[#0E3D3A] focus:ring-[#0E3D3A]"
                  />
                  <span>Cupón activo y disponible para usar en reservas</span>
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  {editingCouponCode && (
                    <button
                      type="button"
                      onClick={resetCouponForm}
                      className="px-3 py-2 text-xs font-medium text-[#55635E] hover:text-[#1A2220] cursor-pointer"
                    >
                      Cancelar edición
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingCoupon}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60"
                  >
                    {savingCoupon
                      ? 'Guardando...'
                      : editingCouponCode
                      ? 'Actualizar cupón'
                      : 'Crear cupón'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'resenas' && (
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#55635E] bg-white border border-[#E2DED6] rounded-xl p-6 text-center">
                  No hay reseñas para moderar todavía.
                </p>
              ) : (
                reviews.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-[#1A2220]">
                          {r.authorName} · {r.rating}/5
                          {r.status === 'oculta' && (
                            <span className="ml-2 text-xs text-[#9A2E26]">(Oculta)</span>
                          )}
                        </p>
                        <p className="text-xs text-[#55635E]">
                          {CATEGORY_LABELS[r.activityCategory]} · {formatMonthEs(r.visitMonth)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleToggleReviewVisibility(r)}
                          className="p-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] cursor-pointer"
                          title={r.status === 'publicada' ? 'Ocultar' : 'Publicar'}
                        >
                          {r.status === 'publicada' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeReview(r.id);
                            await onRefreshAll();
                            showSuccess('Reseña eliminada.');
                          }}
                          className="p-2 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-[#1A2220]">{r.title}</p>
                    <p className="text-sm text-[#55635E]">{r.comment}</p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={replyDrafts[r.id] ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                        }
                        maxLength={LIMITS.ownerReplyMax}
                        placeholder="Escribe una respuesta oficial como Cabalgatas Menque..."
                        className="flex-1 px-3 py-2 text-xs bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => void handleReplyReview(r)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer whitespace-nowrap"
                      >
                        Responder
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'galeria' && (
            <div className="space-y-3">
              {photos.length === 0 ? (
                <p className="text-sm text-[#55635E] bg-white border border-[#E2DED6] rounded-xl p-6 text-center">
                  No hay fotos en la galería todavía.
                </p>
              ) : (
                photos.map((p) => (
                  <div
                    key={p.id}
                    className="bg-white border border-[#E2DED6] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#1A2220]">
                        {p.title}
                        {p.isFeatured && <span className="ml-2 text-xs text-[#C56F34]">Destacada</span>}
                        {p.status === 'oculta' && <span className="ml-2 text-xs text-[#9A2E26]">(Oculta)</span>}
                      </p>
                      <p className="text-xs text-[#55635E]">
                        {CATEGORY_LABELS[p.activityCategory]} · Por {p.authorName} · {p.likeCount} me gusta
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleFeaturedPhoto(p)}
                        className={`p-2 rounded-lg cursor-pointer ${
                          p.isFeatured ? 'text-[#C56F34] bg-[#C56F34]/10' : 'text-[#55635E] hover:bg-[#F4ECE0]'
                        }`}
                        title={p.isFeatured ? 'Quitar destacada' : 'Destacar foto'}
                      >
                        <Star className={`w-4 h-4 ${p.isFeatured ? 'fill-[#C56F34]' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleTogglePhotoStatus(p)}
                        className="p-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] cursor-pointer"
                        title={p.status === 'publicada' ? 'Ocultar' : 'Publicar'}
                      >
                        {p.status === 'publicada' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await removePhoto(user, p, likedPhotoIds.has(p.id));
                          await onRefreshAll();
                          showSuccess('Foto eliminada.');
                        }}
                        className="p-2 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'actividades' && (
            <div className="space-y-6">
              {hasOnlyFallbackActivities && (
                <div className="bg-white border border-[#E2DED6] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0E3D3A]">
                      Publicar catálogo inicial en Firestore
                    </p>
                    <p className="text-xs text-[#55635E] mt-0.5">
                      Actualmente se muestran las 4 actividades base. Guárdalas en la base de datos para poder editarlas o agregar más.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSeedCatalog()}
                    disabled={savingAct}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer whitespace-nowrap disabled:opacity-60"
                  >
                    Guardar catálogo base
                  </button>
                </div>
              )}

              <div className="space-y-2.5">
                {activities.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white border border-[#E2DED6] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#1A2220]">{a.title}</p>
                      <p className="text-xs text-[#55635E]">
                        {CATEGORY_LABELS[a.category]} · {a.duration} · {a.priceLabel}
                      </p>
                    </div>
                    {!a.isDefaultFallback && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditActivity(a)}
                          className="text-xs font-semibold text-[#0E3D3A] hover:underline cursor-pointer"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeActivity(a.id);
                            await onRefreshAll();
                            showSuccess('Actividad eliminada.');
                          }}
                          className="p-1.5 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSaveActivity} className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#0E3D3A] flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  <span>{editingActId ? 'Editar actividad' : 'Agregar nueva actividad'}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={actTitle}
                    onChange={(e) => setActTitle(e.target.value)}
                    placeholder="Nombre (ej: Cabalgata nocturna)"
                    required
                    minLength={LIMITS.titleMin}
                    maxLength={LIMITS.titleMax}
                    className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                  <select
                    value={actCategory}
                    onChange={(e) => setActCategory(e.target.value as ActivityCategory)}
                    className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  >
                    {(Object.keys(CATEGORY_LABELS) as ActivityCategory[]).map((k) => (
                      <option key={k} value={k}>{CATEGORY_LABELS[k]}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={actDuration}
                    onChange={(e) => setActDuration(e.target.value)}
                    placeholder="Duración (ej: 3 horas)"
                    required
                    className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                  <select
                    value={actDifficulty}
                    onChange={(e) => setActDifficulty(e.target.value as ActivityDifficulty)}
                    className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  >
                    {(Object.keys(DIFFICULTY_LABELS) as ActivityDifficulty[]).map((k) => (
                      <option key={k} value={k}>{DIFFICULTY_LABELS[k]}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={actPrice}
                    onChange={(e) => setActPrice(e.target.value)}
                    placeholder="Referencia de valor"
                    required
                    className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg sm:col-span-2"
                  />
                </div>
                <textarea
                  rows={2}
                  value={actSummary}
                  onChange={(e) => setActSummary(e.target.value)}
                  placeholder="Descripción breve de la experiencia"
                  required
                  minLength={LIMITS.summaryMin}
                  maxLength={LIMITS.summaryMax}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
                />
                <textarea
                  rows={2}
                  value={actHighlights}
                  onChange={(e) => setActHighlights(e.target.value)}
                  placeholder="Puntos destacados (uno por línea, máximo 6)"
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
                />
                <div className="flex justify-end gap-2">
                  {editingActId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingActId(null);
                        setActTitle('');
                        setActSummary('');
                        setActHighlights('');
                      }}
                      className="px-3 py-2 text-xs text-[#55635E] cursor-pointer"
                    >
                      Cancelar edición
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={savingAct}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60"
                  >
                    {savingAct ? 'Guardando...' : editingActId ? 'Actualizar' : 'Agregar'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {tab === 'negocio' && (
            <form onSubmit={handleSaveSettings} className="bg-white border border-[#E2DED6] rounded-xl p-5 sm:p-6 space-y-5">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
                  Datos públicos de contacto
                </h3>
                <p className="text-xs text-[#55635E] mt-0.5">
                  Cambiar estos campos actualiza al instante el correo, responsable e Instagram visibles para tus clientes.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[#E2DED6]">
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Nombre de contacto o encargado
                  </label>
                  <input
                    type="text"
                    value={setContactName}
                    onChange={(e) => setSetContactName(e.target.value)}
                    placeholder="Ej: Equipo Cabalgatas Menque"
                    maxLength={LIMITS.contactNameMax}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Correo público de contacto
                  </label>
                  <input
                    type="email"
                    value={setContactEmail}
                    onChange={(e) => setSetContactEmail(e.target.value)}
                    placeholder="contacto@tudominio.cl"
                    maxLength={LIMITS.emailMax}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Instagram (opcional)
                  </label>
                  <input
                    type="text"
                    value={setInstagram}
                    onChange={(e) => setSetInstagram(e.target.value)}
                    placeholder="@cabalgatasmenque o https://instagram.com/cabalgatasmenque"
                    maxLength={LIMITS.instagramMax}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
                  WhatsApp, horarios y ubicación
                </h3>
                <p className="text-xs text-[#55635E] mt-0.5">
                  Estos datos aparecen en el mapa, la sección de horarios y los botones de WhatsApp.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Número de WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={setWhatsapp}
                    onChange={(e) => setSetWhatsapp(e.target.value)}
                    placeholder="+56 9 1234 5678"
                    maxLength={25}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Mensaje inicial de WhatsApp
                  </label>
                  <input
                    type="text"
                    value={setWhatsappMsg}
                    onChange={(e) => setSetWhatsappMsg(e.target.value)}
                    maxLength={240}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Nombre visible del lugar
                  </label>
                  <input
                    type="text"
                    value={setLocationLabel}
                    onChange={(e) => setSetLocationLabel(e.target.value)}
                    required
                    minLength={2}
                    maxLength={120}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Búsqueda para Google Maps
                  </label>
                  <input
                    type="text"
                    value={setMapQuery}
                    onChange={(e) => setSetMapQuery(e.target.value)}
                    required
                    minLength={2}
                    maxLength={140}
                    placeholder="Ej: Menque, Región del Biobío, Chile"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Latitud exacta (opcional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={setLat}
                    onChange={(e) => setSetLat(e.target.value)}
                    placeholder="-36.556722"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Longitud exacta (opcional)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={setLng}
                    onChange={(e) => setSetLng(e.target.value)}
                    placeholder="-72.864361"
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                  Horarios de atención
                </label>
                <textarea
                  rows={2}
                  value={setScheduleText}
                  onChange={(e) => setSetScheduleText(e.target.value)}
                  maxLength={280}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                  Nota sobre tarifas y reservas
                </label>
                <textarea
                  rows={2}
                  value={setPriceNote}
                  onChange={(e) => setSetPriceNote(e.target.value)}
                  maxLength={280}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                  Indicaciones de encuentro
                </label>
                <textarea
                  rows={2}
                  value={setMeetingNotes}
                  onChange={(e) => setSetMeetingNotes(e.target.value)}
                  maxLength={280}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
                />
              </div>

              {/* Blocked dates editor */}
              <div className="pt-4 border-t border-[#E2DED6] space-y-2.5">
                <div>
                  <h4 className="text-xs font-semibold text-[#1A2220]">
                    Fechas bloqueadas sin disponibilidad
                  </h4>
                  <p className="text-[11px] text-[#55635E]">
                    Los clientes verán un aviso si intentan solicitar un día bloqueado (máximo {LIMITS.blockedDatesMax}).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="date"
                    value={newBlockedDate}
                    min={getTodayDateStr()}
                    onChange={(e) => setNewBlockedDate(e.target.value)}
                    className="px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const d = newBlockedDate.trim();
                      if (!REGEX.date.test(d)) return;
                      if (!blockedDates.includes(d) && blockedDates.length < LIMITS.blockedDatesMax) {
                        setBlockedDates((prev) => [...prev, d].sort());
                      }
                      setNewBlockedDate('');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] rounded-lg hover:bg-[#F4ECE0] cursor-pointer"
                  >
                    Bloquear fecha
                  </button>
                </div>
                {blockedDates.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {blockedDates.map((dateStr) => (
                      <span
                        key={dateStr}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FDF4EC] border border-[#E8C5A5] text-xs font-medium text-[#9A4E1A] tabular-nums"
                      >
                        <span>{formatDateEs(dateStr)}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setBlockedDates((prev) => prev.filter((item) => item !== dateStr))
                          }
                          aria-label={`Desbloquear ${formatDateEs(dateStr)}`}
                          className="hover:text-[#0E3D3A] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Capacity per slot & online payment / bank transfer config */}
              <div className="pt-4 border-t border-[#E2DED6] space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-[#1A2220]">
                    Cupos por franja horaria y pagos en línea
                  </h4>
                  <p className="text-[11px] text-[#55635E]">
                    Los cupos se descuentan automáticamente al confirmar una solicitud. El enlace de pago y datos de transferencia son opcionales y solo se muestran si los completas.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Máx. personas / horario
                    </label>
                    <input
                      type="number"
                      min={LIMITS.maxGuestsPerSlotMin}
                      max={LIMITS.maxGuestsPerSlotMax}
                      value={maxGuestsPerSlot}
                      onChange={(e) => setMaxGuestsPerSlot(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Enlace de pago (Webpay / Mercado Pago / Flow, opcional)
                    </label>
                    <input
                      type="url"
                      value={paymentUrl}
                      onChange={(e) => setPaymentUrl(e.target.value)}
                      maxLength={LIMITS.paymentUrlMax}
                      placeholder="https://link.mercadopago.cl/..."
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                    Instrucciones de transferencia o abono (opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={paymentInstructions}
                    onChange={(e) => setPaymentInstructions(e.target.value)}
                    maxLength={LIMITS.paymentInstructionsMax}
                    placeholder="Ej: Banco, tipo de cuenta, RUT, correo de comprobante y porcentaje de abono."
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60"
                >
                  {savingSettings ? 'Guardando...' : 'Guardar contacto y configuración'}
                </button>
              </div>
            </form>
          )}

          {tab === 'admins' && (
            <div className="space-y-5">
              <div className="bg-white border border-[#E2DED6] rounded-xl p-5 sm:p-6 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
                    Administradores del emprendimiento
                  </h3>
                  <p className="text-xs text-[#55635E] mt-0.5 leading-relaxed">
                    Agrega el correo de Google de cualquier persona encargada para que pueda administrar reservas, reseñas, galería, actividades y contacto al iniciar sesión. El correo público que ven tus clientes se cambia en la pestaña <strong className="text-[#1A2220]">Contacto y mapa</strong>.
                  </p>
                </div>

                <div className="rounded-xl bg-[#F4ECE0]/70 border border-[#E2DED6] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <ShieldCheck className="w-5 h-5 text-[#0E3D3A] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0E3D3A] truncate">
                        {ADMIN_EMAIL}
                      </p>
                      <p className="text-xs text-[#55635E]">
                        Cuenta principal protegida (respaldo permanente para evitar bloqueos)
                      </p>
                    </div>
                  </div>
                </div>

                {loadingAdmins ? (
                  <p className="text-sm text-[#55635E]">Cargando administradores...</p>
                ) : adminEmails.length === 0 ? (
                  <p className="text-xs text-[#55635E] py-2">
                    Aún no has agregado otros correos administradores.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {adminEmails.map((item) => (
                      <li
                        key={item.email}
                        className="bg-[#FAF9F6] border border-[#E2DED6] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#1A2220] truncate">
                            {item.email}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <input
                              type="text"
                              value={labelDrafts[item.email] ?? ''}
                              onChange={(e) =>
                                setLabelDrafts((prev) => ({
                                  ...prev,
                                  [item.email]: e.target.value,
                                }))
                              }
                              maxLength={LIMITS.adminLabelMax}
                              placeholder="Rol o nombre (ej: Encargada reservas)"
                              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#E2DED6] rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => void handleUpdateAdminLabel(item.email)}
                              className="px-3 py-1.5 text-xs font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] rounded-lg hover:bg-[#F4ECE0] cursor-pointer whitespace-nowrap"
                            >
                              Guardar
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveAdmin(item.email)}
                          className="p-2 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer self-end sm:self-center shrink-0"
                          title="Quitar acceso de administrador"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <form
                onSubmit={handleAddAdmin}
                className="bg-white border border-[#E2DED6] rounded-xl p-5 sm:p-6 space-y-3"
              >
                <h4 className="font-display text-lg font-semibold text-[#0E3D3A] flex items-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  <span>Agregar nuevo administrador</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Correo de Google
                    </label>
                    <input
                      type="email"
                      value={newAdminEmail}
                      onChange={(e) => setNewAdminEmail(e.target.value)}
                      required
                      maxLength={LIMITS.emailMax}
                      placeholder="nuevo.admin@gmail.com"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1A2220] mb-1">
                      Nombre o cargo (opcional)
                    </label>
                    <input
                      type="text"
                      value={newAdminLabel}
                      onChange={(e) => setNewAdminLabel(e.target.value)}
                      maxLength={LIMITS.adminLabelMax}
                      placeholder="Ej: Socio / Coordinación"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    />
                  </div>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={savingAdmin}
                    className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60"
                  >
                    {savingAdmin ? 'Agregando...' : 'Autorizar administrador'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
