import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api from './axiosConfig';
import { getApiErrorMessage } from './apiError';

function Register() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    mobile: '',
    email: '',
    password: '',
  });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError('');
  };

  const submitForm = async (event) => {
    event.preventDefault();

    if (!form.email.trim()) {
      setError('Email is required.');
      return;
    }

    if (!form.mobile.trim()) {
      setError('Mobile number is required.');
      return;
    }

    if (!/^\d{10}$/.test(form.mobile.trim())) {
      setError('Mobile number should be 10 digits only.');
      return;
    }

    if (form.password.trim().length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    try {
      setSubmitting(true);
      await api.post('/auth/register', { ...form, email: form.email.trim(), mobile: form.mobile.trim() }, {
        toast: { success: 'Customer account created. You can sign in now.' },
      });
      navigate('/login');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to register right now. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-card register-card">
          <div className="auth-text-block">
            <span className="eyebrow">New here?</span>
            <h1>Create your account</h1>
            <p>Start your handloom shopping journey with premium fabrics and authentic craftsmanship.</p>
          </div>

          <form onSubmit={submitForm} className="auth-form">
            <div className="form-group">
              <label htmlFor="mobile">Mobile number</label>
              <input
                id="mobile"
                type="tel"
                name="mobile"
                placeholder="10-digit mobile"
                value={form.mobile}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                name="password"
                placeholder="Choose a password"
                value={form.password}
                onChange={handleChange}
              />
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="btn btn-primary w-100" type="submit" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Register'}
            </button>

            <p className="helper-text">
              Already a member? <Link to="/login">Log in</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Register;
