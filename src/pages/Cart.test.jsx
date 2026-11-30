import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider } from '../CartContext';
import api from '../axiosConfig';
import Cart from './Cart';

vi.mock('../axiosConfig', () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock('../components/GoogleMapPicker', () => ({
  default: ({ onChange }) => (
    <button
      type="button"
      onClick={() => onChange({ latitude: 17.385, longitude: 78.4867 })}
    >
      Select delivery location
    </button>
  ),
}));

const cartItem = {
  productVariantId: 11,
  productName: 'Navaratna',
  categoryName: 'Saree',
  sku: 'RED-S',
  unitPrice: 100,
  stock: 3,
  imageUrl: '/red.jpg',
  attributes: [{ label: 'Color', value: 'Red' }],
  quantity: 1,
};

describe('Cart checkout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    window.localStorage.setItem('sneha-handlooms-cart:customer-1', JSON.stringify([cartItem]));
    api.post.mockResolvedValue({ data: [] });
  });

  it('submits cart items with structured address and the selected map pin', async () => {
    render(
      <MemoryRouter initialEntries={['/cart']}>
        <CartProvider userId="customer-1">
          <Routes>
            <Route path="/cart" element={<Cart />} />
            <Route path="/orders" element={<h1>My orders</h1>} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    const addressValues = {
      'House number': '10-2',
      'Street name': 'Loom Street',
      Landmark: 'Temple',
      Village: 'Weaverpet',
      Mandal: 'Central',
      District: 'Hyderabad',
      Pincode: '500001',
    };
    Object.entries(addressValues).forEach(([label, value]) => {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Select delivery location' }));
    fireEvent.click(screen.getByRole('button', { name: 'Place order' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/orders', {
        houseNumber: '10-2',
        streetName: 'Loom Street',
        landmark: 'Temple',
        village: 'Weaverpet',
        mandal: 'Central',
        district: 'Hyderabad',
        pincode: '500001',
        latitude: 17.385,
        longitude: 78.4867,
        checkoutKey: expect.any(String),
        items: [{ productVariantId: 11, quantity: 1 }],
      }, expect.objectContaining({ toast: expect.any(Object) }));
    });
    expect(await screen.findByRole('heading', { name: 'My orders' })).toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem('sneha-handlooms-cart:customer-1'))).toEqual([]);
  });

  it('requires a selected map pin before placing an order', async () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/cart']}>
        <CartProvider userId="customer-1">
          <Routes><Route path="/cart" element={<Cart />} /></Routes>
        </CartProvider>
      </MemoryRouter>
    );

    fireEvent.submit(container.querySelector('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Select your delivery location on the map before placing the order.'
    );
    expect(api.post).not.toHaveBeenCalled();
  });
});
