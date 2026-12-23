import {
  CloudRain,
  Compass,
  Heart,
  Mountain,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface ProfileCard {
  icon: typeof Heart;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
}

const HORSE_PROFILES: ProfileCard[] = [
  {
    icon: Users,
    title: 'Caballos familiares y para principiantes',
    subtitle: 'Ritmo calmo y dócil',
    description:
      'Ejemplares acostumbrados a visitas de primera vez, familias y paseos tranquilos por la Ex Línea Férrea. Responden con suavidad y permiten avanzar con seguridad desde el primer minuto.',
    tags: ['Primera vez', 'Niñas y niños', 'Paseos suaves'],
  },
  {
    icon: Mountain,
    title: 'Caballos de trekking y travesía',
    subtitle: 'Paso firme en pendiente',
    description:
      'Entrenados para recorridos largos como La Cascada de Menque y La Montaña Chilena. Mantienen equilibrio constante en senderos rurales, quebradas y miradores de altura.',
    tags: ['La Cascada', 'La Montaña', 'Grupos pequeños'],
  },
  {
    icon: Heart,
    title: 'Caballos para equinoterapia',
    subtitle: 'Tranquilidad y vínculo',
    description:
      'Seleccionados especialmente por su temperamento paciente y receptivo para sesiones individuales de bienestar emocional, postura y confianza en un entorno natural sereno.',
    tags: ['Sesión individual', 'Acompañamiento', 'Entorno calmo'],
  },
];

const SAFETY_PILLARS = [
  {
    icon: Compass,
    title: 'Guías locales de Menque',
    text: 'Cada salida es guiada por personas del sector que conocen los senderos, el ritmo del terreno y el comportamiento de cada caballo.',
  },
  {
    icon: ShieldCheck,
    title: 'Charla inicial y equipo revisado',
    text: 'Antes de partir realizamos una breve inducción de postura, manejo de riendas y distancia segura, ajustando monturas y estribos a cada visitante.',
  },
  {
    icon: CloudRain,
    title: 'Protocolo por clima y lluvia',
    text: 'Evaluamos lluvia, barro y viento antes de cada jornada. Si las condiciones no son seguras, te avisamos con anticipación para reagendar sin costo.',
  },
];

export function TeamAndHorsesSection() {
  return (
    <section
      id="equipo"
      className="py-16 lg:py-24 bg-[#FAF9F6] border-b border-[#E2DED6]"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-[#C56F34] mb-2">
            Caballos, guías y seguridad
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
            style={{ textWrap: 'balance' }}
          >
            Cuidamos a nuestros caballos y a quienes nos visitan
          </h2>
          <p className="text-sm sm:text-base text-[#55635E] mt-3 leading-relaxed">
            Asignamos cada caballo según la edad, experiencia y objetivo del grupo para que vivas una salida tranquila, cercana y segura por los campos de Menque.
          </p>
        </div>

        {/* Horse role profiles */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6 mb-10">
          {HORSE_PROFILES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="rounded-2xl bg-white border border-[#E2DED6] p-6 flex flex-col"
              >
                <div className="w-11 h-11 rounded-xl bg-[#EFE6D8] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#0E3D3A]" />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#C56F34] mb-1">
                  {item.subtitle}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#0E3D3A] leading-snug mb-2.5">
                  {item.title}
                </h3>
                <p className="text-sm text-[#55635E] leading-relaxed flex-1 mb-4">
                  {item.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#E2DED6]/75">
                  {item.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[11px] font-medium text-[#0E3D3A] bg-[#FAF9F6] border border-[#E2DED6] rounded-md px-2 py-0.5"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        {/* Local guides & safety standards */}
        <div className="rounded-2xl bg-[#0E3D3A] text-[#FAF3E8] p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {SAFETY_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="space-y-2.5">
                  <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FAF3E8]/10 text-[#F0B078]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#FFF8EE]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#D7E1DD] leading-relaxed">
                    {pillar.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
