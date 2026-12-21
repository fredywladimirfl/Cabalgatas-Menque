const ITEMS = [
  'Ex Línea Férrea desde $5.000',
  'La Cascada de Menque · 3,5 hrs',
  'La Montaña Chilena de Menque · 4,5 hrs',
  'Rutas de 2 hrs en @cabalgatasmenque',
  'Equinoterapia personalizada',
  '¡Una experiencia inolvidable!',
];

export function ExperienceRibbon() {
  const repeated = [...ITEMS, ...ITEMS];

  return (
    <div
      className="bg-[#C56F34] text-[#FFF9F2] overflow-hidden border-b border-[#A65724]/40 select-none"
      aria-hidden="true"
    >
      <div className="animate-ribbon py-3 text-xs sm:text-sm font-medium tracking-wide">
        {repeated.map((item, idx) => (
          <span key={`${item}-${idx}`} className="inline-flex items-center whitespace-nowrap">
            <span className="px-5 sm:px-7">{item}</span>
            <span className="w-1 h-1 rounded-full bg-[#FFF9F2]/60" />
          </span>
        ))}
      </div>
    </div>
  );
}
