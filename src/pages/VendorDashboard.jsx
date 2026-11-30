import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';
import { normalizePage } from '../collections';

function VendorDashboard({ user }) {
  const [businesses, setBusinesses] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState(null);
  const [currentBusinessId, setCurrentBusinessId] = useState(null);
  const [businessTitle, setBusinessTitle] = useState('');
  const [businessEmail, setBusinessEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadBusinesses = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/vendors/users/${user.userId}`);
      const registeredBusinesses = response.data || [];
      setBusinesses(registeredBusinesses);

      if (!currentBusinessId && registeredBusinesses.length) setCurrentBusinessId(registeredBusinesses[0].id);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load vendor information.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBusinesses();
  }, [user.userId]);

  useEffect(() => {
    if (!currentBusinessId) return undefined;
    const controller = new AbortController();
    const options = { signal: controller.signal, params: { page: 0, size: 5 } };
    setProducts([]);
    setOrders([]);
    setSummary(null);
    Promise.allSettled([
      api.get('/vendors/' + currentBusinessId + '/summary', options),
      api.get('/vendors/' + currentBusinessId + '/products', options),
      api.get('/orders/vendor', { ...options, params: { ...options.params, vendorId: currentBusinessId } }),
    ]).then(([metrics, catalog, purchases]) => {
      if (controller.signal.aborted) return;
      setSummary(metrics.value?.data || null);
      setProducts(normalizePage(catalog.value?.data).items);
      setOrders(normalizePage(purchases.value?.data).items);
      if ([metrics, catalog, purchases].some((result) => result.status === 'rejected')) {
        setError('Some vendor information could not be loaded.');
      }
    });
    return () => controller.abort();
  }, [currentBusinessId]);

  const createBusiness = async (event) => {
    event.preventDefault();
    setError('');

    try {
      setSaving(true);
      await api.post('/vendors', { businessTitle, businessEmail });
      setBusinessTitle('');
      setBusinessEmail('');
      await loadBusinesses();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create the business profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Loading your vendor workspace...</div>;
  }

  const business = businesses.find((item) => item.id === currentBusinessId) || businesses[0];

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">Vendor workspace</span>
          <h1>Good to see you</h1>
          <p>Manage your business profile, products, and inventory from one place.</p>
        </div>
        {business && (
          <Link className="dashboard-primary-action" to="/vendor/products">
            <i className="bi bi-plus-lg" /> Add product
          </Link>
        )}
      </div>

      {businesses.length > 1 && <label className="business-switch">Business
        <select value={currentBusinessId || ''} onChange={(event) => { setError(''); setCurrentBusinessId(Number(event.target.value)); }}>
          {businesses.map((item) => <option key={item.id} value={item.id}>{item.businessTitle}</option>)}
        </select>
      </label>}
      {error && <div className="alert alert-danger">{error}</div>}

      {!business ? (
        <section className="dashboard-panel setup-panel">
          <div>
            <h2>Set up your business</h2>
            <p>Create a business profile before adding products to your storefront.</p>
          </div>
          <form className="dashboard-form business-form" onSubmit={createBusiness}>
            <label>
              Business name
              <input value={businessTitle} onChange={(event) => setBusinessTitle(event.target.value)} required />
            </label>
            <label>
              Business email
              <input type="email" value={businessEmail} onChange={(event) => setBusinessEmail(event.target.value)} required />
            </label>
            <button className="dashboard-primary-action" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Create business profile'}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="dashboard-stat-grid vendor-stat-grid">
            <article className="dashboard-stat">
              <span>Business</span>
              <strong className="stat-label">{business.businessTitle}</strong>
              <small>{business.status === 1 ? 'Active' : 'Pending review'}</small>
            </article>
            <article className="dashboard-stat">
              <span>Total products</span>
              <strong>{summary?.products ?? '—'}</strong>
              <small>Products in your catalog</small>
            </article>
            <article className="dashboard-stat">
              <span>Active products</span>
              <strong>{summary?.activeProducts ?? '—'}</strong>
              <small>Visible in the storefront</small>
            </article>
            <article className="dashboard-stat">
              <span>Open orders</span>
              <strong>{summary?.openOrders ?? '—'}</strong>
              <small>Orders needing fulfillment</small>
            </article>
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent products</h2>
                <p>Your latest catalog updates.</p>
              </div>
              <Link to="/vendor/products">Manage products <i className="bi bi-arrow-right" /></Link>
            </div>
            {products.length ? (
              <div className="dashboard-table-wrap">
                <table className="dashboard-table">
                  <thead>
                    <tr><th>Product</th><th>Category</th><th>Price</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {products.slice(0, 5).map((product) => (
                      <tr key={product.id}>
                        <td>{product.designName || 'Handloom product'}</td>
                        <td>{product.categoryName}</td>
                        <td>{'\u20B9'}{Number(product.displayPrice ?? product.basePrice ?? 0).toLocaleString('en-IN')}</td>
                        <td><span className={`status-pill ${product.isActive ? 'active' : ''}`}>{product.isActive ? 'Active' : 'Inactive'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="dashboard-empty">
                <i className="bi bi-box-seam" />
                <strong>Your catalog is ready for its first product</strong>
                <Link to="/vendor/products">Add a product</Link>
              </div>
            )}
          </section>

          <section className="dashboard-panel">
            <div className="panel-heading">
              <div><h2>Recent orders</h2><p>Customer purchases for your business.</p></div>
              <Link to="/vendor/orders">Manage orders <i className="bi bi-arrow-right" /></Link>
            </div>
            {orders.length ? (
              <div className="dashboard-table-wrap">
                <table className="dashboard-table">
                  <thead><tr><th>Order</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
                  <tbody>
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order.id}>
                        <td>#{order.id}</td>
                        <td>{order.items?.length || 0}</td>
                        <td>{'\u20B9'}{Number(order.totalAmount || 0).toLocaleString('en-IN')}</td>
                        <td><span className={`order-status order-status--${order.status?.toLowerCase()}`}>{order.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="dashboard-empty"><i className="bi bi-receipt" /><strong>No orders received yet</strong></div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default VendorDashboard;
