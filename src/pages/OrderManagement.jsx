import { useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { orderStatusOptions, usePagedCollection } from '../collections';
import { ListControls, ListFeedback, Pagination } from '../components/ListControls';

const moves = {
  PENDING: [['PROCESSING', 'Start fulfillment'], ['CANCELLED', 'Cancel order']],
  PROCESSING: [['SHIPPED', 'Mark shipped'], ['CANCELLED', 'Cancel order']],
  SHIPPED: [['DELIVERED', 'Mark delivered']],
};

export function OrderCard({ order, showCustomer = false, children }) {
  return (
    <article className="order-management-card">
      <div className="order-management-card__top">
        <div><strong>Order #{order.id}</strong><span>{new Date(order.createdAt).toLocaleString('en-IN')}</span></div>
        <span className={'order-status order-status--' + order.status?.toLowerCase()}>{order.status}</span>
      </div>
      <div className="order-management-card__items">
        {order.items?.map((item) => (
          <div key={item.productVariantId}>
            <span>{item.productName} <small>{item.sku} · Qty {item.quantity}</small></span>
            <strong>₹{Number(item.lineTotal || 0).toLocaleString('en-IN')}</strong>
          </div>
        ))}
      </div>
      <div className="order-management-card__bottom">
        <div>
          {showCustomer && <span>Customer #{order.customerId} · Vendor #{order.vendorId}</span>}
          <span>Ship to: {order.shippingAddress}</span>
        </div>
        <div className="order-management-card__actions">
          <strong>Total ₹{Number(order.totalAmount || 0).toLocaleString('en-IN')}</strong>
          {children}
        </div>
      </div>
    </article>
  );
}

export default function OrderManagement({ admin = false }) {
  const list = usePagedCollection(admin ? '/orders/admin' : '/orders/vendor', { size: 10 });
  const [updating, setUpdating] = useState(null);

  async function updateStatus(order, status) {
    if (status === 'CANCELLED' && !window.confirm('Cancel order #' + order.id + ' and return its items to stock?')) return;
    setUpdating(order.id);
    try {
      await api.put('/orders/' + order.id + '/status', { status }, { toast: { success: 'Order #' + order.id + ' updated.' } });
      list.refresh();
    } catch {
      // The API client displays the failure as a notification.
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <Link className="back-link" to={admin ? '/admin' : '/vendor'}><i className="bi bi-arrow-left" /> Dashboard</Link>
          <h1>{admin ? 'Store orders' : 'Vendor orders'}</h1>
          <p>{admin ? 'Review orders across your store.' : 'Track shipments and update fulfillment.'}</p>
        </div>
      </div>
      <section className="dashboard-panel">
        <ListControls list={list} placeholder="Search order number, product or SKU" filters={[{ label: 'Order status', options: orderStatusOptions }]} />
        <ListFeedback list={list} emptyMessage="No orders to show." />
        {!list.loading && !list.error && (
          <div className="orders-list">
            {list.data.items.map((order) => (
              <OrderCard key={order.id} order={order} showCustomer>
                {!admin && (moves[order.status] || []).map(([status, label]) => (
                  <button key={status} type="button" className={status === 'CANCELLED' ? 'order-cancel-btn' : 'dashboard-primary-action'}
                    disabled={updating !== null} onClick={() => updateStatus(order, status)}>
                    {updating === order.id ? 'Updating…' : label}
                  </button>
                ))}
              </OrderCard>
            ))}
          </div>
        )}
        <Pagination list={list} />
      </section>
    </div>
  );
}
