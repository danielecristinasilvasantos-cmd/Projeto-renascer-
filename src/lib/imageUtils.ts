import { MAX_PHOTO_BYTES } from './constants';

export interface CompressedPhotoResult {
  dataUrl: string;
  sizeBytes: number;
  sizeKb: number;
  width: number;
  height: number;
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIndex = dataUrl.indexOf(',');
  const base64 = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Não foi possível ler o arquivo de imagem.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro ao carregar a imagem selecionada.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Formato de imagem inválido ou corrompido.'));
    img.src = src;
  });
}

export async function compressImageToJpegUnderLimit(
  file: File,
  maxBytes: number = MAX_PHOTO_BYTES
): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WEBP).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(rawDataUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Não foi possível processar a imagem neste navegador.');
  }

  const maxDimensions = [900, 760, 640, 520, 420];
  const qualities = [0.72, 0.62, 0.52, 0.42, 0.34, 0.26];

  let bestDataUrl = '';
  let bestBytes = Infinity;
  let bestW = 0;
  let bestH = 0;

  for (const maxDim of maxDimensions) {
    const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));

    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    for (const quality of qualities) {
      const candidate = canvas.toDataURL('image/jpeg', quality);
      const sizeBytes = estimateBase64Bytes(candidate);

      if (sizeBytes < bestBytes) {
        bestDataUrl = candidate;
        bestBytes = sizeBytes;
        bestW = width;
        bestH = height;
      }

      if (sizeBytes <= maxBytes) {
        return {
          dataUrl: candidate,
          sizeBytes,
          sizeKb: Number((sizeBytes / 1024).toFixed(1)),
          width,
          height,
        };
      }
    }
  }

  if (bestDataUrl && bestBytes <= maxBytes) {
    return {
      dataUrl: bestDataUrl,
      sizeBytes: bestBytes,
      sizeKb: Number((bestBytes / 1024).toFixed(1)),
      width: bestW,
      height: bestH,
    };
  }

  throw new Error(
    'A imagem é muito grande mesmo após compressão. Tente outra foto mais leve.'
  );
}
