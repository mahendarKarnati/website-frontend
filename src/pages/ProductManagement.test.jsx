import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../axiosConfig';
import ProductManagement from './ProductManagement';

vi.mock('../axiosConfig', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

vi.mock('../components/ImageCropDialog', () => ({
  default: ({ files, onComplete }) => <button type="button" onClick={() => onComplete(files)}>Use cropped photos</button>,
}));

describe('ProductManagement variants', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reloads and displays a variant after it is saved', async () => {
    let savedVariants = [];
    let submittedFormData;
    api.get.mockImplementation((path) => {
      if (path === '/vendors/users/5') return Promise.resolve({ data: [{ id: 2 }] });
      if (path === '/master/categories') return Promise.resolve({ data: [] });
      if (path === '/master/designs') return Promise.resolve({ data: [] });
      if (path === '/master/fabric-types') return Promise.resolve({ data: [] });
      if (path === '/master/attributes') return Promise.resolve({ data: [
        { id: 4, type: 'WEAVE', display: 'select' },
        { id: 5, type: 'COLOR', display: 'select' },
      ] });
      if (path === '/master/attributes/4/values') return Promise.resolve({ data: [{ id: 40, value: 'Brocade' }] });
      if (path === '/master/attributes/5/values') return Promise.resolve({ data: [{ id: 50, value: '#F54927' }] });
      if (path === '/vendors/2/products') return Promise.resolve({ data: [{ id: 8, designName: 'Navaratna' }] });
      if (path === '/vendors/2/catalog-products/8/variants') return Promise.resolve({ data: savedVariants });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    api.post.mockImplementation((path, formData) => {
      submittedFormData = formData;
      savedVariants = [{ id: 41, sku: 'RED-NAV', price: 2500, stock: 3, images: [] }];
      return Promise.resolve({ data: savedVariants });
    });

    render(
      <MemoryRouter>
        <ProductManagement user={{ userId: 5 }} />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Manage variants' }));
    expect(await screen.findByLabelText('SKU')).toHaveValue('NAVARATNA-01');
    expect(screen.getByLabelText('Set variant 1 as primary')).toBeChecked();
    fireEvent.change(screen.getByLabelText('Weave'), { target: { value: '40' } });
    const colorDropdown = await screen.findByRole('button', { name: /Color for variant 1:/ });
    fireEvent.click(colorDropdown);
    const redOption = screen.getByRole('option', { name: '#F54927' });
    expect(redOption.querySelector('.color-dropdown__swatch')).toHaveStyle({ backgroundColor: 'rgb(245, 73, 39)' });
    fireEvent.click(screen.getByRole('option', { name: 'Custom color' }));
    fireEvent.change(await screen.findByLabelText('Choose custom color for variant 1'), { target: { value: '#348BCB' } });
    fireEvent.change(await screen.findByLabelText('SKU'), { target: { value: 'RED-NAV' } });
    fireEvent.change(screen.getByLabelText('Price (₹)'), { target: { value: '2500' } });
    fireEvent.change(screen.getByLabelText('Stock'), { target: { value: '3' } });
    const imageInput = screen.getByLabelText(/variant images/i);
    fireEvent.change(imageInput, {
      target: {
        files: [new File(['front'], 'front.png', { type: 'image/png' })],
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Use cropped photos' }));
    expect(screen.getByText('1 image(s) selected')).toBeInTheDocument();
    fireEvent.change(imageInput, {
      target: {
        files: [new File(['detail'], 'detail.png', { type: 'image/png' })],
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Use cropped photos' }));
    expect(screen.getByText('2 image(s) selected')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Use detail.png as primary image for variant 1'));
    expect(screen.getByLabelText('Use detail.png as primary image for variant 1')).toBeChecked();
    fireEvent.click(screen.getByRole('button', { name: /Add another variant/ }));
    expect(screen.getAllByLabelText('SKU')[1]).toHaveValue('NAVARATNA-02');
    fireEvent.click(screen.getByLabelText('Set variant 2 as primary'));
    expect(screen.getByLabelText('Set variant 1 as primary')).not.toBeChecked();
    expect(screen.getByLabelText('Set variant 2 as primary')).toBeChecked();
    fireEvent.click(screen.getByLabelText('Set variant 1 as primary'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove variant' })[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Save variants' }));

    expect(await screen.findByText('RED-NAV')).toBeInTheDocument();
    expect(screen.getByText('1 variant(s) saved.')).toBeInTheDocument();
    const variantPart = submittedFormData.get('variants');
    const variantJson = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(variantPart);
    });
    const [submittedVariant] = JSON.parse(variantJson);
    expect(submittedVariant.isPrimary).toBe(true);
    expect(submittedVariant.attributes).toContainEqual({ attributeId: 5, value: '#348BCB' });
    expect(submittedVariant.images).toEqual([{ isPrimary: false }, { isPrimary: true }]);
    expect(submittedFormData.getAll('files')).toHaveLength(2);
    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/vendors/2/catalog-products/8/variants', expect.any(Object));
    });
  }, 12000);

  it('lets vendors assign attributes to existing variants without saved mappings', async () => {
    let attributesSaved = false;
    const variant = {
      id: 41,
      sku: 'SAREE-RED-FULL',
      price: 2500,
      discountPrice: 2200,
      stock: 3,
      isPrimary: true,
      status: true,
      images: [],
      attributes: [],
    };
    const size = { id: 1, type: 'SIZE', display: 'select' };
    const color = { id: 2, type: 'COLOR', display: 'select' };
    const attributeRows = [
      { productVariant: { id: 41 }, attribute: size, attributeValue: { id: 10, value: 'Full' } },
      { productVariant: { id: 41 }, attribute: color, attributeValue: { id: 20, value: '#F54927' } },
    ];

    api.get.mockImplementation((path) => {
      if (path === '/vendors/users/5') return Promise.resolve({ data: [{ id: 2 }] });
      if (path === '/master/categories') return Promise.resolve({ data: [] });
      if (path === '/master/designs') return Promise.resolve({ data: [] });
      if (path === '/master/fabric-types') return Promise.resolve({ data: [] });
      if (path === '/master/attributes') return Promise.resolve({ data: [size, color] });
      if (path === '/master/attributes/1/values') return Promise.resolve({ data: [{ id: 10, value: 'Full' }] });
      if (path === '/master/attributes/2/values') return Promise.resolve({ data: [{ id: 20, value: '#F54927' }] });
      if (path === '/vendors/2/products') return Promise.resolve({ data: [{ id: 8, designName: 'Saree' }] });
      if (path === '/vendors/2/catalog-products/8/variants') return Promise.resolve({ data: [{
        ...variant,
        attributes: attributesSaved ? attributeRows.map(({ attribute, attributeValue }) => ({
          attributeId: attribute.id, type: attribute.type, display: attribute.display,
          attributeValueId: attributeValue.id, value: attributeValue.value,
        })) : [],
      }] });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    api.put.mockImplementation(() => {
      attributesSaved = true;
      return Promise.resolve({ data: {} });
    });

    render(
      <MemoryRouter>
        <ProductManagement user={{ userId: 5 }} />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Manage variants' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit variant' }));
    fireEvent.change(screen.getByLabelText('SKU for SAREE-RED-FULL'), {
      target: { value: 'SAREE-RED-FULL-EDITED' },
    });
    fireEvent.change(screen.getByLabelText('Price for SAREE-RED-FULL'), { target: { value: '2800' } });
    fireEvent.change(screen.getByLabelText('Offer price for SAREE-RED-FULL'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Stock for SAREE-RED-FULL'), { target: { value: '5' } });
    fireEvent.click(screen.getByLabelText('Set SAREE-RED-FULL as primary product variant'));
    fireEvent.change(screen.getByLabelText('Status for SAREE-RED-FULL'), { target: { value: 'false' } });
    fireEvent.change(screen.getByLabelText('Size for SAREE-RED-FULL'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Color for SAREE-RED-FULL: Select Color' }));
    fireEvent.click(screen.getByRole('option', { name: '#F54927' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save variant' }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/vendors/2/products/41', {
        sku: 'SAREE-RED-FULL-EDITED',
        price: 2800,
        discountPrice: null,
        clearDiscountPrice: true,
        stock: 5,
        isPrimary: false,
        status: false,
        attributes: [
          { attributeId: 1, attributeValueId: 10 },
          { attributeId: 2, attributeValueId: 20 },
        ],
      });
    });
    expect(await screen.findByText('Size: Full')).toBeInTheDocument();
    expect(screen.getByText('Color: #F54927')).toBeInTheDocument();
    expect(screen.getByText('Variant details updated.')).toBeInTheDocument();
  });

  it('lets vendors re-upload images for an existing variant', async () => {
    const variant = {
      id: 41,
      sku: 'ELEPHANT-PARROT-03',
      price: 2500,
      stock: 3,
      isPrimary: true,
      images: [],
      attributes: [],
    };
    api.get.mockImplementation((path) => {
      if (path === '/vendors/users/5') return Promise.resolve({ data: [{ id: 2 }] });
      if (path === '/master/categories' || path === '/master/designs'
        || path === '/master/fabric-types' || path === '/master/attributes') {
        return Promise.resolve({ data: [] });
      }
      if (path === '/vendors/2/products') return Promise.resolve({ data: [{ id: 8, designName: 'Elephant Parrot' }] });
      if (path === '/vendors/2/catalog-products/8/variants') return Promise.resolve({ data: [variant] });
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    api.post.mockResolvedValue({ data: [] });

    render(
      <MemoryRouter>
        <ProductManagement user={{ userId: 5 }} />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Manage variants' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Edit variant' }));
    const uploadInput = await screen.findByLabelText('Add or re-upload images for ELEPHANT-PARROT-03');
    fireEvent.change(uploadInput, {
      target: {
        files: [
          new File(['front'], 'front.png', { type: 'image/png' }),
          new File(['back'], 'back.png', { type: 'image/png' }),
        ],
      },
    });
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Use cropped photos' }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/vendors/2/product-variants/41/images',
        expect.any(FormData)
      );
    });
    const formData = api.post.mock.calls[0][1];
    expect(formData.getAll('files')).toHaveLength(2);
    expect(formData.get('primaryFileIndex')).toBe('0');
    expect(await screen.findByText('Uploaded 2 image(s). The first image is now primary.')).toBeInTheDocument();
  });
});
