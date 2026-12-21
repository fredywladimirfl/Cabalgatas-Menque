import { ArrowRight } from 'lucide-react';
import {
  ActivityCategory,
  ActivityRecord,
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
} from '../types/menque';
import { CategoryArt } from './CategoryArt';

interface ActivitiesSectionProps {
  activities: ActivityRecord[];
  onBookCategory: (category: ActivityCategory) => void;
  onFilterGalleryByCategory: (category: ActivityCategory) => void;
}

export function ActivitiesSection({
  activities,
  onBookCategory,
  onFilterGalleryByCategory,
}: ActivitiesSectionProps) {
  const getGridSpan = (index: number): string => {
    if (index === 0) return 'lg:col-span-7';
    if (index === 1) return 'lg:col-span-5';
    if (index === 2) return 'lg:col-span-5';
    if (index === 3) return 'lg:col-span-7';
    return 'lg:col-span-6';
  };

  return (
    <section id="actividades" className="py-16 lg:py-24 bg-[#F7F1E7] border-b border-[#E2DED6]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#C56F34] mb-2">
              Nuestras salidas
            </p>
            <h2
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0E3D3A]"
              style={{ textWrap: 'balance' }}
            >
              Experiencias pensadas para cada ritmo
            </h2>
          </div>
          <p className="text-sm sm:text-base text-[#55635E] max-w-md leading-relaxed">
            Desde caminatas a caballo entre senderos hasta sesiones tranquilas de equinoterapia. Elige una actividad para consultar disponibilidad.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {activities.map((activity, idx) => (
            <article
              key={activity.id}
              className={`${getGridSpan(idx)} group bg-white border border-[#E2DED6] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(14,61,58,0.22)]`}
            >
              <div className="overflow-hidden">
                <CategoryArt category={activity.category} title={activity.title} />
              </div>

              <div className="p-6 sm:p-8 flex flex-col flex-1">
                <p className="text-xs text-[#55635E] mb-3">
                  <span>{CATEGORY_LABELS[activity.category]}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{activity.duration}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{DIFFICULTY_LABELS[activity.difficulty]}</span>
                </p>

                <h3 className="font-display text-2xl font-semibold text-[#1A2220] mb-3">
                  {String(idx + 1).padStart(2, '0')}. {activity.title}
                </h3>

                <p className="text-sm sm:text-base text-[#55635E] leading-relaxed mb-6">
                  {activity.summary}
                </p>

                {activity.highlights.length > 0 && (
                  <ul className="space-y-2 mb-7 text-sm text-[#1A2220] border-t border-[#E2DED6]/80 pt-5">
                    {activity.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="text-[#C56F34] mt-0.5 select-none" aria-hidden="true">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto pt-4 border-t border-[#E2DED6]/80 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-sm font-semibold text-[#0E3D3A]">
                    {activity.priceLabel}
                  </span>

                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onFilterGalleryByCategory(activity.category)}
                      className="text-sm font-medium text-[#55635E] hover:text-[#0E3D3A] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34] rounded-sm"
                    >
                      Ver fotos
                    </button>
                    <button
                      type="button"
                      onClick={() => onBookCategory(activity.category)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0E3D3A] rounded-lg hover:bg-[#C56F34] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C56F34]"
                    >
                      <span>Consultar</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
