import React, { useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';

function AdminVendorRegistration({ sales = false }) {
  const [form, setForm] = useState({ mobile: '', email: '', password: '', confirmPassword: '' });
  const [createdVendor, setCreatedVendor] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setCreatedVendor(null);
  };

  const submitRegistration = async (event) => {
    event.preventDefault();
    setError('');
    setCreatedVendor(null);

    const mobile = form.mobile.trim();
    const email = form.email.trim();
    if (!/^\d{10}$/.test(mobile)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await api.post('/auth/vendor-role-registration', {
        mobile,
        email,
        password: form.password,
      }, { toast: { success: 'Vendor account created.' } });
      setCreatedVendor(response.data);
      setForm({ mobile: '', email: '', password: '', confirmPassword: '' });
      event.target.reset();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not register this vendor. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          {!sales && <Link className="back-link" to="/admin"><i className="bi bi-arrow-left" /> Admin dashboard</Link>}
          <span className="eyebrow">Vendor accounts</span>
          <h1>Register a vendor</h1>
          <p>Create a vendor login account. They can set up their business profile after signing in.</p>
        </div>
      </div>

      <div className="vendor-registration-layout">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Vendor login details</h2>
              <p>The account is created with the vendor role.</p>
            </div>
          </div>

          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {createdVendor && (
            <div className="alert alert-success" role="status">
              Vendor account created successfully. Account ID: <strong>{createdVendor.id}</strong>
            </div>
          )}

          <form className="dashboard-form vendor-registration-form" onSubmit={submitRegistration}>
            <label>
              Mobile number
              <input
                autoComplete="tel"
                inputMode="numeric"
                maxLength={10}
                name="mobile"
                pattern="[0-9]{10}"
                placeholder="10-digit mobile number"
                type="tel"
                value={form.mobile}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Email address
              <input
                autoComplete="email"
                name="email"
                placeholder="vendor@example.com"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Temporary password
              <input
                autoComplete="new-password"
                minLength={8}
                name="password"
                placeholder="At least 8 characters"
                type="password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </label>

            <label>
              Confirm password
              <input
                autoComplete="new-password"
                minLength={8}
                name="confirmPassword"
                placeholder="Enter the password again"
                type="password"
                value={form.confirmPassword}
                onChange={handleChange}
                required
              />
            </label>

            <button className="dashboard-primary-action form-wide" type="submit" disabled={submitting}>
              {submitting ? 'Registering vendor...' : 'Create vendor account'}
            </button>
          </form>
        </section>

        <aside className="dashboard-panel vendor-registration-info">
          <span className="stat-icon"><i className="bi bi-person-badge" /></span>
          <h2>What happens next?</h2>
          <ol>
            <li>The account receives the vendor role.</li>
            <li>The vendor signs in using the mobile number and password.</li>
            <li>They create their business profile and then add products.</li>
          </ol>
          <p>Share the temporary password securely. The vendor will choose a new password on their first sign-in.</p>
        </aside>
      </div>
    </div>
  );
}

export default AdminVendorRegistration;
