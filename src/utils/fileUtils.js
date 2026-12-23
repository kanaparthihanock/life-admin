import { getTodayISO } from './dateUtils';
import { API_BASE, authHeaders } from './api';

const IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];
const IMAGE_EXTS = ['.jpg', '.jpeg', '.png'];
const PDF_TYPES = ['application/pdf'];
const PDF_EXTS = ['.pdf'];

export const DEFAULT_MAX_IMAGE_MB = 5;
export const DEFAULT_MAX_PDF_MB = 5;

export function formatFileSize(bytes) {
  const num = Number(bytes);
  if (!num || Number.isNaN(num)) return '';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Resolves a stored file's preview URL (works for both backend `/uploads/...` URLs
 * and local `data:...` URLs).
 */
export function getFileSrc(fileObj) {
  if (!fileObj) return '';
  if (fileObj.url) {
    if (/^(https?:|data:|blob:)/.test(fileObj.url)) return fileObj.url;
    return `${API_BASE}${fileObj.url}`;
  }
  return fileObj.data || '';
}

export function isImageFile(fileObj) {
  if (!fileObj) return false;
  const type = (fileObj.type || '').toLowerCase();
  const src = getFileSrc(fileObj).toLowerCase();
  const name = (fileObj.name || '').toLowerCase();
  return (
    type.startsWith('image/') ||
    src.startsWith('data:image/') ||
    IMAGE_EXTS.some((ext) => name.endsWith(ext) || src.endsWith(ext))
  );
}

export function isPdfFile(fileObj) {
  if (!fileObj) return false;
  const type = (fileObj.type || '').toLowerCase();
  const src = getFileSrc(fileObj).toLowerCase();
  const name = (fileObj.name || '').toLowerCase();
  return (
    type === 'application/pdf' ||
    src.startsWith('data:application/pdf') ||
    name.endsWith('.pdf') ||
    src.endsWith('.pdf')
  );
}

export function validateUploadFile(
  file,
  { allowPdf = true, maxImageMB = DEFAULT_MAX_IMAGE_MB, maxPdfMB = DEFAULT_MAX_PDF_MB } = {}
) {
  if (!file) return { ok: false, error: 'Please select a file.' };

  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();

  const isImg =
    IMAGE_TYPES.includes(mime) || IMAGE_EXTS.some((ext) => name.endsWith(ext));
  const isPdf =
    PDF_TYPES.includes(mime) || PDF_EXTS.some((ext) => name.endsWith(ext));

  if (!isImg && !(allowPdf && isPdf)) {
    return {
      ok: false,
      error: allowPdf
        ? 'Only JPG, JPEG, PNG, and PDF files are supported.'
        : 'Only JPG, JPEG, and PNG images are supported.',
    };
  }

  const maxMB = isPdf ? maxPdfMB : maxImageMB;
  const maxBytes = maxMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `${isPdf ? 'PDF' : 'Image'} size must be ${maxMB} MB or smaller (selected: ${formatFileSize(
        file.size
      )}).`,
    };
  }

  return { ok: true, kind: isPdf ? 'pdf' : 'image' };
}

function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read file.'));
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

function optimizeImageDataUrl(dataUrl, { maxDimension = 900, quality = 0.78 } = {}) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ data: dataUrl, size: null, type: 'image/jpeg' });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outUrl = canvas.toDataURL('image/jpeg', quality);
      const base64Part = outUrl.split(',')[1] || '';
      const approxBytes = Math.round((base64Part.length * 3) / 4);
      resolve({ data: outUrl, size: approxBytes, type: 'image/jpeg' });
    };
    img.onerror = () => resolve({ data: dataUrl, size: null, type: null });
    img.src = dataUrl;
  });
}

/**
 * Deletes an uploaded file from the backend server when replaced or removed.
 */
export async function deleteServerUpload(fileObj) {
  if (!fileObj || !fileObj.id || fileObj.storage !== 'server') return;
  try {
    await fetch(`${API_BASE}/api/uploads/${encodeURIComponent(fileObj.id)}/`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
  } catch (err) {
    // Ignore network error during cleanup
  }
}

/**
 * Validates and uploads a file to the Express backend (`POST /api/uploads`).
 * If the backend is not reachable, smoothly falls back to local browser FileReader storage
 * so picture/file uploads always work reliably.
 */
export async function processUploadFile(
  file,
  {
    allowPdf = true,
    maxImageMB = DEFAULT_MAX_IMAGE_MB,
    maxPdfMB = DEFAULT_MAX_PDF_MB,
    maxDimension = 900,
    module = 'general',
  } = {}
) {
  const check = validateUploadFile(file, { allowPdf, maxImageMB, maxPdfMB });
  if (!check.ok) return check;

  // 1) Try uploading to the LifeAdmin backend server first
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('module', module);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const res = await fetch(`${API_BASE}/api/uploads/`, {
      method: 'POST',
      headers: authHeaders(),
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const payload = await res.json();
      if (res.ok && payload?.ok && payload.file) {
        return {
          ok: true,
          file: {
            id: payload.file.id,
            name: payload.file.name,
            type: payload.file.type || file.type,
            size: payload.file.size || file.size,
            url: payload.file.url,
            data: `${API_BASE}${payload.file.url}`,
            module: payload.file.module || module,
            uploadedAt: payload.file.uploadedAt || getTodayISO(),
            storage: 'server',
          },
        };
      }
      // Return explicit validation error from backend
      if (payload?.error && res.status >= 400 && res.status < 500) {
        return { ok: false, error: payload.error };
      }
    }
  } catch (err) {
    // Backend unavailable — fall back cleanly to local FileReader preview
  }

  // 2) Graceful local browser fallback (optimized for localStorage)
  try {
    if (check.kind === 'pdf' && file.size > 1.5 * 1024 * 1024) {
      return {
        ok: false,
        error: 'Start the backend server for PDFs larger than 1.5 MB, or pick a smaller PDF.',
      };
    }

    const rawDataUrl = await readAsDataURL(file);

    if (check.kind === 'image' && file.size > 200 * 1024) {
      const optimized = await optimizeImageDataUrl(rawDataUrl, {
        maxDimension,
        quality: 0.78,
      });
      return {
        ok: true,
        file: {
          name: file.name,
          type: optimized.type || file.type || 'image/jpeg',
          size: optimized.size || file.size,
          data: optimized.data,
          uploadedAt: getTodayISO(),
          storage: 'local',
        },
      };
    }

    return {
      ok: true,
      file: {
        name: file.name,
        type: file.type || (check.kind === 'pdf' ? 'application/pdf' : 'image/jpeg'),
        size: file.size,
        data: rawDataUrl,
        uploadedAt: getTodayISO(),
        storage: 'local',
      },
    };
  } catch (err) {
    return { ok: false, error: 'Unable to read the selected file. Please try another file.' };
  }
}

/**
 * Normalizes legacy document flat fields (fileName, fileType, fileData) or new file metadata objects.
 */
export function normalizeAttachment(record) {
  if (!record) return null;
  if (record.file && (record.file.data || record.file.url)) {
    return {
      ...record.file,
      data: getFileSrc(record.file),
    };
  }
  if (record.fileData || record.fileUrl) {
    return {
      name: record.fileName || 'Document',
      type: record.fileType || '',
      size: record.fileSize || 0,
      url: record.fileUrl || '',
      data: record.fileUrl ? getFileSrc({ url: record.fileUrl }) : record.fileData,
      uploadedAt: record.fileUploadedAt || '',
      storage: record.fileUrl ? 'server' : 'local',
    };
  }
  return null;
}
