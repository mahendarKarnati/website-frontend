import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api from './axiosConfig';
import { accountHome, AuthContext } from './AuthContext';
import { getApiErrorMessage } from './apiError';

function LoginPage() {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [form, setForm] = useState({ mobile: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const onSubmitForm = async (event) => {
    event.preventDefault();
    setError('');

    if (!/^\d{10}$/.test(form.mobile.trim()) || !form.password.trim()) {
      setError('Enter your 10-digit mobile number and password.');
      return;
    }

    try {
      setSubmitting(true);
      const response = await api.post('/auth/login', {
        mobile: form.mobile.trim(),
        password: form.password,
      }, { toast: { success: 'Signed in.' } });

      const token = response.data?.token;
      if (!token) {
        throw new Error('Authentication token not received from the server.');
      }

      navigate(accountHome(login(token)), { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Login failed. Please check your mobile number and password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-card login-card">
          <div className="auth-text-block">
            <span className="eyebrow">Welcome back</span>
            <h1>Login to your account</h1>
            <p>Shop premium handloom fabrics, curated for gifting, home décor, and every-day elegance.</p>
          </div>

          <form onSubmit={onSubmitForm} className="auth-form">
            <div className="form-group">
              <label htmlFor="mobile">Mobile number</label>
              <input
                id="mobile"
                type="tel"
                autoComplete="username"
                inputMode="numeric"
                maxLength={10}
                name="mobile"
                placeholder="Enter your mobile"
                value={form.mobile}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                maxLength={72}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
              />
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="btn btn-primary w-100" type="submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Login'}
            </button>

            <p className="helper-text">
              Don&apos;t have an account? <Link to="/register">Create one</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
