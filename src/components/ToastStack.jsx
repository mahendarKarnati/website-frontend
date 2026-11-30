import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribeToNotices } from '../toast';

export default function ToastStack() {
  const [items, setItems] = useState([]);
  const timers = useRef(new Map());

  const remove = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((previous) => previous.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const pending = timers.current;
    const unsubscribe = subscribeToNotices((notice) => {
      setItems((previous) => [...previous, notice].slice(-4));
      pending.set(notice.id, setTimeout(() => remove(notice.id), notice.type === 'error' ? 7200 : 4400));
    });
    return () => {
      unsubscribe();
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, [remove]);

  return (
    <div className="toast-stack" aria-label="Notifications">
      {items.map(({ id, message, type }) => (
        <div key={id} className={'app-toast app-toast--' + type} role={type === 'error' ? 'alert' : 'status'}>
          <i className={type === 'error' ? 'bi bi-exclamation-circle' : 'bi bi-check-circle'} aria-hidden="true" />
          <span>{message}</span>
          <button type="button" onClick={() => remove(id)} aria-label="Dismiss notification">×</button>
        </div>
      ))}
    </div>
  );
}
