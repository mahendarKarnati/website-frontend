import { Link } from 'react-router';
import { ListControls, ListFeedback, Pagination } from '../components/ListControls';
import { usePagedCollection } from '../collections';

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'].map((value) => ({ value, label: value }));
const statuses = [
  { value: '2xx', label: '2xx · Success' },
  { value: '3xx', label: '3xx · Redirected' },
  { value: '4xx', label: '4xx · Client error' },
  { value: '5xx', label: '5xx · Server error' },
];

export default function AuditLog() {
  const list = usePagedCollection('/admin/audit', { size: 20, audit: true });
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <Link className="back-link" to="/admin"><i className="bi bi-arrow-left" /> Admin dashboard</Link>
          <h1>API audit log</h1>
          <p>Review API activity by request, account, and response status.</p>
        </div>
        <button type="button" className="quiet-button" onClick={list.refresh}><i className="bi bi-arrow-clockwise" /> Refresh log</button>
      </div>
      <section className="dashboard-panel">
        <ListControls list={list} placeholder="Search routes, accounts or request IDs" filters={[
          { name: 'method', label: 'Method', options: methods },
          { label: 'Status', options: statuses },
        ]} />
        <ListFeedback list={list} emptyMessage="No requests match these filters." />
        {!list.loading && !list.error && list.data.items.length > 0 && (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table audit-table">
              <thead><tr><th scope="col">Time</th><th scope="col">Request</th><th scope="col">Account</th><th scope="col">Status</th><th scope="col">Duration</th></tr></thead>
              <tbody>
                {list.data.items.map((event) => (
                  <tr key={event.id}>
                    <td>{new Date(event.occurredAt).toLocaleString('en-IN')}</td>
                    <td><strong>{event.httpMethod} {event.route}</strong><small>{event.requestId}</small></td>
                    <td>{event.actorId == null ? 'Guest' : event.actorRole + ' #' + event.actorId}</td>
                    <td><span className={'audit-status audit-status--' + Math.floor(event.statusCode / 100)}>{event.statusCode}</span></td>
                    <td>{event.durationMs} ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination list={list} />
      </section>
    </div>
  );
}
