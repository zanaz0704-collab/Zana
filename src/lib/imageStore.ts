import { DEFAULT_IMAGES, type EditableImageKey } from '../data/translations';

const STORAGE_KEY = 'eng_zana_custom_images_v1';

export type ImageOverrideMap = Partial<Record<EditableImageKey, string>>;

/**
 * Validates that an image URL is safe to render in `<img src>`.
 * Permits https:, http:, local root paths (/assets/...), and compressed image data URLs.
 */
export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function loadLocalImageOverrides(): ImageOverrideMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: ImageOverrideMap = {};
    (Object.keys(DEFAULT_IMAGES) as EditableImageKey[]).forEach((key) => {
      const value = parsed[key];
      if (typeof value === 'string' && isSafeImageUrl(value)) {
        clean[key] = value;
      }
    });
    return clean;
  } catch {
    return {};
  }
}

export function saveLocalImageOverrides(overrides: ImageOverrideMap): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch (err) {
    console.warn('Could not save images to localStorage:', err);
  }
}

export function clearLocalImageOverrides(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Compresses an uploaded image file on the client so it renders fast and fits in localStorage.
 */
export function compressImageFile(file: File, maxDimension = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Invalid image file data.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unable to decode image.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/webp', quality);
        resolve(compressed);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------------------------------------
// Production Backend Mode placeholders (Firebase Storage / Firestore / Supabase)
// Replace local calls with these once cloud persistence is enabled.
// ---------------------------------------------------------------------------
export async function verifyAdminAuth(token: string): Promise<boolean> {
  const res = await fetch('/api/admin/verify', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.ok;
}

export async function uploadImageToCloud(
  _key: EditableImageKey,
  _file: File
): Promise<string> {
  throw new Error('Cloud storage upload not configured yet. Using Local Mode.');
}

export async function saveImageUrls(_overrides: ImageOverrideMap): Promise<void> {
  // Connect to Firestore/Supabase here to broadcast image updates to all visitors.
}
