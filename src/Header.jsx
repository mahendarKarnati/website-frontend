import { useContext } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { accountHome, AuthContext } from './AuthContext';
import { useCart } from './CartContext';
import { notify } from './toast';

export default function Header() {
  const { user, logout } = useContext(AuthContext);
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const role = String(user?.role || '').toLowerCase();

  const handleLogout = () => {
    logout();
    navigate('/login');
    notify('Signed out.');
  };

  return (
    <header className="topbar">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="nav-shell">
        <Link className="brand" to={user?.passwordChangeRequired ? '/account/password' : '/home'}>
          <span className="brand-mark" aria-hidden="true"><i className="bi bi-grid-3x3-gap-fill" /></span>
          <span>Sneha <strong>Handlooms</strong></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          {!user?.passwordChangeRequired && <NavLink className="nav-link" to="/products">Collections</NavLink>}
          {role === 'user' && !user.passwordChangeRequired && <>
            <NavLink className="nav-link" to="/cart"><i className="bi bi-bag" aria-hidden="true" /> Cart{itemCount ? ' (' + itemCount + ')' : ''}</NavLink>
            <NavLink className="nav-link" to="/orders">My orders</NavLink>
          </>}
          {user && !user.passwordChangeRequired && <>
            {['admin', 'vendor', 'marketing_sales'].includes(role) && (
              <NavLink className="nav-link" to={accountHome(user)}>{role === 'marketing_sales' ? 'Register vendor' : 'Dashboard'}</NavLink>
            )}
            <NavLink className="nav-link" to="/account/password" aria-label="Change password"><i className="bi bi-person-circle" aria-hidden="true" /></NavLink>
          </>}
          {user ? <button className="nav-button" type="button" onClick={handleLogout}>Sign out</button> : <>
            <NavLink className="nav-link" to="/login">Sign in</NavLink>
            <NavLink className="nav-link primary-link" to="/register">Create account</NavLink>
          </>}
        </nav>
      </div>
    </header>
  );
}
