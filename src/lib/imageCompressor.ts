import { LIMITS, REGEX } from './validation';

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  byteSize: number;
  width: number;
  height: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageForGallery(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
  }

  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Tu navegador no permite optimizar imágenes en este momento.');
  }

  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 1080, quality: 0.78 },
    { maxDim: 920, quality: 0.72 },
    { maxDim: 780, quality: 0.66 },
    { maxDim: 640, quality: 0.58 },
    { maxDim: 520, quality: 0.5 },
  ];

  for (const { maxDim, quality } of attempts) {
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(100, Math.round((img.naturalWidth || maxDim) * scale));
    const height = Math.max(100, Math.round((img.naturalHeight || maxDim) * scale));

    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (
      dataUrl.length <= LIMITS.mediaDataUrlMax &&
      dataUrl.length >= 100 &&
      REGEX.dataUrl.test(dataUrl)
    ) {
      return {
        dataUrl,
        mimeType: 'image/jpeg',
        byteSize: dataUrl.length,
        width: Math.min(4000, width),
        height: Math.min(4000, height),
      };
    }
  }

  throw new Error('La imagen es demasiado compleja para guardarse. Prueba con otra foto más liviana.');
}
