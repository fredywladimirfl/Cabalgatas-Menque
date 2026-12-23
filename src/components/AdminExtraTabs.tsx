import {
  BarChart3,
  CheckCircle2,
  Circle,
  Compass,
  Gift,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Tag,
  Trash2,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  parseCoordinatePair,
  TRAIL_MAP_ROUTES,
} from '../data/trailStops';
import {
  buildWhatsAppHref,
  removeRoute,
  removeVoucherAsAdmin,
  saveRoute,
  saveSiteSettings,
  seedDefaultRoutesForAdmin,
  updateVoucherStatusAsAdmin,
} from '../lib/firestoreService';
import {
  formatClp,
  formatDateEs,
  LIMITS,
  normalizeVoucherCode,
} from '../lib/validation';
import {
  ActivityCategory,
  CATEGORY_LABELS,
  CouponRecord,
  InquiryRecord,
  PhotoRecord,
  ReviewRecord,
  RoutePricingItem,
  SiteSettingsRecord,
  TrailStopOverride,
  VOUCHER_STATUS_LABELS,
  VoucherRecord,
  VoucherStatus,
} from '../types/menque';

/* -----------------------------------------------------------
   1. RESUMEN KPI DASHBOARD TAB (zero extra Firestore reads)
----------------------------------------------------------- */
interface AdminResumenTabProps {
  inquiries: InquiryRecord[];
  coupons: CouponRecord[];
  vouchers: VoucherRecord[];
  routes: RoutePricingItem[];
  reviews: ReviewRecord[];
  photos: PhotoRecord[];
  settings: SiteSettingsRecord;
  onJumpTab: (tab: 'rutas' | 'negocio' | 'paradas' | 'galeria') => void;
}

export function AdminResumenTab({
  inquiries,
  coupons,
  vouchers,
  routes,
  reviews,
  photos,
  settings,
  onJumpTab,
}: AdminResumenTabProps) {
  const stats = useMemo(() => {
    const totalInq = inquiries.length;
    const newInq = inquiries.filter((i) => i.status === 'nueva').length;
    const confirmedInq = inquiries.filter((i) => i.status === 'confirmada');
    const confirmRate =
      totalInq > 0 ? Math.round((confirmedInq.length / totalInq) * 100) : 0;

    const confirmedRevenueClp = confirmedInq.reduce(
      (sum, i) => sum + (i.estimatedTotalClp ?? 0),
      0
    );

    const activeCoupons = coupons.filter((c) => c.active).length;
    const couponUses = coupons.reduce((sum, c) => sum + c.usedCount, 0);

    const voucherPending = vouchers.filter((v) => v.status === 'pendiente').length;
    const voucherPaid = vouchers.filter((v) => v.status === 'pagado').length;
    const voucherRedeemed = vouchers.filter((v) => v.status === 'canjeado').length;

    const countsByLabel = new Map<string, number>();
    inquiries.forEach((inq) => {
      const label = inq.routeName || CATEGORY_LABELS[inq.activityCategory];
      countsByLabel.set(label, (countsByLabel.get(label) ?? 0) + 1);
    });
    const topRequested = Array.from(countsByLabel.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
    const maxCount = topRequested[0]?.count ?? 1;

    return {
      totalInq,
      newInq,
      confirmedCount: confirmedInq.length,
      confirmRate,
      confirmedRevenueClp,
      activeCoupons,
      couponUses,
      voucherPending,
      voucherPaid,
      voucherRedeemed,
      topRequested,
      maxCount,
    };
  }, [inquiries, coupons, vouchers]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#E2DED6] rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#55635E]">
            Solicitudes
          </p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#0E3D3A] mt-1 tabular-nums">
            {stats.totalInq}
          </p>
          <p className="text-[11px] text-[#C56F34] font-medium mt-1 tabular-nums">
            {stats.newInq} nuevas por atender
          </p>
        </div>

        <div className="bg-white border border-[#E2DED6] rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#55635E]">
            Confirmación
          </p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#0E3D3A] mt-1 tabular-nums">
            {stats.confirmRate}%
          </p>
          <p className="text-[11px] text-[#176B45] font-medium mt-1 tabular-nums">
            {stats.confirmedCount} reservas confirmadas
          </p>
        </div>

        <div className="bg-white border border-[#E2DED6] rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#55635E]">
            Ingresos est. conf.
          </p>
          <p className="font-display text-xl sm:text-2xl font-semibold text-[#0E3D3A] mt-1 tabular-nums leading-tight">
            {formatClp(stats.confirmedRevenueClp)}
          </p>
          <p className="text-[11px] text-[#55635E] mt-1">
            Según rutas con tarifa
          </p>
        </div>

        <div className="bg-white border border-[#E2DED6] rounded-xl p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#55635E]">
            Vouchers regalo
          </p>
          <p className="font-display text-2xl sm:text-3xl font-semibold text-[#0E3D3A] mt-1 tabular-nums">
            {vouchers.length}
          </p>
          <p className="text-[11px] text-[#55635E] mt-1 tabular-nums">
            {stats.voucherPaid} activos · {stats.voucherPending} pend. · {stats.voucherRedeemed} canje
          </p>
        </div>
      </div>

      {/* Horizontal bar breakdown of most requested routes / experiences */}
      <div className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#C56F34]" />
          <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
            Rutas y experiencias más solicitadas
          </h3>
        </div>

        {stats.topRequested.length === 0 ? (
          <p className="text-xs text-[#55635E] py-3">
            Aún no hay suficientes solicitudes para mostrar tendencias.
          </p>
        ) : (
          <div className="space-y-3">
            {stats.topRequested.map((item) => {
              const pct = Math.max(8, Math.round((item.count / stats.maxCount) * 100));
              return (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#1A2220] truncate">
                      {item.label}
                    </span>
                    <span className="font-semibold text-[#0E3D3A] tabular-nums shrink-0">
                      {item.count} {item.count === 1 ? 'solicitud' : 'solicitudes'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F4ECE0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0E3D3A] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-[#FAF9F6] border border-[#E2DED6] rounded-xl p-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[#55635E]">
            <Tag className="w-3.5 h-3.5 text-[#C56F34]" />
            Cupones activos / usos
          </span>
          <strong className="text-[#0E3D3A] tabular-nums">
            {stats.activeCoupons} / {stats.couponUses}
          </strong>
        </div>
        <div className="bg-[#FAF9F6] border border-[#E2DED6] rounded-xl p-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[#55635E]">
            <MapPin className="w-3.5 h-3.5 text-[#C56F34]" />
            Rutas publicadas
          </span>
          <strong className="text-[#0E3D3A] tabular-nums">
            {routes.filter((r) => r.active !== false).length}
          </strong>
        </div>
        <div className="bg-[#FAF9F6] border border-[#E2DED6] rounded-xl p-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[#55635E]">
            <Gift className="w-3.5 h-3.5 text-[#C56F34]" />
            Reseñas / Fotos
          </span>
          <strong className="text-[#0E3D3A] tabular-nums">
            {reviews.length} / {photos.length}
          </strong>
        </div>
      </div>

      {/* Live launch readiness checklist */}
      {(() => {
        const hasPersistedRoutes = routes.length > 0 && routes.some((r) => !r.isDefaultFallback);
        const hasContactConfigured = Boolean(settings.whatsappNumber.trim() && settings.scheduleText.trim());
        const hasPaymentConfigured = Boolean(settings.paymentUrl?.trim() || settings.paymentInstructions?.trim());
        const hasGpsStops = (settings.trailStopOverrides?.length ?? 0) > 0;
        const hasSlotCap = (settings.maxGuestsPerSlot ?? 0) > 0;
        const hasRealPhotos = photos.length > 0;

        const checklistItems: Array<{
          label: string;
          detail: string;
          done: boolean;
          tab: 'rutas' | 'negocio' | 'paradas' | 'galeria';
          cta: string;
        }> = [
          {
            label: 'Rutas y tarifas guardadas',
            detail: hasPersistedRoutes ? 'Editables en línea desde tu panel.' : 'Actualmente se muestran las 6 rutas base.',
            done: hasPersistedRoutes,
            tab: 'rutas',
            cta: 'Revisar rutas',
          },
          {
            label: 'WhatsApp y horarios activos',
            detail: hasContactConfigured ? `${settings.whatsappNumber}` : 'Completa teléfono y horario.',
            done: hasContactConfigured,
            tab: 'negocio',
            cta: 'Editar contacto',
          },
          {
            label: 'Cupos máximos por franja horaria',
            detail: `Límite actual: ${settings.maxGuestsPerSlot ?? 10} personas por horario.`,
            done: hasSlotCap,
            tab: 'negocio',
            cta: 'Ajustar cupos',
          },
          {
            label: 'Datos de abono o link de pago',
            detail: hasPaymentConfigured ? 'Visibles al reservar y generar vouchers.' : 'Opcional: agrega transferencia o Webpay/Mercado Pago.',
            done: hasPaymentConfigured,
            tab: 'negocio',
            cta: 'Configurar pago',
          },
          {
            label: 'Paradas escénicas con GPS real',
            detail: hasGpsStops
              ? `${settings.trailStopOverrides?.length} parada(s) verificada(s) en el mapa.`
              : 'Hoy se muestran posiciones referenciales desde Menque.',
            done: hasGpsStops,
            tab: 'paradas',
            cta: 'Cargar GPS',
          },
          {
            label: 'Fotos reales en la galería comunitaria',
            detail: hasRealPhotos ? `${photos.length} foto(s) publicada(s).` : 'Sube fotos reales de tus salidas y caballos.',
            done: hasRealPhotos,
            tab: 'galeria',
            cta: 'Ir a galería',
          },
        ];

        const doneCount = checklistItems.filter((item) => item.done).length;

        return (
          <div className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
                  Lista de puesta a punto
                </h3>
                <p className="text-xs text-[#55635E]">
                  Estado real de la configuración operativa antes de compartir ampliamente la página.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#0E3D3A] bg-[#F4ECE0] px-2.5 py-1 rounded-full tabular-nums">
                {doneCount}/{checklistItems.length} listos
              </span>
            </div>

            <ul className="divide-y divide-[#E2DED6]/80">
              {checklistItems.map((item) => (
                <li
                  key={item.label}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#176B45] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#C56F34] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#1A2220]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[#55635E]">{item.detail}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpTab(item.tab)}
                    className="text-xs font-semibold text-[#0E3D3A] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {item.cta}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })()}
    </div>
  );
}

/* -----------------------------------------------------------
   2. EDITABLE ROUTES & PRICING TAB
----------------------------------------------------------- */
interface AdminRutasTabProps {
  user: User;
  routes: RoutePricingItem[];
  onRefreshRoutes: () => Promise<void>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminRutasTab({
  user,
  routes,
  onRefreshRoutes,
  onSuccess,
  onError,
}: AdminRutasTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [routeName, setRouteName] = useState('');
  const [duration, setDuration] = useState('2 horas');
  const [priceValue, setPriceValue] = useState('25000');
  const [note, setNote] = useState('');
  const [category, setCategory] = useState<ActivityCategory>('cabalgata_trekking');
  const [featured, setFeatured] = useState(false);
  const [instagramChoice, setInstagramChoice] = useState(false);
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const hasOnlyFallback = routes.length === 0 || routes.every((r) => r.isDefaultFallback);

  const resetForm = () => {
    setEditingId(null);
    setRouteName('');
    setDuration('2 horas');
    setPriceValue('25000');
    setNote('');
    setCategory('cabalgata_trekking');
    setFeatured(false);
    setInstagramChoice(false);
    setActive(true);
  };

  const handleEdit = (r: RoutePricingItem) => {
    if (r.isDefaultFallback) return;
    setEditingId(r.id);
    setRouteName(r.routeName);
    setDuration(r.duration);
    setPriceValue(String(r.priceValue));
    setNote(r.note);
    setCategory(r.category);
    setFeatured(Boolean(r.featured));
    setInstagramChoice(Boolean(r.instagramChoice));
    setActive(r.active !== false);
  };

  const handleSeed = async () => {
    setSaving(true);
    try {
      await seedDefaultRoutesForAdmin(user);
      await onRefreshRoutes();
      onSuccess('Rutas y tarifas iniciales guardadas en la base de datos.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudieron guardar las rutas iniciales.');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const numericPrice = Math.max(0, Math.round(Number(priceValue) || 0));
      await saveRoute(user, {
        id: editingId ?? undefined,
        routeName,
        duration,
        priceValue: numericPrice,
        priceLabel: formatClp(numericPrice),
        note,
        category,
        featured,
        instagramChoice,
        sortOrder: editingId
          ? routes.find((r) => r.id === editingId)?.sortOrder ?? routes.length + 1
          : routes.length + 1,
        active,
      });
      resetForm();
      await onRefreshRoutes();
      onSuccess(editingId ? 'Ruta actualizada.' : 'Nueva ruta creada.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo guardar la ruta.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {hasOnlyFallback && (
        <div className="bg-white border border-[#E2DED6] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#0E3D3A]">
              Guardar rutas base para editar tarifas
            </p>
            <p className="text-xs text-[#55635E] mt-0.5">
              Actualmente se muestran las 6 rutas iniciales. Al guardarlas podrás modificar sus precios, notas y visibilidad desde aquí.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSeed()}
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            Guardar rutas base
          </button>
        </div>
      )}

      <div className="space-y-2.5">
        {routes.map((r) => (
          <div
            key={r.id}
            className="bg-white border border-[#E2DED6] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="font-semibold text-sm text-[#1A2220] flex flex-wrap items-center gap-2">
                <span>{r.routeName}</span>
                {r.featured && (
                  <span className="text-[11px] font-medium text-[#C56F34]">Destacada</span>
                )}
                {r.active === false && (
                  <span className="text-[11px] font-medium text-[#9A2E26]">(Oculta)</span>
                )}
              </p>
              <p className="text-xs text-[#55635E] tabular-nums">
                {r.duration} · {r.priceLabel} p/p · {CATEGORY_LABELS[r.category]}
              </p>
            </div>
            {!r.isDefaultFallback && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleEdit(r)}
                  className="text-xs font-semibold text-[#0E3D3A] hover:underline cursor-pointer"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await removeRoute(r.id);
                    await onRefreshRoutes();
                    if (editingId === r.id) resetForm();
                    onSuccess('Ruta eliminada.');
                  }}
                  className="p-1.5 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer"
                  aria-label={`Eliminar ruta ${r.routeName}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-3"
      >
        <h3 className="font-display text-lg font-semibold text-[#0E3D3A] flex items-center gap-2">
          <Plus className="w-4 h-4" />
          <span>{editingId ? 'Editar ruta y tarifa' : 'Agregar nueva ruta'}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={routeName}
            onChange={(e) => setRouteName(e.target.value)}
            required
            minLength={LIMITS.titleMin}
            maxLength={LIMITS.titleMax}
            placeholder="Nombre (ej: Atardecer en Menque)"
            className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
          />
          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            required
            minLength={LIMITS.durationMin}
            maxLength={LIMITS.durationMax}
            placeholder="Duración (ej: 2 horas y media)"
            className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
          />
          <input
            type="number"
            value={priceValue}
            onChange={(e) => setPriceValue(e.target.value)}
            required
            min={0}
            max={LIMITS.routePriceMax}
            step={500}
            placeholder="Tarifa por persona (CLP)"
            className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg tabular-nums"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ActivityCategory)}
            className="px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
          >
            {(Object.keys(CATEGORY_LABELS) as ActivityCategory[]).map((k) => (
              <option key={k} value={k}>
                {CATEGORY_LABELS[k]}
              </option>
            ))}
          </select>
        </div>

        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={LIMITS.routeNoteMax}
          placeholder="Descripción corta visible en la tarjeta de tarifas"
          className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg resize-none"
        />

        <div className="flex flex-wrap gap-4 text-xs text-[#1A2220]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="rounded border-[#C9C2B6]"
            />
            <span>Marcar como destacada</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={instagramChoice}
              onChange={(e) => setInstagramChoice(e.target.checked)}
              className="rounded border-[#C9C2B6]"
            />
            <span>Mostrar botón Instagram</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="rounded border-[#C9C2B6]"
            />
            <span>Visible públicamente</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-2 text-xs text-[#55635E] cursor-pointer"
            >
              Cancelar edición
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Guardando...' : editingId ? 'Actualizar ruta' : 'Agregar ruta'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* -----------------------------------------------------------
   3. GIFT VOUCHERS VALIDATION & STATUS WORKFLOW TAB
----------------------------------------------------------- */
interface AdminVouchersTabProps {
  vouchers: VoucherRecord[];
  loading: boolean;
  settings: SiteSettingsRecord;
  onRefreshVouchers: () => Promise<void>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminVouchersTab({
  vouchers,
  loading,
  settings,
  onRefreshVouchers,
  onSuccess,
  onError,
}: AdminVouchersTabProps) {
  const [searchCode, setSearchCode] = useState('');
  const [statusDrafts, setStatusDrafts] = useState<Record<string, VoucherStatus>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [expiryDrafts, setExpiryDrafts] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = normalizeVoucherCode(searchCode);
    if (!q) return vouchers;
    return vouchers.filter((v) => v.code.includes(q));
  }, [vouchers, searchCode]);

  const handleSave = async (v: VoucherRecord) => {
    try {
      const nextStatus = statusDrafts[v.code] ?? v.status;
      const nextNote = noteDrafts[v.code] ?? v.adminNotes ?? '';
      const nextExpiry = expiryDrafts[v.code] ?? v.expiresAt;
      await updateVoucherStatusAsAdmin(v.code, nextStatus, nextNote, nextExpiry);
      await onRefreshVouchers();
      onSuccess(`Voucher ${v.code} actualizado a "${VOUCHER_STATUS_LABELS[nextStatus]}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudo actualizar el voucher.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#E2DED6] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
            Tarjetas de regalo registradas
          </h3>
          <p className="text-xs text-[#55635E]">
            Activa un voucher como <strong>Pagado</strong> al recibir la transferencia, o márcalo como <strong>Canjeado</strong> tras la cabalgata.
          </p>
        </div>
        <div className="relative w-full sm:w-52">
          <Search className="w-3.5 h-3.5 text-[#55635E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
            placeholder="Buscar MQ-..."
            className="w-full pl-8 pr-3 py-2 text-xs bg-[#FAF9F6] border border-[#E2DED6] rounded-lg uppercase tracking-wide"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#55635E]">Cargando vouchers...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-[#55635E] bg-white border border-[#E2DED6] rounded-xl p-6 text-center">
          No hay vouchers registrados {searchCode ? 'con ese código.' : 'todavía.'}
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((v) => {
            const currentStatus = statusDrafts[v.code] ?? v.status;
            const waHref = buildWhatsAppHref(
              settings.whatsappNumber,
              `Hola, sobre el voucher ${v.code} (${v.experienceLabel}) — estado: ${VOUCHER_STATUS_LABELS[currentStatus]}.`
            );
            return (
              <div
                key={v.code}
                className="bg-white border border-[#E2DED6] rounded-xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-semibold text-[#0E3D3A] tracking-wide">
                        {v.code}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          v.status === 'pagado'
                            ? 'bg-[#EEF6F1] text-[#176B45]'
                            : v.status === 'pendiente'
                              ? 'bg-[#FDF4EC] text-[#9A4E1A]'
                              : 'bg-[#ECE9E2] text-[#55635E]'
                        }`}
                      >
                        {VOUCHER_STATUS_LABELS[v.status]}
                      </span>
                    </div>
                    <p className="text-xs text-[#1A2220] mt-0.5">
                      {v.experienceLabel} · {v.amountClp > 0 ? formatClp(v.amountClp) : 'Valor a coordinar'}
                    </p>
                    <p className="text-[11px] text-[#55635E]">
                      {v.recipientName ? `Para: ${v.recipientName}` : 'Sin nombre destino'}
                      {v.senderName ? ` · De: ${v.senderName}` : ''}
                      {v.expiresAt ? ` · Vence: ${formatDateEs(v.expiresAt)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <select
                      value={currentStatus}
                      onChange={(e) =>
                        setStatusDrafts((prev) => ({
                          ...prev,
                          [v.code]: e.target.value as VoucherStatus,
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs font-medium bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                    >
                      {(Object.keys(VOUCHER_STATUS_LABELS) as VoucherStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {VOUCHER_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await removeVoucherAsAdmin(v.code);
                        await onRefreshVouchers();
                        onSuccess(`Voucher ${v.code} eliminado.`);
                      }}
                      className="p-1.5 rounded-lg text-[#9A2E26] hover:bg-[#9A2E26]/10 cursor-pointer"
                      aria-label={`Eliminar voucher ${v.code}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="date"
                    value={expiryDrafts[v.code] ?? v.expiresAt}
                    onChange={(e) =>
                      setExpiryDrafts((prev) => ({ ...prev, [v.code]: e.target.value }))
                    }
                    className="px-2.5 py-1.5 text-xs bg-[#FAF9F6] border border-[#E2DED6] rounded-lg sm:w-40"
                    title="Fecha de vigencia"
                  />
                  <input
                    type="text"
                    value={noteDrafts[v.code] ?? v.adminNotes ?? ''}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [v.code]: e.target.value }))
                    }
                    maxLength={LIMITS.voucherAdminNotesMax}
                    placeholder="Nota interna (ej: Transferencia verificada)"
                    className="flex-1 px-3 py-1.5 text-xs bg-[#FAF9F6] border border-[#E2DED6] rounded-lg"
                  />
                  {waHref && (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#176B45] bg-[#EEF6F1] hover:bg-[#DCECE2] whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WA</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleSave(v)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer whitespace-nowrap"
                  >
                    Guardar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -----------------------------------------------------------
   4. EXACT GPS TRAIL STOPS EDITOR TAB
----------------------------------------------------------- */
interface AdminParadasGpsTabProps {
  settings: SiteSettingsRecord;
  onRefreshAll: () => Promise<void>;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AdminParadasGpsTab({
  settings,
  onRefreshAll,
  onSuccess,
  onError,
}: AdminParadasGpsTabProps) {
  const [inputs, setInputs] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    (settings.trailStopOverrides ?? []).forEach((o) => {
      initial[o.id] = `${o.lat}, ${o.lng}`;
    });
    return initial;
  });
  const [saving, setSaving] = useState(false);

  const editableTrails = useMemo(
    () => TRAIL_MAP_ROUTES.filter((r) => r.stops.some((s) => s.kind !== 'inicio')),
    []
  );

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const nextOverrides: TrailStopOverride[] = [];
      for (const trail of editableTrails) {
        for (const stop of trail.stops) {
          if (stop.kind === 'inicio') continue;
          const raw = (inputs[stop.id] ?? '').trim();
          if (!raw) continue;
          const parsed = parseCoordinatePair(raw);
          if (!parsed) {
            throw new Error(
              `Coordenadas inválidas en "${stop.label}". Usa decimal (ej: -36.5567, -72.8643) o grados (ej: 36°33'24.2"S 72°51'51.7"W).`
            );
          }
          nextOverrides.push({ id: stop.id, lat: parsed.lat, lng: parsed.lng });
        }
      }

      await saveSiteSettings({
        ...settings,
        trailStopOverrides: nextOverrides,
      });
      await onRefreshAll();
      onSuccess(
        nextOverrides.length > 0
          ? `${nextOverrides.length} parada(s) GPS actualizadas en el mapa.`
          : 'Se restauraron las posiciones referenciales de las paradas.'
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'No se pudieron guardar las paradas GPS.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="bg-white border border-[#E2DED6] rounded-xl p-5">
        <div className="flex items-start gap-2.5">
          <Compass className="w-5 h-5 text-[#C56F34] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display text-lg font-semibold text-[#0E3D3A]">
              Coordenadas GPS de paradas escénicas
            </h3>
            <p className="text-xs text-[#55635E] mt-0.5 leading-relaxed">
              Pega coordenadas exactas desde Google Maps o tu teléfono en formato decimal (ej: <span className="font-medium text-[#1A2220]">-36.5603, -72.8609</span>) o en grados (ej: <span className="font-medium text-[#1A2220]">36°33&apos;24.2&quot;S 72°51&apos;51.7&quot;W</span>). Si dejas un campo vacío, esa parada se mostrará en su posición referencial.
            </p>
          </div>
        </div>
      </div>

      {editableTrails.map((trail) => (
        <div
          key={trail.id}
          className="bg-white border border-[#E2DED6] rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: trail.color }}
            />
            <h4 className="font-display text-base font-semibold text-[#0E3D3A]">
              {trail.title}
            </h4>
          </div>

          <div className="space-y-2.5">
            {trail.stops
              .filter((s) => s.kind !== 'inicio')
              .map((stop) => {
                const value = inputs[stop.id] ?? '';
                const parsed = value.trim() ? parseCoordinatePair(value) : null;
                return (
                  <div
                    key={stop.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <div className="sm:col-span-5 min-w-0">
                      <p className="text-xs font-semibold text-[#1A2220]">
                        {stop.order}. {stop.label}
                      </p>
                      <p className="text-[11px] text-[#55635E] truncate">{stop.description}</p>
                    </div>
                    <div className="sm:col-span-7 flex items-center gap-2">
                      <input
                        type="text"
                        value={value}
                        onChange={(e) =>
                          setInputs((prev) => ({ ...prev, [stop.id]: e.target.value }))
                        }
                        placeholder="Ej: -36.5603, -72.8609 o vacío (referencial)"
                        className={`flex-1 px-3 py-2 text-xs bg-[#FAF9F6] border rounded-lg tabular-nums ${
                          value.trim() && !parsed
                            ? 'border-[#9A2E26]'
                            : parsed
                              ? 'border-[#176B45]/60'
                              : 'border-[#E2DED6]'
                        }`}
                      />
                      {value && (
                        <button
                          type="button"
                          onClick={() =>
                            setInputs((prev) => {
                              const next = { ...prev };
                              delete next[stop.id];
                              return next;
                            })
                          }
                          title="Volver a posición referencial"
                          className="p-2 rounded-lg text-[#55635E] hover:bg-[#F4ECE0] cursor-pointer shrink-0"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ))}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] cursor-pointer disabled:opacity-60"
        >
          {saving ? 'Guardando...' : 'Guardar paradas GPS'}
        </button>
      </div>
    </form>
  );
}
