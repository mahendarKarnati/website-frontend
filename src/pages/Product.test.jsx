import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Product from './Product';
import { AuthContext } from '../AuthContext';
import { CartProvider } from '../CartContext';
import api from '../axiosConfig';

vi.mock('../axiosConfig', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const product = {
  id: 7,
  categoryName: 'Saree',
  fabricType: 'Silk',
  designName: 'Navaratna',
  basePrice: 100,
  isActive: true,
  primaryVariantId: 12,
};

const variants = [
  { id: 11, sku: 'RED-S', price: 100, stock: 2, status: true, isPrimary: false, images: [{ id: 1, imageUrl: '/red.jpg', isPrimary: true }] },
  { id: 12, sku: 'BLUE-M', price: 120, stock: 4, status: true, isPrimary: true, images: [
    { id: 2, imageUrl: '/blue.jpg', isPrimary: true },
    { id: 3, imageUrl: '/blue-detail.jpg', isPrimary: false },
  ] },
];

const suggestedProduct = {
  id: 8,
  categoryName: 'Saree',
  fabricType: 'Cotton',
  designName: 'Suggested design',
  basePrice: 75,
  displayPrice: 70,
  isActive: true,
};

const variantAttributes = [
  { productVariant: { id: 11 }, attribute: { id: 1, type: 'RADIO', display: 'Color' }, attributeValue: { id: 101, value: '#F54927' } },
  { productVariant: { id: 11 }, attribute: { id: 2, type: 'SIZE', display: 'RADIO' }, attributeValue: { id: 201, value: 'Small' } },
  { productVariant: { id: 12 }, attribute: { id: 1, type: 'RADIO', display: 'Color' }, attributeValue: { id: 102, value: '#123ABC' } },
  { productVariant: { id: 12 }, attribute: { id: 2, type: 'SIZE', display: 'RADIO' }, attributeValue: { id: 202, value: 'Medium' } },
  { productVariant: { id: 11 }, attribute: { id: 3, type: 'WEAVE', display: 'select' }, attributeValue: { id: 301, value: 'Brocade' } },
  { productVariant: { id: 12 }, attribute: { id: 3, type: 'WEAVE', display: 'select' }, attributeValue: { id: 302, value: 'Plain' } },
];

describe('Product variant selection', () => {
  const renderProduct = () => render(
    <MemoryRouter initialEntries={['/product/7']}>
      <AuthContext.Provider value={{ user: { role: 'user' } }}>
        <CartProvider userId="test-user">
          <Routes><Route path="/product/:id" element={<Product />} /></Routes>
        </CartProvider>
      </AuthContext.Provider>
    </MemoryRouter>
  );

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    api.get.mockImplementation((path) => {
      if (path === '/customers/products') return Promise.resolve({ data: [product, suggestedProduct] });
      if (path === '/customers/products/' + product.id) return Promise.resolve({ data: product });
      if (path.endsWith('/variants')) return Promise.resolve({ data: variants });
      if (path.endsWith('/variants/attributes')) return Promise.resolve({ data: variantAttributes });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    api.post.mockResolvedValue({ data: {} });
  });

  it('starts on the primary variant, updates dependent options, and adds the selected variant to cart', async () => {
    renderProduct();

    const colorDropdown = await screen.findByRole('button', { name: 'Color: #123ABC' });
    expect(screen.getByRole('heading', { name: 'Choose options' })).toBeInTheDocument();
    expect(colorDropdown.querySelector('.color-dropdown__swatch')).toHaveStyle({ backgroundColor: 'rgb(18, 58, 188)' });
    expect(screen.getByText('SKU: BLUE-M')).toBeInTheDocument();
    expect(screen.getByAltText('Navaratna variant')).toHaveAttribute('src', '/blue.jpg');
    expect(screen.getByRole('link', { name: suggestedProduct.designName })).toHaveAttribute('href', '/product/8');
    fireEvent.click(colorDropdown);
    const redOption = screen.getByRole('option', { name: '#F54927' });
    expect(redOption.querySelector('.color-dropdown__swatch')).toHaveStyle({ backgroundColor: 'rgb(245, 73, 39)' });
    fireEvent.click(redOption);

    expect(screen.getByRole('radio', { name: 'Small' })).toBeChecked();
    expect(screen.getByLabelText('Weave')).toHaveValue('301');
    expect(screen.getByText('SKU: RED-S')).toBeInTheDocument();
    expect(screen.getByText('2 available')).toBeInTheDocument();
    expect(screen.getByText('₹100')).toBeInTheDocument();
    expect(screen.getByAltText('Navaratna variant')).toHaveAttribute('src', '/red.jpg');
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add to cart' }));

    await waitFor(() => {
      const savedCart = JSON.parse(window.localStorage.getItem('sneha-handlooms-cart:test-user'));
      expect(savedCart).toEqual([
        expect.objectContaining({ productVariantId: 11, quantity: 2, sku: 'RED-S' }),
      ]);
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('does not show a SKU selector when no variant attributes are available', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/customers/products') return Promise.resolve({ data: [product, suggestedProduct] });
      if (path === '/customers/products/' + product.id) return Promise.resolve({ data: product });
      if (path.endsWith('/variants/attributes')) return Promise.reject(new Error('Network Error'));
      if (path.endsWith('/variants')) return Promise.resolve({ data: variants });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });

    renderProduct();

    expect(await screen.findByText('Variant options have not been configured yet. Please check back soon.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Variant')).not.toBeInTheDocument();
    expect(screen.getByText('SKU: BLUE-M')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Something went wrong. Please try again.');
  });

  it('shows a product-image placeholder when the selected image cannot load', async () => {
    renderProduct();

    const image = await screen.findByAltText('Navaratna variant');
    fireEvent.error(image);

    expect(screen.getByRole('img', { name: 'Navaratna variant' })).toHaveClass('product-image-placeholder');
    expect(screen.queryByAltText('Navaratna variant')).not.toBeInTheDocument();
  });

  it('replaces failed variant thumbnails with placeholders', async () => {
    renderProduct();

    const thumbnails = await screen.findAllByRole('button', { name: /View photo/ });
    thumbnails.forEach((thumbnail) => fireEvent.error(thumbnail.querySelector('img')));

    thumbnails.forEach((thumbnail) => {
      expect(within(thumbnail).getByRole('img', { name: 'Product image unavailable' })).toBeInTheDocument();
    });
    expect(document.querySelectorAll('.variant-image-thumbnails img')).toHaveLength(0);
  });

  it('uses the product base price when the primary variant has no price', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/customers/products') return Promise.resolve({ data: [product, suggestedProduct] });
      if (path === '/customers/products/' + product.id) return Promise.resolve({ data: product });
      if (path.endsWith('/variants')) {
        return Promise.resolve({ data: variants.map((variant) => (
          variant.id === 12 ? { ...variant, price: null } : variant
        )) });
      }
      if (path.endsWith('/variants/attributes')) return Promise.resolve({ data: variantAttributes });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });

    renderProduct();

    expect(await screen.findByText('SKU: BLUE-M')).toBeInTheDocument();
    expect(screen.getByText('₹100')).toBeInTheDocument();
  });

  it('shows out of stock and hides add-to-cart controls when the selected variant has no stock', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/customers/products') return Promise.resolve({ data: [product, suggestedProduct] });
      if (path === '/customers/products/' + product.id) return Promise.resolve({ data: product });
      if (path.endsWith('/variants')) {
        return Promise.resolve({
          data: variants.map((variant) => (
            variant.id === 12 ? { ...variant, stock: 0 } : variant
          )),
        });
      }
      if (path.endsWith('/variants/attributes')) return Promise.resolve({ data: variantAttributes });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });

    renderProduct();

    expect(await screen.findByText('SKU: BLUE-M')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Out of stock');
    expect(screen.queryByRole('button', { name: 'Add to cart' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Quantity')).not.toBeInTheDocument();
  });

  it('shows and applies attributes included with the variants when the attribute lookup is empty', async () => {
    api.get.mockImplementation((path) => {
      if (path === '/customers/products') return Promise.resolve({ data: [product, suggestedProduct] });
      if (path === '/customers/products/' + product.id) return Promise.resolve({ data: product });
      if (path.endsWith('/variants')) {
        return Promise.resolve({
          data: variants.map((variant) => ({
            ...variant,
            attributes: variantAttributes
              .filter((row) => row.productVariant.id === variant.id)
              .map((row) => ({
                attributeId: row.attribute.id,
                type: row.attribute.type,
                display: row.attribute.display,
                attributeValueId: row.attributeValue.id,
                value: row.attributeValue.value,
              })),
          })),
        });
      }
      if (path.endsWith('/variants/attributes')) return Promise.resolve({ data: [] });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });

    renderProduct();

    const colorDropdown = await screen.findByRole('button', { name: 'Color: #123ABC' });
    expect(screen.getByRole('radio', { name: 'Medium' })).toBeChecked();
    fireEvent.click(colorDropdown);
    fireEvent.click(screen.getByRole('option', { name: '#F54927' }));
    expect(screen.getByText('SKU: RED-S')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Small' })).toBeChecked();
  });
});
