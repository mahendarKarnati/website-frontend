import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';
import { getAttributeControl, getAttributeLabel } from '../variantAttributes';
import { ListControls, ListFeedback, Pagination } from '../components/ListControls';
import { usePagedCollection } from '../collections';

const sections = [
  { key: 'categories', tab: 'Categories', item: 'Category', path: 'categories', field: 'name', limit: 100 },
  { key: 'designs', tab: 'Designs', item: 'Design', path: 'designs', field: 'name', limit: 100 },
  { key: 'fabric-types', tab: 'Fabrics', item: 'Fabric type', path: 'fabric-types', field: 'name', limit: 150 },
  { key: 'attributes', tab: 'Attributes', item: 'Attribute', path: 'attributes', field: 'type', limit: 50 },
  { key: 'attributes-values', tab: 'Attribute values', item: 'Attribute value', path: 'attributes/values', field: 'value', limit: 100 },
];

const controls = [{ value: 'SELECT', label: 'Dropdown' }, { value: 'RADIO', label: 'Radio buttons' }, { value: 'COLOR', label: 'Color swatches' }];
const sorting = [{ value: 'name-desc', label: 'Name Z–A' }, { value: 'recent', label: 'Newest first' }];
const usage = [{ value: 'used', label: 'In use' }, { value: 'unused', label: 'Unused' }];
const blank = { label: '', attributeId: '', display: 'SELECT', description: '' };

function CatalogSection({ section }) {
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [attributes, setAttributes] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const isAttribute = section.key === 'attributes';
  const isValue = section.key === 'attributes-values';
  const isDesign = section.key === 'designs';
  const endpoint = '/master/restricted/' + section.path;
  const list = usePagedCollection('/master/restricted/items/' + section.key, { size: 12 });

  useEffect(() => {
    if (!isValue) return undefined;
    const controller = new AbortController();
    api.get('/master/attributes', { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setAttributes(data || []);
    }).catch((requestError) => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load attribute choices.'));
    });
    return () => controller.abort();
  }, [isValue]);

  function edit(row) {
    setEditing(row.id);
    setError('');
    setForm({
      label: row[section.field],
      attributeId: row.attribute?.id || '',
      display: isAttribute ? getAttributeControl(row).toUpperCase() : 'SELECT',
      description: row.description || '',
    });
  }

  function cancel() {
    setEditing(null);
    setForm(blank);
    setError('');
  }

  async function save(event) {
    event.preventDefault();
    const label = form.label.trim();
    if (!label) return;
    if (isAttribute && ['radio', 'select', 'dropdown', 'checkbox'].includes(label.toLowerCase())) {
      setError('Use an attribute name such as Color or Size.');
      return;
    }
    const payload = { [section.field]: label };
    if (isDesign) payload.description = form.description.trim();
    if (isAttribute) payload.display = form.display;
    if (isValue) payload.attributeId = Number(form.attributeId);
    setSaving(true);
    setError('');
    try {
      if (editing) await api.put(endpoint + '/' + editing, payload);
      else await api.post(endpoint, [payload], { toast: { success: section.item + ' added.' } });
      cancel();
      list.refresh();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save this entry.'));
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (!window.confirm('Remove ' + row[section.field] + ' from the catalog?')) return;
    setSaving(true);
    setError('');
    try {
      await api.delete(endpoint + '/' + row.id);
      if (editing === row.id) cancel();
      list.refresh();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not remove this entry.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="catalog-workspace">
      <section className="dashboard-panel">
        <h2>{section.tab}</h2>
        <ListControls list={list} placeholder={'Search ' + section.tab.toLowerCase()} filters={[
          ...(isValue ? [{ name: 'attributeId', label: 'Attribute', options: attributes.map((attribute) => ({
            value: attribute.id, label: getAttributeLabel(attribute),
          })) }] : []),
          { name: 'usage', label: 'Usage', options: usage },
          { label: 'Sort by', all: 'Name A–Z', options: sorting },
        ]} />
        <ListFeedback list={list} />
        {!list.loading && !list.error && list.data.items.length > 0 && (
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead><tr><th scope="col">{section.item}</th><th scope="col">Actions</th></tr></thead>
              <tbody>{list.data.items.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row[section.field]}</strong>
                    {isAttribute && <small>{row.display}</small>}
                    {isValue && row.attribute && <small>{getAttributeLabel(row.attribute)}</small>}
                  </td>
                  <td className="table-actions">
                    <button type="button" className="quiet-button" disabled={saving} onClick={() => edit(row)}>Edit</button>
                    <button type="button" className="order-cancel-btn" disabled={saving} onClick={() => remove(row)}>Remove</button>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
        <Pagination list={list} />
      </section>

      <section className="dashboard-panel catalog-form-panel">
        <h2>{editing ? 'Edit ' : 'Add '}{section.item.toLowerCase()}</h2>
        <form className="dashboard-form" onSubmit={save}>
          <label className="form-wide">{section.field === 'value' ? 'Value' : section.item + ' name'}
            <input value={form.label} onChange={(event) => setForm({ ...form, label: event.target.value })} maxLength={section.limit} required />
          </label>
          {isValue && <label className="form-wide">Attribute
            <select value={form.attributeId} onChange={(event) => setForm({ ...form, attributeId: event.target.value })} required disabled={Boolean(editing)}>
              <option value="">Choose an attribute</option>
              {attributes.map((attribute) => <option value={attribute.id} key={attribute.id}>{getAttributeLabel(attribute)}</option>)}
            </select>
          </label>}
          {isAttribute && <label className="form-wide">Customer selection
            <select value={form.display} onChange={(event) => setForm({ ...form, display: event.target.value })}>
              {controls.map(({ value, label }) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>}
          {isDesign && <label className="form-wide">Description
            <textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} maxLength={3000} rows={4} />
          </label>}
          {error && <div className="form-error form-wide" role="alert">{error}</div>}
          <div className="form-wide form-actions">
            <button className="dashboard-primary-action" type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Add ' + section.item.toLowerCase()}</button>
            {editing && <button className="quiet-button" type="button" onClick={cancel} disabled={saving}>Cancel edit</button>}
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AdminCatalog() {
  const [current, setCurrent] = useState(sections[0]);
  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div><Link className="back-link" to="/admin"><i className="bi bi-arrow-left" /> Admin dashboard</Link>
          <h1>Catalog settings</h1>
          <p>Organize the choices customers and vendors see on product listings.</p>
        </div>
      </div>
      <nav className="workspace-tabs" aria-label="Catalog settings sections">
        {sections.map((section) => (
          <button type="button" key={section.key} aria-pressed={current.key === section.key}
            onClick={() => setCurrent(section)}>{section.tab}</button>
        ))}
      </nav>
      <CatalogSection key={current.key} section={current} />
    </div>
  );
}
