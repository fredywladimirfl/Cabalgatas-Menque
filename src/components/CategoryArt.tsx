import { useState } from 'react';
import { ActivityCategory } from '../types/menque';

const CATEGORY_PHOTOS: Record<
  ActivityCategory,
  { src: string; alt: string; objectPosition: string; fallbackBg: string }
> = {
  cabalgata_trekking: {
    src: '/src/assets/images/cabalgata_trekking_menque_1797784466242.jpg',
    alt: 'Grupo realizando cabalgata y trekking por sendero de montaña al atardecer entre bosques del sur de Chile',
    objectPosition: 'object-[50%_62%]',
    fallbackBg: 'from-[#0E3D3A] via-[#265A4F] to-[#D78442]',
  },
  paseo_aire_libre: {
    src: '/src/assets/images/paseo_aire_libre_menque_1797784465524.jpg',
    alt: 'Familia paseando a caballo al aire libre por pradera verde rodeada de bosque nativo con luz de tarde',
    objectPosition: 'object-[50%_38%]',
    fallbackBg: 'from-[#154A44] via-[#2B665A] to-[#D69458]',
  },
  equinoterapia: {
    src: '/src/assets/images/equinoterapia_menque_1797784467166.jpg',
    alt: 'Persona acariciando con calma a un caballo dócil en una sesión tranquila de equinoterapia entre pinos',
    objectPosition: 'object-[50%_28%]',
    fallbackBg: 'from-[#0E3D3A] via-[#3A665C] to-[#C56F34]',
  },
  otras_actividades: {
    src: '/src/assets/images/otras_actividades_menque_1797784467035.jpg',
    alt: 'Grupo de amigos compartiendo junto a caballos ensillados durante una jornada campestre al atardecer',
    objectPosition: 'object-[50%_46%]',
    fallbackBg: 'from-[#162926] via-[#0E3D3A] to-[#8A4B24]',
  },
};

interface CategoryArtProps {
  category: ActivityCategory;
  title?: string;
}

export function CategoryArt({ category, title }: CategoryArtProps) {
  const [failed, setFailed] = useState(false);
  const photo = CATEGORY_PHOTOS[category];

  if (failed) {
    return (
      <div
        className={`relative w-full h-56 sm:h-64 bg-gradient-to-br ${photo.fallbackBg} flex items-end p-5`}
        role="img"
        aria-label={title || photo.alt}
      >
        <span className="text-sm font-medium text-[#FFF8EE]/90">
          {title || 'Cabalgatas Menque'}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-56 sm:h-64 bg-[#EFE6D8] overflow-hidden">
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${photo.objectPosition} transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#092B29]/28 via-[#092B29]/8 to-transparent"
      />
    </div>
  );
}
