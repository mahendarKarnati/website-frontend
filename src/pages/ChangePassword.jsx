import { useContext, useState } from 'react';
import { useNavigate } from 'react-router';
import api from '../axiosConfig';
import { accountHome, AuthContext } from '../AuthContext';
import { getApiErrorMessage } from '../apiError';

export default function ChangePassword() {
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const currentPassword = form.get('currentPassword');
    const newPassword = form.get('newPassword');
    if (newPassword !== form.get('confirmation')) {
      setError('The new passwords do not match.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/auth/password', { currentPassword, newPassword }, { toast: { success: 'Password updated.' } });
      navigate(accountHome(login(data.token)), { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not update your password.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <div className="auth-card">
          <h1>{user.passwordChangeRequired ? 'Set your password' : 'Change password'}</h1>
          {user.passwordChangeRequired && <p>Replace your temporary password to open your account.</p>}
          <form className="auth-form" onSubmit={submit}>
            <label>Current password<input type="password" className="form-control" name="currentPassword" autoComplete="current-password" required maxLength={72} /></label>
            <label>New password<input type="password" className="form-control" name="newPassword" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
            <label>Confirm new password<input type="password" className="form-control" name="confirmation" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="dashboard-primary-action" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Update password'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
