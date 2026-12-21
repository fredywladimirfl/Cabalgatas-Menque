import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: '¿Necesito experiencia previa para participar en una cabalgata?',
    answer:
      'No es necesario. Nuestros caballos están acostumbrados a recibir principiantes y antes de salir realizamos una breve charla de seguridad y manejo básico. El guía adapta el ritmo según el nivel del grupo.',
  },
  {
    question: '¿Qué ropa y calzado recomiendan llevar?',
    answer:
      'Sugerimos pantalón largo cómodo, calzado cerrado con suela firme (ideal botas o zapatillas de trekking), chaqueta liviana o cortaviento según el clima, protector solar, agua y gorro.',
  },
  {
    question: '¿Las salidas son aptas para niñas, niños y familias?',
    answer:
      'Sí. Contamos con paseos al aire libre de ritmo suave y recorridos pensados para familias. Al momento de consultar, cuéntanos las edades de quienes asisten para asignar los caballos adecuados.',
  },
  {
    question: '¿Cómo se coordinan las sesiones de equinoterapia?',
    answer:
      'La equinoterapia se trabaja de forma individual y personalizada. Coordinamos previamente con la familia o acompañante para conocer objetivos, horarios y cualquier necesidad especial del participante.',
  },
  {
    question: '¿Qué ocurre si hay lluvia o mal clima el día reservado?',
    answer:
      'La seguridad de los visitantes y el bienestar de los caballos son prioridad. Si las condiciones climáticas impiden salir, reprogramamos la fecha sin costo en coordinación directa contigo.',
  },
  {
    question: '¿Cómo confirmo mi cupo y cómo se paga?',
    answer:
      'Puedes enviarnos tu consulta por el formulario de reservas o por WhatsApp indicando actividad, fecha tentativa y número de personas. Te confirmaremos disponibilidad, punto de encuentro exacto y modalidad de pago.',
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="preguntas" className="py-16 lg:py-24 border-b border-[#E2DED6]">
      <div className="max-w-[920px] mx-auto px-5 sm:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-sm font-medium text-[#C56F34] mb-2">
            Preguntas frecuentes
          </p>
          <h2
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
            style={{ textWrap: 'balance' }}
          >
            Todo lo que conviene saber antes de venir
          </h2>
        </div>

        <div className="border-t border-[#E2DED6] divide-y divide-[#E2DED6]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-6 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] rounded-sm"
                >
                  <span className="font-display text-lg sm:text-xl font-medium text-[#1A2220] leading-snug">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#0E3D3A] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-6 text-sm sm:text-base text-[#55635E] leading-relaxed max-w-[68ch]">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
