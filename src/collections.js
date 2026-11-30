import { useEffect, useRef, useState } from 'react';
import api from './axiosConfig';
import { getApiErrorMessage } from './apiError';

const emptyPage = { items: [], page: 0, totalItems: 0, totalPages: 0 };

export function usePagedCollection(url, { size = 12, params = {}, audit = false } = {}) {
  const [query, setQuery] = useState({ page: 0, search: '', filter: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(Boolean(url));
  const [revision, setRevision] = useState(0);
  const auditSnapshot = useRef(undefined);
  const request = JSON.stringify({ ...params, ...query, size });

  useEffect(() => {
    if (!url) return undefined;
    const controller = new AbortController();
    const searchParams = JSON.parse(request);
    if (audit && auditSnapshot.current !== undefined) searchParams.snapshot = auditSnapshot.current;

    setLoading(true);
    setError('');
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get(url, { params: searchParams, signal: controller.signal });
        if (controller.signal.aborted) return;
        if (audit && data?.snapshot !== undefined) auditSnapshot.current = data.snapshot;
        const page = normalizePage(audit ? data.entries : data, searchParams.page);
        const lastPage = Math.max(page.totalPages - 1, 0);
        if (searchParams.page > lastPage) {
          setQuery((current) => ({ ...current, page: lastPage }));
          return;
        }
        setResult({ url, page });
        setLoading(false);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(getApiErrorMessage(requestError, 'Could not load this list.'));
          setLoading(false);
        }
      }
    }, searchParams.search ? 220 : 0);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, request, revision, audit]);

  function setField(field, value) {
    setQuery((current) => ({ ...current, [field]: value, page: 0 }));
  }

  function refresh() {
    if (audit) {
      auditSnapshot.current = undefined;
      setQuery((current) => ({ ...current, page: 0 }));
    }
    setRevision((current) => current + 1);
  }

  return {
    data: result?.url === url ? result.page : emptyPage,
    query, setField, refresh, error,
    loading: Boolean(url) && (loading || (result?.url !== url && !error)),
    setPage: (page) => setQuery((current) => ({ ...current, page })),
  };
}

export function normalizePage(data, page = 0) {
  if (Array.isArray(data)) return { items: data, page, totalItems: data.length, totalPages: data.length ? 1 : 0 };
  return data?.items ? data : { ...emptyPage, page };
}

export const orderStatusOptions = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']
  .map((value) => ({ value, label: value.charAt(0) + value.slice(1).toLowerCase() }));

export function optionNames(rows) {
  return rows.map(({ id, name }) => ({ value: id, label: name }));
}
