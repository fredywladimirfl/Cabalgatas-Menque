import {
  Check,
  Copy,
  Download,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { buildWhatsAppHref } from '../lib/firestoreService';
import {
  downloadVoucherPng,
  generateVoucherCode,
  getVoucherQuantitySummary,
  getVoucherTotalLabel,
  VOUCHER_EXPERIENCES,
  VOUCHER_OCCASIONS,
  VOUCHER_THEMES,
  VoucherData,
  VoucherOccasion,
  VoucherThemeId,
} from '../lib/voucherRenderer';
import { BRAND_LOGO_PATH, SiteSettingsRecord } from '../types/menque';

interface GiftVouchersSectionProps {
  settings: SiteSettingsRecord;
  onNotify?: (message: string) => void;
}

const DEFAULT_EXPERIENCE =
  VOUCHER_EXPERIENCES.find((item) => item.id === 'ruta_cascada') ??
  VOUCHER_EXPERIENCES[0];

const THEME_LIST: VoucherThemeId[] = ['bosque', 'tierra', 'atardecer'];

export function GiftVouchersSection({
  settings,
  onNotify,
}: GiftVouchersSectionProps) {
  const [code, setCode] = useState<string>(() => generateVoucherCode());
  const [experienceId, setExperienceId] = useState<string>(DEFAULT_EXPERIENCE.id);
  const [quantity, setQuantity] = useState<number>(2);
  const [customAmount, setCustomAmount] = useState<number>(40000);
  const [recipientName, setRecipientName] = useState<string>('');
  const [senderName, setSenderName] = useState<string>('');
  const [occasion, setOccasion] = useState<VoucherOccasion>('Cumpleaños');
  const [message, setMessage] = useState<string>('');
  const [theme, setTheme] = useState<VoucherThemeId>('bosque');

  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const selectedExperience = useMemo(
    () =>
      VOUCHER_EXPERIENCES.find((item) => item.id === experienceId) ??
      DEFAULT_EXPERIENCE,
    [experienceId]
  );

  const voucherData: VoucherData = useMemo(
    () => ({
      code,
      experience: selectedExperience,
      quantity,
      customAmount,
      recipientName,
      senderName,
      occasion,
      message,
      theme,
    }),
    [
      code,
      selectedExperience,
      quantity,
      customAmount,
      recipientName,
      senderName,
      occasion,
      message,
      theme,
    ]
  );

  const palette = VOUCHER_THEMES[theme];
  const totalLabel = getVoucherTotalLabel(voucherData);
  const quantitySummary = getVoucherQuantitySummary(voucherData);

  const isFreeAmount = selectedExperience.id === 'monto_libre';
  const isEquino = selectedExperience.id === 'equinoterapia';
  const maxQuantity = isEquino ? 5 : 8;

  const displayRecipient = recipientName.trim() || 'Una persona especial';
  const displayMessage =
    message.trim() ||
    'Disfruta un momento único entre caballos, bosques y aire puro en Menque, Tomé.';

  const summaryText = useMemo(() => {
    const lines = [
      `🎁 Vale de Regalo — Cabalgatas Menque`,
      `Código: ${code}`,
      `Ocasión: ${occasion}`,
      `Para: ${displayRecipient}`,
      senderName.trim() ? `De: ${senderName.trim()}` : null,
      `Experiencia: ${selectedExperience.label}`,
      `Detalle: ${quantitySummary}`,
      `Valor referencial: ${totalLabel}`,
      message.trim() ? `Dedicatoria: "${message.trim()}"` : null,
    ].filter(Boolean);
    return lines.join('\n');
  }, [
    code,
    occasion,
    displayRecipient,
    senderName,
    selectedExperience.label,
    quantitySummary,
    totalLabel,
    message,
  ]);

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    `Hola, quiero solicitar y activar este Vale de Regalo de Cabalgatas Menque:\n\n${summaryText}`
  );

  const handleSelectExperience = (nextId: string) => {
    setExperienceId(nextId);
    if (nextId === 'equinoterapia' && quantity > 5) {
      setQuantity(1);
    }
  };

  const handleDownload = async () => {
    setDownloadError(null);
    setDownloading(true);
    try {
      await downloadVoucherPng(voucherData, settings);
      onNotify?.('Tarjeta de regalo descargada en PNG.');
    } catch {
      setDownloadError('No pudimos generar la imagen. Intenta nuevamente.');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      onNotify?.('Resumen del voucher copiado.');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      onNotify?.('No fue posible copiar el texto automáticamente.');
    }
  };

  const previewBgStyle = {
    background: `linear-gradient(135deg, ${palette.bgStart} 0%, ${palette.bgMid} 52%, ${palette.bgEnd} 100%)`,
  };

  return (
    <section
      id="regala"
      className="py-16 lg:py-24 bg-[#EFE6D8] border-b border-[#DED3C0] scroll-mt-20"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#C56F34] mb-2">
            Tarjetas de regalo digitales
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
            style={{ textWrap: 'balance' }}
          >
            Regala una cabalgata o sesión de equinoterapia
          </h2>
          <p className="text-sm sm:text-base text-[#55635E] mt-3 leading-relaxed">
            Personaliza tu voucher digital con nombre, dedicatoria y diseño favorito. Descárgalo gratis en alta calidad y coordina su activación por WhatsApp para que quien lo reciba reserve su fecha.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left: Live Editorial Voucher Preview + Actions */}
          <div className="lg:col-span-7 flex flex-col gap-5 lg:sticky lg:top-24">
            <div
              className="relative rounded-2xl p-5 sm:p-7 shadow-xl overflow-hidden transition-all duration-300"
              style={previewBgStyle}
            >
              {/* Decorative double-hairline frame */}
              <div
                className="relative rounded-xl border p-5 sm:p-7"
                style={{ borderColor: palette.borderOuter }}
              >
                <div
                  className="pointer-events-none absolute inset-1.5 rounded-lg border"
                  style={{ borderColor: palette.borderInner }}
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col gap-6">
                  {/* Top row: Title & New Official Circular Logo */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p
                        className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em]"
                        style={{ color: palette.eyebrow }}
                      >
                        Vale de regalo · {occasion}
                      </p>
                      <h3
                        className="font-display text-2xl sm:text-4xl font-semibold tracking-tight mt-1.5 leading-tight"
                        style={{ color: palette.title }}
                      >
                        Cabalgatas Menque
                      </h3>
                      <div
                        className="w-14 h-1 rounded-full mt-3"
                        style={{ backgroundColor: palette.accent }}
                        aria-hidden="true"
                      />
                    </div>

                    <div
                      className="w-16 h-16 sm:w-24 sm:h-24 rounded-full p-1 shrink-0 ring-1"
                      style={{
                        backgroundColor: palette.ringBg,
                        borderColor: palette.borderOuter,
                      }}
                    >
                      <div className="w-full h-full rounded-full overflow-hidden bg-[#060E18]">
                        <img
                          src={BRAND_LOGO_PATH}
                          alt="Logo oficial de Cabalgatas Menque"
                          className="w-full h-full object-cover -translate-x-[0.9%] translate-y-[3%] scale-[1.09]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Middle row: Recipient, experience & right value card */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-end">
                    <div className="sm:col-span-7 min-w-0 space-y-3">
                      <div>
                        <p
                          className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: palette.muted }}
                        >
                          Para
                        </p>
                        <p
                          className="font-display text-xl sm:text-2xl font-semibold truncate mt-0.5"
                          style={{ color: palette.title }}
                        >
                          {displayRecipient}
                        </p>
                      </div>

                      <div>
                        <p
                          className="text-[10px] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: palette.muted }}
                        >
                          Experiencia incluida
                        </p>
                        <p
                          className="text-base sm:text-lg font-bold mt-0.5 leading-snug"
                          style={{ color: palette.text }}
                        >
                          {selectedExperience.shortLabel}
                        </p>
                        <p
                          className="text-xs sm:text-sm font-medium mt-0.5"
                          style={{ color: palette.eyebrow }}
                        >
                          {selectedExperience.duration} · {quantitySummary}
                        </p>
                      </div>

                      <p
                        className="font-display italic text-sm sm:text-[15px] leading-relaxed pt-1"
                        style={{ color: palette.text }}
                      >
                        “{displayMessage}”
                      </p>

                      {senderName.trim() && (
                        <p
                          className="text-xs font-medium"
                          style={{ color: palette.muted }}
                        >
                          Con cariño, {senderName.trim()}
                        </p>
                      )}
                    </div>

                    <div
                      className="sm:col-span-5 rounded-xl border p-4 text-center"
                      style={{
                        backgroundColor: palette.pillBg,
                        borderColor: palette.borderOuter,
                      }}
                    >
                      <p
                        className="text-[10px] font-semibold uppercase tracking-[0.12em]"
                        style={{ color: palette.muted }}
                      >
                        Valor referencial
                      </p>
                      <p
                        className="font-display text-xl font-semibold mt-1 tabular-nums leading-tight"
                        style={{ color: palette.title }}
                      >
                        {totalLabel}
                      </p>
                      <div
                        className="my-3 h-px"
                        style={{ backgroundColor: palette.divider }}
                        aria-hidden="true"
                      />
                      <p
                        className="text-[10px] font-semibold uppercase tracking-[0.12em]"
                        style={{ color: palette.muted }}
                      >
                        Código de referencia
                      </p>
                      <p
                        className="text-base sm:text-lg font-bold tracking-[0.06em] mt-0.5 tabular-nums"
                        style={{ color: palette.eyebrow }}
                      >
                        {code}
                      </p>
                    </div>
                  </div>

                  {/* Footer line */}
                  <div
                    className="pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    style={{
                      borderColor: palette.divider,
                      color: palette.muted,
                    }}
                  >
                    <span>
                      Menque, Tomé · {settings.whatsappNumber} · {settings.instagramHandle}
                    </span>
                    <span>Válido 6 meses · Sujeto a reserva</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#0E3D3A] hover:bg-[#092B29] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-65"
              >
                <Download className="w-4 h-4" />
                <span>{downloading ? 'Generando imagen…' : 'Descargar tarjeta (PNG)'}</span>
              </button>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-[#176B45] hover:bg-[#115235] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Solicitar y activar por WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold text-[#0E3D3A] bg-[#FAF9F6] border border-[#C9C2B6] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-4 h-4 text-[#176B45]" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copiado' : 'Copiar resumen'}</span>
              </button>
            </div>

            {downloadError && (
              <p className="text-xs font-medium text-[#9A4E1A]">{downloadError}</p>
            )}

            <p className="text-xs text-[#55635E] leading-relaxed">
              El pago y la activación del código se coordinan directamente por WhatsApp con el equipo de Cabalgatas Menque. La descarga de la tarjeta digital es gratuita.
            </p>
          </div>

          {/* Right: Customization Form */}
          <div className="lg:col-span-5 bg-[#FAF9F6] border border-[#DED3C0] rounded-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E2DED6]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#EFE6D8] flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4 text-[#C56F34]" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#0E3D3A] leading-tight">
                    Personaliza tu voucher
                  </h3>
                  <p className="text-xs text-[#55635E]">Vista previa instantánea</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCode(generateVoucherCode())}
                title="Generar nuevo código"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0E3D3A] bg-white border border-[#E2DED6] hover:bg-[#EFE6D8] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Nuevo código</span>
              </button>
            </div>

            {/* Experience select */}
            <div>
              <label
                htmlFor="voucher-experience"
                className="block text-xs font-semibold text-[#1A2220] mb-1.5"
              >
                Experiencia a regalar
              </label>
              <select
                id="voucher-experience"
                value={experienceId}
                onChange={(e) => handleSelectExperience(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-xl text-[#1A2220] focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
              >
                <optgroup label="Paseos al aire libre">
                  {VOUCHER_EXPERIENCES.filter((e) => e.category === 'paseo_aire_libre').map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label} — {item.unitPrice ? `$${item.unitPrice.toLocaleString('es-CL')} p/p` : 'A coordinar'}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Cabalgatas y trekking">
                  {VOUCHER_EXPERIENCES.filter((e) => e.category === 'cabalgata_trekking').map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label} — {item.unitPrice ? `$${item.unitPrice.toLocaleString('es-CL')} p/p` : 'A coordinar'}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Bienestar y regalo flexible">
                  {VOUCHER_EXPERIENCES.filter(
                    (e) => e.category === 'equinoterapia' || e.category === 'otras_actividades'
                  ).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Quantity stepper OR Custom amount */}
            {isFreeAmount ? (
              <div>
                <label
                  htmlFor="voucher-amount"
                  className="block text-xs font-semibold text-[#1A2220] mb-1.5"
                >
                  Monto de la tarjeta (CLP)
                </label>
                <input
                  id="voucher-amount"
                  type="number"
                  min={5000}
                  max={500000}
                  step={5000}
                  value={customAmount || ''}
                  onChange={(e) => setCustomAmount(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="40000"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D1C5] rounded-xl text-[#1A2220] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[25000, 40000, 50000, 80000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomAmount(preset)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                        customAmount === preset
                          ? 'bg-[#0E3D3A] text-white'
                          : 'bg-white text-[#0E3D3A] border border-[#E2DED6] hover:bg-[#EFE6D8]'
                      }`}
                    >
                      ${preset.toLocaleString('es-CL')}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4 bg-white border border-[#D8D1C5] rounded-xl px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-[#1A2220]">
                    {isEquino ? 'Cantidad de sesiones' : 'Cantidad de personas'}
                  </p>
                  <p className="text-[11px] text-[#55635E] tabular-nums">
                    {selectedExperience.unitPrice
                      ? `$${selectedExperience.unitPrice.toLocaleString('es-CL')} c/u`
                      : 'Valor se confirma según evaluación'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Disminuir cantidad"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-8 h-8 rounded-lg border border-[#D8D1C5] flex items-center justify-center text-[#0E3D3A] hover:bg-[#EFE6D8] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-[#0E3D3A] tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Aumentar cantidad"
                    onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                    disabled={quantity >= maxQuantity}
                    className="w-8 h-8 rounded-lg border border-[#D8D1C5] flex items-center justify-center text-[#0E3D3A] hover:bg-[#EFE6D8] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Occasion selector */}
            <div>
              <p className="text-xs font-semibold text-[#1A2220] mb-1.5">Ocasión</p>
              <div className="flex flex-wrap gap-1.5">
                {VOUCHER_OCCASIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setOccasion(item)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      occasion === item
                        ? 'bg-[#C56F34] text-white'
                        : 'bg-white text-[#1A2220] border border-[#E2DED6] hover:bg-[#EFE6D8]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Design Theme swatches */}
            <div>
              <p className="text-xs font-semibold text-[#1A2220] mb-1.5">Diseño de la tarjeta</p>
              <div className="grid grid-cols-3 gap-2">
                {THEME_LIST.map((themeId) => {
                  const t = VOUCHER_THEMES[themeId];
                  const active = theme === themeId;
                  return (
                    <button
                      key={themeId}
                      type="button"
                      onClick={() => setTheme(themeId)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-white border-[#0E3D3A] ring-1 ring-[#0E3D3A]/20'
                          : 'bg-white/70 border-[#E2DED6] hover:bg-white'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: t.swatch }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-semibold text-[#0E3D3A] truncate">
                        {t.name.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Recipient & Sender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="voucher-recipient"
                  className="block text-xs font-semibold text-[#1A2220] mb-1"
                >
                  Para (nombre)
                </label>
                <input
                  id="voucher-recipient"
                  type="text"
                  maxLength={34}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Ej: Sofía Muñoz"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8D1C5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
              </div>
              <div>
                <label
                  htmlFor="voucher-sender"
                  className="block text-xs font-semibold text-[#1A2220] mb-1"
                >
                  De (tu nombre)
                </label>
                <input
                  id="voucher-sender"
                  type="text"
                  maxLength={34}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Ej: Tu familia"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8D1C5] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
                />
              </div>
            </div>

            {/* Dedication message */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label
                  htmlFor="voucher-message"
                  className="text-xs font-semibold text-[#1A2220]"
                >
                  Dedicatoria personal (opcional)
                </label>
                <span className="text-[11px] text-[#55635E] tabular-nums">
                  {message.length}/110
                </span>
              </div>
              <textarea
                id="voucher-message"
                rows={2}
                maxLength={110}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ej: Para que vivas una tarde inolvidable entre caballos y naturaleza."
                className="w-full px-3 py-2 text-sm bg-white border border-[#D8D1C5] rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#0E3D3A]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
