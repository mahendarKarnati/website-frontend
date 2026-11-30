import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';
import GoogleMapPicker from '../components/GoogleMapPicker';
import ProductImage from '../components/ProductImage';
import { useCart } from '../CartContext';
import { ListControls, Pagination } from '../components/ListControls';
import { notify } from '../toast';

const emptyAddress = {
  houseNumber: '',
  streetName: '',
  landmark: '',
  village: '',
  mandal: '',
  district: '',
  pincode: '',
};

function CartQuantityInput({ item, onUpdate }) {
  const [quantity, setQuantity] = useState(String(item.quantity));
  const maximumQuantity = Math.min(Number(item.stock), 99);

  useEffect(() => {
    setQuantity(String(item.quantity));
  }, [item.quantity]);

  const updateQuantity = (event) => {
    const value = event.target.value;
    setQuantity(value);
    if (value && Number.isInteger(Number(value))) {
      onUpdate(item.productVariantId, value);
    }
  };

  return (
    <input
      aria-label={`Quantity for ${item.productName}`}
      type="number"
      min="1"
      max={maximumQuantity}
      value={quantity}
      onChange={updateQuantity}
      onBlur={() => {
        if (!Number.isInteger(Number(quantity)) || Number(quantity) < 1
          || Number(quantity) > maximumQuantity) {
          setQuantity(String(item.quantity));
        }
      }}
    />
  );
}

function Cart() {
  const navigate = useNavigate();
  const { items, itemCount, updateQuantity, removeItem, clearCart } = useCart();
  const [address, setAddress] = useState(emptyAddress);
  const [location, setLocation] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [query, setQuery] = useState({ search: '', filter: '', page: 0 });
  const checkoutAttempt = useRef(null);
  const visibleItems = items.filter((item) => (
    (!query.filter || item.categoryName === query.filter)
    && [item.productName, item.sku].some((label) => String(label || '').toLowerCase().includes(query.search.trim().toLowerCase()))
  ));
  const pageSize = 8;
  const totalPages = Math.ceil(visibleItems.length / pageSize);
  const page = Math.min(query.page, Math.max(0, totalPages - 1));
  const cartList = {
    query,
    data: { page, totalPages, totalItems: visibleItems.length },
    setField: (field, value) => setQuery((current) => ({ ...current, [field]: value, page: 0 })),
    setPage: (next) => setQuery((current) => ({ ...current, page: next })),
  };
  const categories = [...new Set(items.map((item) => item.categoryName).filter(Boolean))]
    .map((name) => ({ value: name, label: name }));
  const [error, setError] = useState('');
  const total = items.reduce(
    (amount, item) => amount + Number(item.unitPrice || 0) * Number(item.quantity || 0),
    0
  );

  const updateAddress = (event) => {
    const { name, value } = event.target;
    setAddress((currentAddress) => ({ ...currentAddress, [name]: value }));
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    setError('');
    if (!location) {
      setError('Select your delivery location on the map before placing the order.');
      return;
    }

    if (placingOrder) return;
    const payload = {
        ...address,
        latitude: location.latitude,
        longitude: location.longitude,
        items: items.map((item) => ({
          productVariantId: item.productVariantId,
          quantity: Number(item.quantity),
        })),
    };
    const fingerprint = JSON.stringify(payload);
    if (checkoutAttempt.current?.fingerprint !== fingerprint) {
      checkoutAttempt.current = { fingerprint, key: crypto.randomUUID() };
    }
    setPlacingOrder(true);
    try {
      await api.post('/orders', { ...payload, checkoutKey: checkoutAttempt.current.key }, {
        toast: { success: 'Order placed.' },
      });
      checkoutAttempt.current = null;
      clearCart();
      navigate('/orders');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to place your order.'));
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="container cart-page">
      <div className="section-header cart-page__heading">
        <div>
          <span className="eyebrow">Your selection</span>
          <h1>Shopping cart</h1>
          <p>{itemCount} item{itemCount === 1 ? '' : 's'} ready for checkout</p>
        </div>
        <Link className="catalog-detail-btn" to="/products">Continue shopping</Link>
      </div>

      {error && <div className="alert alert-danger" role="alert">{error}</div>}

      {!items.length ? (
        <div className="dashboard-panel dashboard-empty cart-empty">
          <i className="bi bi-bag" />
          <strong>Your cart is empty</strong>
          <Link to="/products">Browse the collection</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-label="Cart items">
            <ListControls list={cartList} placeholder="Search items in your cart"
              filters={[{ label: 'Category', options: categories }]} />
            {!visibleItems.length && <p className="list-feedback">No cart items match your search.</p>}
            {visibleItems.slice(page * pageSize, (page + 1) * pageSize).map((item) => (
              <article className="cart-item" key={item.productVariantId}>
                <ProductImage
                  src={item.imageUrl}
                  alt={`${item.productName} product`}
                  placeholderClassName="cart-item__placeholder"
                />
                <div className="cart-item__details">
                  <span className="eyebrow">{item.categoryName || 'Handloom collection'}</span>
                  <h2>{item.productName}</h2>
                  <p>SKU: {item.sku}</p>
                  {!!item.attributes?.length && (
                    <p>{item.attributes.map((attribute) => `${attribute.label}: ${attribute.value}`).join(' · ')}</p>
                  )}
                  <strong>{'\u20B9'}{Number(item.unitPrice || 0).toLocaleString('en-IN')}</strong>
                </div>
                <div className="cart-item__actions">
                  <label>
                    Quantity
                    <CartQuantityInput item={item} onUpdate={updateQuantity} />
                  </label>
                  <button type="button" className="cart-remove" onClick={() => { removeItem(item.productVariantId); notify('Item removed from your cart.'); }}>
                    Remove
                  </button>
                </div>
              </article>
            ))}

            <Pagination list={cartList} />
            <section className="dashboard-panel cart-checkout">
              <h2>Delivery address</h2>
              <p>Enter your address and pin the delivery location on Google Maps.</p>
              <form onSubmit={placeOrder}>
                <div className="cart-address-grid">
                  {[
                    ['houseNumber', 'House number'],
                    ['streetName', 'Street name'],
                    ['landmark', 'Landmark'],
                    ['village', 'Village'],
                    ['mandal', 'Mandal'],
                    ['district', 'District'],
                  ].map(([name, label]) => (
                    <label key={name}>
                      {label}
                      <input name={name} value={address[name]} onChange={updateAddress} required maxLength={120} />
                    </label>
                  ))}
                  <label>
                    Pincode
                    <input
                      name="pincode"
                      value={address.pincode}
                      onChange={updateAddress}
                      required
                      inputMode="numeric"
                      pattern="[1-9][0-9]{5}"
                      maxLength={6}
                      title="Enter a valid 6-digit Indian pincode."
                    />
                  </label>
                </div>
                <GoogleMapPicker location={location} onChange={setLocation} />
                <div className="cart-checkout__footer">
                  <strong>Order total: {'\u20B9'}{total.toLocaleString('en-IN')}</strong>
                  <button className="dashboard-primary-action" type="submit" disabled={placingOrder}>
                    {placingOrder ? 'Placing order...' : 'Place order'}
                  </button>
                </div>
              </form>
            </section>
          </section>

          <aside className="dashboard-panel cart-summary">
            <h2>Order summary</h2>
            <div><span>Items ({itemCount})</span><strong>{'\u20B9'}{total.toLocaleString('en-IN')}</strong></div>
            <div><span>Delivery</span><strong>To be confirmed</strong></div>
            <hr />
            <div className="cart-summary__total"><span>Total</span><strong>{'\u20B9'}{total.toLocaleString('en-IN')}</strong></div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Cart;
