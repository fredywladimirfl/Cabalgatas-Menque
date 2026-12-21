import { Camera, Compass, HeartHandshake } from 'lucide-react';

const STEPS = [
  {
    number: '01',
    title: 'Elige tu experiencia',
    description:
      'Escoge entre cabalgatas, trekking, paseos en familia o sesiones de equinoterapia según tu ritmo y ganas de explorar.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'Te acompañamos en cada paso',
    description:
      'Antes de salir te recibimos con calma, presentamos los caballos y ajustamos la ruta para que disfrutes con seguridad.',
    icon: HeartHandshake,
  },
  {
    number: '03',
    title: 'Guarda el recuerdo y compártelo',
    description:
      'Toma fotos en el camino, súbelas a nuestra galería comunitaria y deja tu reseña para ayudar a más viajeros.',
    icon: Camera,
  },
];

export function VisitJourneySection() {
  return (
    <section className="py-14 lg:py-20 bg-[#FAF9F6] border-b border-[#E2DED6]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-[#C56F34] mb-2">
            Así es la experiencia
          </p>
          <h2
            className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0E3D3A]"
            style={{ textWrap: 'balance' }}
          >
            Cercano, tranquilo y pensado para disfrutar sin apuro
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="bg-white border border-[#E2DED6] rounded-2xl p-6 sm:p-7 flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-11 h-11 rounded-xl bg-[#F4ECE0] text-[#0E3D3A] flex items-center justify-center">
                    <Icon className="w-5 h-5" strokeWidth={1.8} />
                  </div>
                  <span className="font-display text-2xl font-semibold text-[#C56F34]/75 tabular-nums">
                    {step.number}
                  </span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#1A2220] mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-[#55635E] leading-relaxed">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
