import { useCallback, useMemo, useState } from 'react';
import useAsync from './useAsync';
import useDebounce from './useDebounce';

/**
 * Standard server-side list state: search (debounced), filters, page.
 * fetcher(params) must return the API `data` object of a paginated endpoint.
 */
export default function useListQuery(fetcher, { limit = 10, initialFilters = {} } = {}) {
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const debouncedQ = useDebounce(q, 400);

  const params = useMemo(() => {
    const p = { page, limit };
    if (debouncedQ) p.q = debouncedQ;
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) p[k] = v;
    });
    return p;
  }, [page, limit, debouncedQ, filters]);

  const result = useAsync(() => fetcher(params), [JSON.stringify(params)]);

  const setFilter = useCallback((key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);
  const search = useCallback((value) => {
    setQ(value);
    setPage(1);
  }, []);

  return { ...result, items: result.data?.items || [], pagination: result.data?.pagination, q, search, filters, setFilter, page, setPage, params };
}
