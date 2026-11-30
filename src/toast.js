const listeners = new Set();
let sequence = 0;

export function notify(message, type = 'success') {
  const notice = { id: ++sequence, message, type };
  listeners.forEach((listener) => listener(notice));
}

export function subscribeToNotices(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
