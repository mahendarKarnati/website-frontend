import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';

const metrics = [
  ['products', 'Products', 'bi-box-seam'],
  ['categories', 'Categories', 'bi-grid'],
  ['designs', 'Designs', 'bi-brush'],
  ['fabrics', 'Fabrics', 'bi-layers'],
  ['orders', 'Orders', 'bi-receipt'],
];

const workspaces = [
  ['/admin/catalog', 'Catalog', 'Manage categories, designs, fabrics, and product attributes.', 'bi-sliders'],
  ['/admin/orders', 'Orders', 'Find and review orders across all vendors.', 'bi-receipt'],
  ['/admin/vendors/register', 'Vendor accounts', 'Create vendor logins for new businesses.', 'bi-person-plus'],
  ['/admin/theme', 'Store appearance', 'Customize the colors, type, and layout.', 'bi-palette'],
  ['/admin/audit', 'Audit log', 'Review API activity and response statuses.', 'bi-clock-history'],
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    api.get('/admin/summary', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setStats(data);
    }).catch((requestError) => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load store metrics.'));
    });
    return () => controller.abort();
  }, [reload]);

  return (
    <div className="dashboard-page admin-overview">
      <section className="workspace-banner">
        <div><span className="eyebrow">Store administration</span><h1>Store overview</h1></div>
        <Link className="dashboard-primary-action" to="/admin/theme"><i className="bi bi-palette" /> Store appearance</Link>
      </section>

      {error && <div className="alert alert-danger" role="alert">
        {error} <button type="button" className="quiet-button" onClick={() => setReload((count) => count + 1)}>Retry</button>
      </div>}
      <section className="dashboard-stat-grid" aria-label="Store totals" aria-busy={!stats && !error}>
        {metrics.map(([key, label, icon]) => (
          <article className="dashboard-stat" key={key}>
            <span className="stat-icon"><i className={'bi ' + icon} aria-hidden="true" /></span>
            <strong>{stats?.[key]?.toLocaleString('en-IN') ?? '—'}</strong>
            <span>{label}</span>
          </article>
        ))}
      </section>

      <section aria-labelledby="workspace-title">
        <div className="panel-heading"><h2 id="workspace-title">Manage your store</h2></div>
        <div className="dashboard-shortcuts">
          {workspaces.map(([path, title, description, icon]) => (
            <Link key={path} className="shortcut-card" to={path}>
              <span><i className={'bi ' + icon} aria-hidden="true" /></span>
              <strong>{title}</strong>
              <small>{description}</small>
              <i className="bi bi-arrow-up-right" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
