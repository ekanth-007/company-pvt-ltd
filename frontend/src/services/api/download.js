import { getApiBaseUrl, http } from '@/services/api/http';

export function parseFilenameFromDisposition(headerValue, fallbackFileName) {
  if (typeof headerValue !== 'string' || !headerValue) {
    return fallbackFileName;
  }
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const basicMatch = headerValue.match(/filename="?([^";]+)"?/i);
  return basicMatch?.[1]?.trim() || fallbackFileName;
}

export function triggerBlobDownload(blobData, fileName) {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const blob = blobData instanceof Blob ? blobData : new Blob([blobData]);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName || 'download';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function resolveInternalApiPath(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;

  const baseUrl = getApiBaseUrl();
  if (baseUrl && trimmed.startsWith(`${baseUrl}/`)) {
    return trimmed.slice(baseUrl.length);
  }
  if (trimmed.startsWith('/api/')) {
    return trimmed.slice(4);
  }
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  return null;
}

/**
 * Download an internal API resource using the active tab's Axios auth headers
 * (avoiding shared-cookie window.open navigation), or open external URLs safely.
 */
export async function openAuthenticatedDownload(url, fallbackFileName = 'download') {
  const trimmed = String(url || '').trim();
  if (!trimmed) return;

  const internalPath = resolveInternalApiPath(trimmed);
  if (!internalPath) {
    if (typeof window !== 'undefined') {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
    }
    return;
  }

  const response = await http.get(internalPath, { responseType: 'blob' });
  const disposition =
    response?.headers?.['content-disposition'] || response?.headers?.['Content-Disposition'];
  const fileName = parseFilenameFromDisposition(disposition, fallbackFileName);
  triggerBlobDownload(response?.data, fileName);
}
