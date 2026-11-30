import { Link } from 'react-router';
import { orderStatusOptions, usePagedCollection } from '../collections';
import { ListControls, ListFeedback, Pagination } from '../components/ListControls';
import { OrderCard } from './OrderManagement';

export default function CustomerOrders() {
  const list = usePagedCollection('/orders/mine', { size: 10 });
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div><h1>My orders</h1><p>Track your purchases and delivery status.</p></div>
        <Link className="quiet-button" to="/products">Continue shopping</Link>
      </div>
      <section className="dashboard-panel">
        <ListControls list={list} placeholder="Search order number, product, or SKU"
          filters={[{ label: 'Order status', options: orderStatusOptions }]} />
        <ListFeedback list={list} emptyMessage="No orders to show." />
        {!list.loading && !list.error && (
          <div className="orders-list">{list.data.items.map((order) => <OrderCard key={order.id} order={order} />)}</div>
        )}
        <Pagination list={list} />
      </section>
    </div>
  );
}
