import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllEnvs());

it('uses the same-origin proxy when no backend URL is configured', async () => {
  vi.stubEnv('VITE_BACKEND_URL', '');
  const { default: api } = await import('./axiosConfig');
  const { backendUrl, productImageUrl } = await import('./backendUrl');

  expect(api.getUri({ url: '/test' })).toBe('/api/test');
  expect(backendUrl('/ws')).toBe('/ws');
  expect(productImageUrl('/uploads/12/saree.jpg')).toBe('/uploads/12/saree.jpg');
});

it('uses the configured backend for APIs, live stock, and uploaded images', async () => {
  const origin = 'https://sneha-api.onrender.com';
  vi.stubEnv('VITE_BACKEND_URL', origin + '/');
  const { default: api } = await import('./axiosConfig');
  const { backendUrl, productImageUrl } = await import('./backendUrl');

  expect(api.getUri({ url: '/test' })).toBe(origin + '/api/test');
  expect(backendUrl('/ws')).toBe(origin + '/ws');
  expect(productImageUrl('/uploads/12/saree.jpg')).toBe(origin + '/uploads/12/saree.jpg');
  expect(productImageUrl('https://images.example.com/saree.jpg')).toBe('https://images.example.com/saree.jpg');
});
