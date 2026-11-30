import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../axiosConfig';
import AdminCatalog from './AdminCatalog';

vi.mock('../axiosConfig', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const size = { id: 1, type: 'SIZE', display: 'SELECT' };

describe('Admin catalog management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((path) => {
      if (path.startsWith('/master/restricted/items/')) {
        return Promise.resolve({ data: { items: [], page: 0, totalItems: 0, totalPages: 0 } });
      }
      if (path === '/master/attributes') return Promise.resolve({ data: [size] });
      return Promise.reject(new Error('Unexpected request: ' + path));
    });
    api.post.mockResolvedValue({ data: [] });
  });

  function openSection(name) {
    render(<MemoryRouter><AdminCatalog /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name, exact: true }));
  }

  it('creates an attribute with its customer selection control', async () => {
    openSection('Attributes');
    fireEvent.change(screen.getByLabelText('Attribute name'), { target: { value: 'Size' } });
    fireEvent.change(screen.getByLabelText('Customer selection'), { target: { value: 'RADIO' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add attribute' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/master/restricted/attributes',
      [{ type: 'Size', display: 'RADIO' }], expect.any(Object)));
  });

  it('adds a value to an existing attribute', async () => {
    openSection('Attribute values');
    await screen.findAllByRole('option', { name: 'Size' });
    const field = screen.getAllByLabelText('Attribute').find((node) => node.required);
    fireEvent.change(field, { target: { value: '1' } });
    fireEvent.change(screen.getByLabelText('Value'), { target: { value: 'Full' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add attribute value' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/master/restricted/attributes/values',
      [{ attributeId: 1, value: 'Full' }], expect.any(Object)));
  });
});
