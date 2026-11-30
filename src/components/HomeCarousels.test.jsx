import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import Home from '../Home';
import { collectionBanners, handloomFilms } from '../homeMedia';

function renderHome(reducedMotion = false) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: reducedMotion }));
  return render(<MemoryRouter><Home /></MemoryRouter>);
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('rotates five banners and offers pause, direct selection, and wraparound navigation', () => {
  vi.useFakeTimers();
  renderHome();

  const banners = screen.getByRole('region', { name: 'Featured collections' });
  const indicators = within(banners).getAllByRole('button', { name: /^Show banner/ });
  expect(indicators).toHaveLength(5);
  expect(within(banners).getByRole('heading', { level: 1 })).toHaveTextContent(collectionBanners[0].title);
  act(() => vi.advanceTimersByTime(7600));
  expect(indicators[1]).toHaveAttribute('aria-current', 'true');

  fireEvent.click(within(banners).getByRole('button', { name: 'Pause banner rotation' }));
  act(() => vi.advanceTimersByTime(15200));
  expect(indicators[1]).toHaveAttribute('aria-current', 'true');

  fireEvent.click(indicators[4]);
  expect(within(banners).getByRole('img')).toHaveAttribute('alt', collectionBanners[4].alt);
  fireEvent.click(within(banners).getByRole('button', { name: 'Next banner' }));
  expect(indicators[0]).toHaveAttribute('aria-current', 'true');
  expect(within(banners).getByRole('link', { name: 'Explore collections' })).toHaveAttribute('href', '/products');
});

it('leaves banner rotation off when reduced motion is enabled', () => {
  vi.useFakeTimers();
  renderHome(true);
  act(() => vi.advanceTimersByTime(16000));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(collectionBanners[0].title);
  expect(screen.queryByRole('button', { name: /banner rotation/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Next banner' }));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(collectionBanners[1].title);
});

it('switches among four films while keeping only the selected video in the player', () => {
  const { container } = renderHome();
  const videos = screen.getByRole('region', { name: 'Handloom in motion' });
  const choices = within(within(videos).getByRole('group', { name: 'Choose a video' })).getAllByRole('button');
  expect(choices).toHaveLength(4);
  expect(container.querySelector('video')).toHaveAttribute('preload', 'none');
  fireEvent.click(within(videos).getByRole('button', { name: 'Previous video' }));
  expect(choices[3]).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('video')).toHaveAttribute('src', '/media/home/' + handloomFilms[3].file + '.mp4');
  fireEvent.click(choices[2]);
  expect(choices[2]).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelectorAll('video')).toHaveLength(1);
  expect(container.querySelector('video')).toHaveAttribute('src', '/media/home/' + handloomFilms[2].file + '.mp4');
});
