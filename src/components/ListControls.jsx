export function ListControls({ list, placeholder = 'Search', filters = [] }) {
  return (
    <div className="list-tools">
      <label className="list-search">
        <span className="visually-hidden">{placeholder}</span>
        <i className="bi bi-search" aria-hidden="true" />
        <input
          type="search"
          value={list.query.search}
          maxLength={120}
          onChange={(event) => list.setField('search', event.target.value)}
          placeholder={placeholder}
        />
      </label>
      <div className="list-filters">
        {filters.map(({ name = 'filter', label, options, all = 'All' }) => (
          <label key={name}>
            <span>{label}</span>
            <select value={list.query[name] ?? ''} onChange={(event) => list.setField(name, event.target.value)}>
              <option value="">{all}</option>
              {options.map(({ value, label: option }) => <option key={value} value={value}>{option}</option>)}
            </select>
          </label>
        ))}
      </div>
    </div>
  );
}

export function Pagination({ list }) {
  const { page, totalPages, totalItems } = list.data;
  if (!totalItems) return null;
  return (
    <nav className="list-pagination" aria-label="Pagination">
      <span>{totalItems.toLocaleString('en-IN')} results · Page {page + 1} of {totalPages}</span>
      <div>
        <button type="button" disabled={page <= 0 || list.loading} onClick={() => list.setPage(page - 1)}>
          <i className="bi bi-arrow-left" aria-hidden="true" /> Previous
        </button>
        <button type="button" disabled={page + 1 >= totalPages || list.loading} onClick={() => list.setPage(page + 1)}>
          Next <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function ListFeedback({ list, emptyMessage = 'No results match these filters.' }) {
  if (list.loading) return <div className="list-feedback" role="status">Loading…</div>;
  if (list.error) return (
    <div className="list-feedback" role="alert">
      <p>{list.error}</p>
      <button type="button" className="quiet-button" onClick={list.refresh}>Try again</button>
    </div>
  );
  if (!list.data.items.length) return <div className="list-feedback">{emptyMessage}</div>;
  return null;
}
