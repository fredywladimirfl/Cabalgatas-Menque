import {
  AlertTriangle,
  Calculator,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Facebook,
  Instagram,
  Mail,
  MessageCircle,
  Share2,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { DEFAULT_ROUTES } from '../data/defaultCatalog';
import {
  buildInstagramHref,
  buildWhatsAppHref,
  checkCouponEligibility,
  createInquiry,
  fetchMyInquiries,
  fetchSlotAvailability,
  validateCouponForBooking,
} from '../lib/firestoreService';
import {
  calculateDiscountAmount,
  formatClp,
  formatDateEs,
  formatDiscountLabel,
  getTodayDateStr,
  LIMITS,
  normalizeCouponCode,
  TIME_SLOTS,
} from '../lib/validation';
import {
  ActivityCategory,
  CATEGORY_LABELS,
  CouponRecord,
  INQUIRY_STATUS_LABELS,
  InquiryRecord,
  PUBLIC_CONTACT_EMAIL,
  RoutePricingItem,
  SiteSettingsRecord,
  SOCIAL_FACEBOOK_URL,
} from '../types/menque';

interface ContactSectionProps {
  selectedCategory: ActivityCategory;
  onCategoryChange: (cat: ActivityCategory) => void;
  selectedRouteId: string;
  onRouteChange: (routeId: string) => void;
  routes: RoutePricingItem[];
  settings: SiteSettingsRecord;
}

export function ContactSection({
  selectedCategory,
  onCategoryChange,
  selectedRouteId,
  onRouteChange,
  routes,
  settings,
}: ContactSectionProps) {
  const { user, authReady, signInWithGoogle, signingIn, authError } = useAuth();
  const [fullName, setFullName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState(getTodayDateStr());
  const [preferredTimeSlot, setPreferredTimeSlot] = useState<string>(TIME_SLOTS[1]);
  const [groupSize, setGroupSize] = useState(2);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedOk, setSubmittedOk] = useState(false);
  const [myInquiries, setMyInquiries] = useState<InquiryRecord[]>([]);
  const [copiedLink, setCopiedLink] = useState(false);

  const availableRoutes = useMemo(
    () => (routes.length > 0 ? routes : DEFAULT_ROUTES),
    [routes]
  );

  const selectedRoute = useMemo(
    () => availableRoutes.find((r) => r.id === selectedRouteId) ?? null,
    [availableRoutes, selectedRouteId]
  );

  const blockedDatesSet = useMemo(
    () => new Set(settings.blockedDates ?? []),
    [settings.blockedDates]
  );
  const isDateBlocked = blockedDatesSet.has(preferredDate);

  // Per-date aggregated slot availability (non-PII, cached per session)
  const slotCacheRef = useRef<Record<string, Record<string, number>>>({});
  const [slotUsage, setSlotUsage] = useState<Record<string, number>>({});
  const maxGuestsPerSlot = settings.maxGuestsPerSlot ?? 10;

  useEffect(() => {
    if (!preferredDate || isDateBlocked) {
      setSlotUsage({});
      return;
    }
    const cached = slotCacheRef.current[preferredDate];
    if (cached) {
      setSlotUsage(cached);
      return;
    }
    let active = true;
    fetchSlotAvailability(preferredDate)
      .then((data) => {
        slotCacheRef.current[preferredDate] = data;
        if (active) setSlotUsage(data);
      })
      .catch(() => {
        if (active) setSlotUsage({});
      });
    return () => {
      active = false;
    };
  }, [preferredDate, isDateBlocked]);

  const selectedSlotUsed =
    preferredTimeSlot !== 'A convenir' ? slotUsage[preferredTimeSlot] ?? 0 : 0;
  const selectedSlotRemaining =
    preferredTimeSlot !== 'A convenir'
      ? Math.max(0, maxGuestsPerSlot - selectedSlotUsed)
      : null;
  const isSlotInsufficient =
    selectedSlotRemaining !== null && selectedSlotRemaining < groupSize;

  // Promo code / discount coupon state
  const [couponInput, setCouponInput] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponRecord | null>(null);

  useEffect(() => {
    if (user?.displayName && !fullName) {
      setFullName(user.displayName.slice(0, LIMITS.titleMax));
    }
    if (user?.email && !contactEmail) {
      setContactEmail(user.email.slice(0, LIMITS.emailMax));
    }
  }, [user, fullName, contactEmail]);

  useEffect(() => {
    if (!authReady || !user) {
      setMyInquiries([]);
      return;
    }
    let active = true;
    fetchMyInquiries(user.uid)
      .then((list) => {
        if (active) setMyInquiries(list);
      })
      .catch(() => {
        if (active) setMyInquiries([]);
      });
    return () => {
      active = false;
    };
  }, [authReady, user]);

  const appliedCouponIssue = appliedCoupon
    ? checkCouponEligibility(appliedCoupon, selectedCategory, groupSize)
    : null;
  const activeCoupon = appliedCoupon && !appliedCouponIssue ? appliedCoupon : null;
  const activeDiscountLabel = activeCoupon
    ? formatDiscountLabel(activeCoupon.discountType, activeCoupon.discountValue)
    : null;

  const subtotalClp =
    selectedRoute && selectedRoute.priceValue > 0
      ? selectedRoute.priceValue * groupSize
      : null;
  const discountAmountClp =
    subtotalClp !== null && activeCoupon
      ? calculateDiscountAmount(subtotalClp, activeCoupon.discountType, activeCoupon.discountValue)
      : 0;
  const estimatedTotalClp =
    subtotalClp !== null ? Math.max(0, subtotalClp - discountAmountClp) : null;

  const handleRouteSelect = (nextRouteId: string) => {
    onRouteChange(nextRouteId);
    const matched = availableRoutes.find((r) => r.id === nextRouteId);
    if (matched) {
      onCategoryChange(matched.category);
    } else if (nextRouteId === 'equinoterapia_sesion') {
      onCategoryChange('equinoterapia');
    } else if (nextRouteId === 'otra_experiencia') {
      onCategoryChange('otras_actividades');
    }
  };

  const resolvedRouteName = selectedRoute
    ? `${selectedRoute.routeName} (${selectedRoute.duration})`
    : selectedRouteId === 'equinoterapia_sesion'
      ? 'Sesión de Equinoterapia'
      : selectedRouteId === 'otra_experiencia'
        ? 'Actividad a medida'
        : undefined;

  const handleApplyCoupon = async () => {
    setCouponError(null);
    const normalized = normalizeCouponCode(couponInput);
    if (!normalized) {
      setCouponError('Ingresa un código promocional.');
      return;
    }
    setCouponInput(normalized);
    setCheckingCoupon(true);
    try {
      const result = await validateCouponForBooking(normalized, selectedCategory, groupSize);
      if (result.valid) {
        setAppliedCoupon(result.coupon);
        setCouponError(null);
      } else {
        setAppliedCoupon(null);
        setCouponError(result.reason);
      }
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError(null);
  };

  const handleCouponKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      void handleApplyCoupon();
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedOk(false);

    if (!user) {
      setError('Inicia sesión con Google para enviar tu solicitud con seguimiento privado.');
      return;
    }

    if (isDateBlocked) {
      setError('La fecha seleccionada no tiene cupos disponibles. Elige otro día o escríbenos por WhatsApp.');
      return;
    }

    if (isSlotInsufficient) {
      setError(
        selectedSlotRemaining === 0
          ? `La franja ${preferredTimeSlot} ya está completa para el ${formatDateEs(preferredDate)}. Elige otro horario.`
          : `Solo quedan ${selectedSlotRemaining} cupos disponibles en ${preferredTimeSlot}. Reduce el grupo o elige otro horario.`
      );
      return;
    }

    if (appliedCoupon && appliedCouponIssue) {
      setError(`Revisa el cupón ${appliedCoupon.code}: ${appliedCouponIssue}`);
      return;
    }

    setSubmitting(true);
    try {
      await createInquiry(user, {
        fullName,
        contactEmail,
        phone,
        activityCategory: selectedCategory,
        routeId: selectedRouteId || undefined,
        routeName: resolvedRouteName,
        preferredDate,
        preferredTimeSlot,
        groupSize,
        estimatedTotalClp: estimatedTotalClp ?? undefined,
        message,
        couponCode: activeCoupon?.code,
      });
      setSubmittedOk(true);
      setMessage('');
      setAppliedCoupon(null);
      setCouponInput('');
      setCouponError(null);
      const refreshed = await fetchMyInquiries(user.uid);
      setMyInquiries(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar tu solicitud. Revisa los datos e intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const activeContactEmail = settings.contactEmail.trim() || PUBLIC_CONTACT_EMAIL;
  const activeContactName = settings.contactName.trim();
  const instagramLink = buildInstagramHref(settings.instagramHandle);

  const couponMessageLine = activeCoupon && activeDiscountLabel
    ? `\nCódigo promocional: ${activeCoupon.code} (${activeDiscountLabel})`
    : '';
  const routeLine = resolvedRouteName ? `\nRuta / experiencia: ${resolvedRouteName}` : '';
  const totalLine =
    estimatedTotalClp !== null ? `\nTotal estimado: ${formatClp(estimatedTotalClp)} CLP` : '';

  const mailtoHref = `mailto:${activeContactEmail}?subject=${encodeURIComponent(
    `Consulta ${resolvedRouteName || CATEGORY_LABELS[selectedCategory]} — Cabalgatas Menque`
  )}&body=${encodeURIComponent(
    `Hola, me gustaría consultar por ${CATEGORY_LABELS[selectedCategory]}${routeLine} para ${groupSize} personas.\nFecha tentativa: ${formatDateEs(preferredDate)} · Horario: ${preferredTimeSlot}${totalLine}${couponMessageLine}\nNombre: ${fullName}\nTeléfono: ${phone}\n\n${message}`
  )}`;

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    `Hola, me interesa consultar por ${resolvedRouteName || CATEGORY_LABELS[selectedCategory]} en Cabalgatas Menque (${groupSize} personas, fecha tentativa: ${formatDateEs(preferredDate)}, horario: ${preferredTimeSlot}${
      estimatedTotalClp !== null ? `, total estimado: ${formatClp(estimatedTotalClp)} CLP` : ''
    }${
      activeCoupon && activeDiscountLabel
        ? `, cupón: ${activeCoupon.code} - ${activeDiscountLabel}`
        : ''
    }).`
  );

  return (
    <section id="contacto" className="py-16 lg:py-24 bg-[#F4ECE0]/45">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left column: context + share + user's own inquiries */}
          <div className="lg:col-span-5">
            <p className="text-sm font-medium text-[#C56F34] mb-2">
              Reservas y consultas
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A] mb-4"
              style={{ textWrap: 'balance' }}
            >
              Planifica tu próxima salida a Menque
            </h2>
            <p className="text-sm sm:text-base text-[#55635E] leading-relaxed mb-8 max-w-[46ch]">
              Cuéntanos qué actividad te interesa, la fecha estimada y cuántas personas vienen. Tus datos de contacto se guardan de forma privada y solo los ve el equipo de Cabalgatas Menque.
            </p>

            <div className="space-y-4 border-t border-[#E2DED6] pt-6 mb-8">
              {whatsappHref && (
                <div>
                  <p className="text-xs font-semibold text-[#1A2220] mb-1.5">
                    Atención rápida por WhatsApp
                  </p>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#176B45] rounded-lg hover:bg-[#115235] transition-colors whitespace-nowrap tabular-nums"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{settings.whatsappNumber}</span>
                  </a>
                </div>
              )}

              {activeContactName && (
                <div>
                  <p className="text-xs font-semibold text-[#1A2220] mb-1">
                    Responsable / contacto
                  </p>
                  <p className="inline-flex items-center gap-2 text-sm text-[#0E3D3A] font-medium">
                    <UserCheck className="w-4 h-4 shrink-0 text-[#C56F34]" />
                    <span>{activeContactName}</span>
                  </p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-[#1A2220] mb-1">Correo directo</p>
                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-2 text-sm text-[#0E3D3A] hover:text-[#C56F34] transition-colors"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{activeContactEmail}</span>
                </a>
              </div>

              {instagramLink && (
                <div>
                  <p className="text-xs font-semibold text-[#1A2220] mb-1">Redes sociales</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <a
                      href={instagramLink.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-[#0E3D3A] hover:text-[#C56F34] transition-colors"
                    >
                      <Instagram className="w-4 h-4 shrink-0" />
                      <span>{instagramLink.label}</span>
                    </a>
                    <a
                      href={SOCIAL_FACEBOOK_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm text-[#0E3D3A] hover:text-[#C56F34] transition-colors"
                    >
                      <Facebook className="w-4 h-4 shrink-0" />
                      <span>@cabalgatasmenque</span>
                    </a>
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-[#1A2220] mb-1.5">
                  Ayúdanos a llegar a más personas
                </p>
                <button
                  type="button"
                  onClick={handleShareLink}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0E3D3A] bg-white border border-[#C9C2B6] rounded-lg hover:bg-[#FAF9F6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  <span>{copiedLink ? 'Enlace copiado al portapapeles' : 'Copiar enlace para compartir'}</span>
                </button>
              </div>
            </div>

            {user && myInquiries.length > 0 && (
              <div className="border-t border-[#E2DED6] pt-6">
                <h3 className="font-display text-lg font-semibold text-[#0E3D3A] mb-3">
                  Tus solicitudes enviadas
                </h3>
                <ul className="space-y-3">
                  {myInquiries.slice(0, 4).map((inq) => (
                    <li
                      key={inq.id}
                      className="bg-white border border-[#E2DED6] rounded-xl p-4 text-sm"
                    >
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span className="font-semibold text-[#1A2220] truncate">
                          {inq.routeName || CATEGORY_LABELS[inq.activityCategory]}
                        </span>
                        <span className="text-xs font-medium text-[#0E3D3A] shrink-0">
                          {INQUIRY_STATUS_LABELS[inq.status]}
                        </span>
                      </div>
                      <p className="text-xs text-[#55635E] tabular-nums">
                        {formatDateEs(inq.preferredDate)}
                        {inq.preferredTimeSlot ? ` · ${inq.preferredTimeSlot}` : ''}
                        {' · '}
                        {inq.groupSize} {inq.groupSize === 1 ? 'persona' : 'personas'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        {typeof inq.estimatedTotalClp === 'number' && inq.estimatedTotalClp > 0 && (
                          <span className="text-xs font-semibold text-[#0E3D3A] tabular-nums">
                            Total est.: {formatClp(inq.estimatedTotalClp)}
                          </span>
                        )}
                        {inq.couponCode && inq.discountLabel && (
                          <p className="inline-flex items-center gap-1 text-xs font-medium text-[#176B45]">
                            <Tag className="w-3 h-3 shrink-0" />
                            <span className="tabular-nums">
                              {inq.couponCode} · {inq.discountLabel}
                            </span>
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right column: Inquiry form */}
          <div className="lg:col-span-7 bg-white border border-[#E2DED6] rounded-2xl p-6 sm:p-8">
            <h3 className="font-display text-2xl font-semibold text-[#0E3D3A] mb-2">
              Enviar solicitud de consulta
            </h3>
            <p className="text-sm text-[#55635E] mb-6">
              Respondemos según disponibilidad de horarios, clima y caballos.
            </p>

            {submittedOk && (
              <div className="mb-6 rounded-xl bg-[#0E3D3A]/8 border border-[#0E3D3A]/20 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#0E3D3A] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#0E3D3A]">
                      Solicitud recibida correctamente
                    </p>
                    <p className="text-xs text-[#55635E] mt-1">
                      Puedes ver el estado de tu solicitud en el panel izquierdo de esta sección.
                    </p>
                  </div>
                </div>
                {(settings.paymentUrl || settings.paymentInstructions) && (
                  <div className="rounded-lg bg-white border border-[#E2DED6] p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-[#0E3D3A] inline-flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#C56F34]" />
                      <span>Abono o pago en línea</span>
                    </p>
                    {settings.paymentInstructions && (
                      <p className="text-xs text-[#55635E] whitespace-pre-line leading-relaxed">
                        {settings.paymentInstructions}
                      </p>
                    )}
                    {settings.paymentUrl && (
                      <a
                        href={settings.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-[#C56F34] hover:bg-[#AD5E28] transition-colors whitespace-nowrap"
                      >
                        <span>Ir al enlace de pago</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inq-name" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Nombre completo
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    minLength={LIMITS.titleMin}
                    maxLength={LIMITS.titleMax}
                    required
                    placeholder="Ej: Valentina Muñoz"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                  />
                </div>

                <div>
                  <label htmlFor="inq-phone" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    minLength={LIMITS.phoneMin}
                    maxLength={LIMITS.phoneMax}
                    required
                    placeholder="+56 9 1234 5678"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="inq-email" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    maxLength={LIMITS.emailMax}
                    required
                    placeholder="tu@correo.cl"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                  />
                </div>

                <div>
                  <label htmlFor="inq-activity" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Actividad de interés
                  </label>
                  <select
                    id="inq-activity"
                    value={selectedCategory}
                    onChange={(e) => onCategoryChange(e.target.value as ActivityCategory)}
                    className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                  >
                    {(Object.keys(CATEGORY_LABELS) as ActivityCategory[]).map((key) => (
                      <option key={key} value={key}>
                        {CATEGORY_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="inq-route" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                  Ruta o experiencia específica
                </label>
                <select
                  id="inq-route"
                  value={selectedRouteId}
                  onChange={(e) => handleRouteSelect(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                >
                  <option value="">Por definir / consulta general</option>
                  <optgroup label="Rutas con tarifa definida">
                    {availableRoutes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.routeName} · {r.duration} ({r.priceLabel} p/p)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Otras experiencias">
                    <option value="equinoterapia_sesion">
                      Sesión de Equinoterapia (evaluación a coordinar)
                    </option>
                    <option value="otra_experiencia">
                      Otra actividad o evento grupal (cotización a medida)
                    </option>
                  </optgroup>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="inq-date" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Fecha tentativa
                  </label>
                  <input
                    id="inq-date"
                    type="date"
                    min={getTodayDateStr()}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                    className={`w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border rounded-lg focus:outline-none focus:ring-2 ${
                      isDateBlocked
                        ? 'border-[#C56F34] focus:ring-[#C56F34]'
                        : 'border-[#E2DED6] focus:ring-[#0E3D3A]'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor="inq-slot" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Franja horaria
                  </label>
                  <select
                    id="inq-slot"
                    value={preferredTimeSlot}
                    onChange={(e) => setPreferredTimeSlot(e.target.value)}
                    className={`w-full px-3 py-2.5 text-sm bg-[#FAF9F6] border rounded-lg focus:outline-none focus:ring-2 ${
                      isSlotInsufficient
                        ? 'border-[#C56F34] focus:ring-[#C56F34]'
                        : 'border-[#E2DED6] focus:ring-[#0E3D3A]'
                    }`}
                  >
                    {TIME_SLOTS.map((slot) => {
                      const used = slot !== 'A convenir' ? slotUsage[slot] ?? 0 : 0;
                      const rem = slot !== 'A convenir' ? Math.max(0, maxGuestsPerSlot - used) : null;
                      const suffix =
                        rem === null
                          ? ''
                          : rem === 0
                            ? ' (Completo)'
                            : used > 0
                              ? ` (${rem} cupos)`
                              : '';
                      return (
                        <option key={slot} value={slot}>
                          {slot}
                          {suffix}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label htmlFor="inq-group" className="block text-xs font-semibold text-[#1A2220] mb-1.5">
                    Personas
                  </label>
                  <input
                    id="inq-group"
                    type="number"
                    min={LIMITS.groupSizeMin}
                    max={LIMITS.groupSizeMax}
                    value={groupSize}
                    onChange={(e) => setGroupSize(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                    required
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A] tabular-nums"
                  />
                </div>
              </div>

              {isDateBlocked && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FDF4EC] border border-[#E8C5A5] px-4 py-3 flex items-start gap-2.5 text-xs text-[#9A4E1A]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    El <strong>{formatDateEs(preferredDate)}</strong> está marcado como sin disponibilidad. Elige otra fecha para enviar tu solicitud.
                  </p>
                </div>
              )}

              {!isDateBlocked && isSlotInsufficient && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FDF4EC] border border-[#E8C5A5] px-4 py-3 flex items-start gap-2.5 text-xs text-[#9A4E1A]"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p>
                    {selectedSlotRemaining === 0 ? (
                      <>
                        La franja <strong>{preferredTimeSlot}</strong> del {formatDateEs(preferredDate)} ya no tiene cupos disponibles. Selecciona otro horario.
                      </>
                    ) : (
                      <>
                        En la franja <strong>{preferredTimeSlot}</strong> quedan <strong>{selectedSlotRemaining} cupos</strong> de {maxGuestsPerSlot}. Ajusta el grupo o escoge otro horario.
                      </>
                    )}
                  </p>
                </div>
              )}

              {/* Live automatic CLP total estimate */}
              <div className="rounded-xl bg-[#0E3D3A]/6 border border-[#0E3D3A]/15 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Calculator className="w-4 h-4 text-[#0E3D3A] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0E3D3A]">
                      {estimatedTotalClp !== null
                        ? 'Valor estimado de la salida'
                        : 'Cotización según experiencia'}
                    </p>
                    <p className="text-[11px] text-[#55635E] truncate tabular-nums">
                      {selectedRoute && selectedRoute.priceValue > 0
                        ? `${selectedRoute.priceLabel} × ${groupSize} ${groupSize === 1 ? 'persona' : 'personas'}${
                            discountAmountClp > 0
                              ? ` − ${formatClp(discountAmountClp)} (${activeCoupon?.code})`
                              : ''
                          }`
                        : 'Selecciona una ruta con tarifa para ver el cálculo automático.'}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-xl font-semibold text-[#0E3D3A] tabular-nums leading-none">
                    {estimatedTotalClp !== null ? formatClp(estimatedTotalClp) : 'A convenir'}
                  </p>
                  {estimatedTotalClp !== null && (
                    <span className="text-[10px] text-[#55635E]">CLP referencial</span>
                  )}
                </div>
              </div>

              {/* Promo code / discount coupon block */}
              <div className="rounded-xl bg-[#FAF9F6] border border-[#E2DED6] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="inq-coupon"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A2220]"
                  >
                    <Tag className="w-3.5 h-3.5 text-[#C56F34]" />
                    <span>¿Tienes un código promocional o cupón?</span>
                  </label>
                  <span className="text-[11px] text-[#55635E]">Opcional</span>
                </div>

                {appliedCoupon ? (
                  <div
                    className={`rounded-lg border p-3 flex items-start justify-between gap-3 ${
                      appliedCouponIssue
                        ? 'bg-[#FDF4EC] border-[#E8C5A5]'
                        : 'bg-[#EEF6F1] border-[#B8D8C6]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-sm text-[#0E3D3A] tracking-wide">
                          {appliedCoupon.code}
                        </span>
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            appliedCouponIssue ? 'text-[#9A4E1A]' : 'text-[#176B45]'
                          }`}
                        >
                          {formatDiscountLabel(
                            appliedCoupon.discountType,
                            appliedCoupon.discountValue
                          )}
                        </span>
                      </div>
                      {appliedCoupon.description && (
                        <p className="text-xs text-[#55635E] mt-0.5">
                          {appliedCoupon.description}
                        </p>
                      )}
                      {appliedCouponIssue ? (
                        <p className="text-xs font-medium text-[#9A4E1A] mt-1">
                          {appliedCouponIssue}
                        </p>
                      ) : (
                        <p className="text-xs text-[#176B45] mt-1">
                          Cupón válido. Se descontará del total al confirmar tu reserva con el equipo.
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      aria-label={`Quitar cupón ${appliedCoupon.code}`}
                      className="p-1.5 rounded-lg text-[#55635E] hover:text-[#1A2220] hover:bg-white/80 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="inq-coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        if (couponError) setCouponError(null);
                      }}
                      onKeyDown={handleCouponKeyDown}
                      maxLength={LIMITS.couponCodeMax}
                      placeholder="Ej: MENQUE10"
                      className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#E2DED6] rounded-lg uppercase tracking-wide focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                    />
                    <button
                      type="button"
                      onClick={() => void handleApplyCoupon()}
                      disabled={checkingCoupon || !couponInput.trim()}
                      className="px-4 py-2 text-sm font-semibold text-[#0E3D3A] bg-white border border-[#C9C2B6] rounded-lg hover:bg-[#F4ECE0] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {checkingCoupon ? 'Validando...' : 'Aplicar'}
                    </button>
                  </div>
                )}

                {couponError && (
                  <p className="text-xs text-[#9A2E26] font-medium" role="alert">
                    {couponError}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="inq-message" className="text-xs font-semibold text-[#1A2220]">
                    Mensaje o consultas
                  </label>
                  <span className="text-[11px] text-[#55635E] tabular-nums">
                    {message.length}/{LIMITS.messageMax}
                  </span>
                </div>
                <textarea
                  id="inq-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  minLength={LIMITS.messageMin}
                  maxLength={LIMITS.messageMax}
                  required
                  placeholder="Indica edades, nivel de experiencia o cualquier necesidad especial (especialmente para equinoterapia)."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#E2DED6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A] resize-none"
                />
              </div>

              {(error || authError) && (
                <p className="text-xs text-[#9A2E26] bg-[#9A2E26]/10 rounded-lg px-3.5 py-2.5">
                  {error || authError}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
                {user ? (
                  <button
                    type="submit"
                    disabled={submitting || isDateBlocked || isSlotInsufficient}
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer disabled:opacity-55 whitespace-nowrap"
                  >
                    {submitting ? 'Enviando...' : 'Enviar solicitud'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    disabled={signingIn}
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#092B29] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {signingIn ? 'Conectando...' : 'Ingresar con Google para enviar'}
                  </button>
                )}

                <a
                  href={mailtoHref}
                  className="text-sm font-medium text-[#55635E] hover:text-[#0E3D3A] transition-colors whitespace-nowrap"
                >
                  O escribir por correo
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
