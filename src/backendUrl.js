const backendOrigin = (import.meta.env.VITE_BACKEND_URL ?? '').trim().replace(/\/+$/, '');

export function backendUrl(path) {
  return backendOrigin + path;
}

export function productImageUrl(src) {
  return typeof src === 'string' && src.startsWith('/uploads/') ? backendUrl(src) : src;
}
