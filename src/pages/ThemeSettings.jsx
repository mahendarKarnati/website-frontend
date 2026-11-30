import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';
import { useTheme } from '../theme/ThemeContext';
import { themeGroups, themeStyle } from '../theme/theme';
import { notify } from '../toast';

export default function ThemeSettings() {
  const { setTheme } = useTheme();
  const [version, setVersion] = useState(null);
  const [draft, setDraft] = useState({});
  const [saved, setSaved] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async (signal) => {
    setError('');
    try {
      const { data } = await api.get('/theme', { signal });
      if (signal?.aborted) return;
      setVersion(data.version);
      setDraft(data.overrides);
      setSaved(data.overrides);
    } catch (requestError) {
      if (!signal?.aborted) setError(getApiErrorMessage(requestError, 'Could not load the saved theme.'));
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, []);

  const change = (setting, value) => setDraft((previous) => {
    const next = { ...previous };
    if (value === setting.defaultValue) delete next[setting.key];
    else next[setting.key] = value;
    return next;
  });

  const changed = Object.keys(draft).length !== Object.keys(saved).length
    || Object.keys(draft).some((key) => draft[key] !== saved[key]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/theme', { version, overrides: draft }, { toast: { success: 'Store theme saved.' } });
      setVersion(data.version);
      setDraft(data.overrides);
      setSaved(data.overrides);
      setTheme(data);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not save the theme.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <Link className="back-link" to="/admin"><i className="bi bi-arrow-left" /> Admin dashboard</Link>
          <h1>Store appearance</h1>
          <p>Preview your changes here. Save to apply them across the storefront and dashboards.</p>
        </div>
      </div>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {version === null ? (
        error ? <button type="button" className="quiet-button" onClick={() => load()}>Try again</button>
          : <div className="list-feedback" role="status">Loading saved theme…</div>
      ) : (
        <form onSubmit={save} className="theme-workspace">
          <div className="theme-groups">
            {themeGroups.map((group) => (
              <section className="dashboard-panel theme-group" key={group.title}>
                <h2>{group.title}</h2>
                <div className="theme-fields">
                  {group.settings.map((setting) => {
                    const current = draft[setting.key] ?? setting.defaultValue;
                    return (
                      <div className="theme-field" key={setting.key}>
                        <label htmlFor={'theme-' + setting.key}>{setting.label}</label>
                        <div>
                          <input
                            id={'theme-' + setting.key}
                            type={setting.type}
                            value={current}
                            min={setting.min}
                            max={setting.max}
                            required
                            disabled={saving}
                            onChange={(event) => change(setting, event.target.value)}
                          />
                          <small>{setting.type === 'color' ? current : setting.unit}</small>
                          <button
                            type="button"
                            className="quiet-button"
                            aria-label={'Default ' + setting.label}
                            disabled={saving || current === setting.defaultValue}
                            onClick={() => change(setting, setting.defaultValue)}
                          >
                            Default
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
          <aside className="theme-preview-panel">
            <h2>Live preview</h2>
            <div className="theme-preview" style={themeStyle(draft)}>
              <div className="theme-preview-nav">Sneha Handlooms</div>
              <div className="theme-preview-hero"><h1>Woven by hand</h1><p>Explore the handloom collection.</p></div>
              <div className="theme-preview-card">
                <h2>Everyday cotton</h2>
                <p>Soft woven fabric made for everyday use.</p>
                <span className="theme-preview-button">View collection</span>
                <small className="theme-preview-status">In stock</small>
              </div>
            </div>
            <div className="theme-preview-actions">
              <button type="submit" className="dashboard-primary-action" disabled={!changed || saving}>
                {saving ? 'Saving…' : 'Save theme'}
              </button>
              <button
                type="button"
                className="quiet-button"
                disabled={saving || !Object.keys(draft).length}
                onClick={() => { setDraft({}); notify('Defaults restored in the preview. Save to apply.'); }}
              >
                Restore all defaults
              </button>
              {error && <button type="button" className="quiet-button" disabled={saving} onClick={() => load()}>
                Reload saved values
              </button>}
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
