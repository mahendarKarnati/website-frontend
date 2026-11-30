import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ProductGallery from './ProductGallery';

const photos = [{ id: 1, imageUrl: '/main.jpg' }, { id: 2, imageUrl: '/detail.jpg' }];

function gallery(index = 0, onSelect = vi.fn()) {
  return <ProductGallery src={photos[index].imageUrl} alt="Silk saree" images={photos} onSelect={onSelect} />;
}

function movePointer(element, properties) {
  const event = new Event('pointermove', { bubbles: true });
  fireEvent(element, Object.assign(event, properties));
}

describe('Product photo gallery', () => {
  it('zooms the selected image, resets it, and starts each photo at its original scale', () => {
    const selectPhoto = vi.fn();
    const { rerender } = render(gallery(0, selectPhoto));
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' });
    const zoomOut = screen.getByRole('button', { name: 'Zoom out' });
    const reset = screen.getByRole('button', { name: 'Reset zoom' });
    const image = screen.getByRole('img', { name: 'Silk saree' });

    expect(zoomIn).toBeDisabled();
    fireEvent.load(image);
    expect(zoomOut).toBeDisabled();
    for (let step = 0; step < 4; step++) fireEvent.click(zoomIn);

    expect(zoomIn).toBeDisabled();
    expect(screen.getByText('300%')).toBeInTheDocument();
    expect(image).toHaveStyle({ transform: 'translate(0px, 0px) scale(3)' });
    fireEvent.click(zoomOut);
    expect(screen.getByText('250%')).toBeInTheDocument();
    fireEvent.click(reset);
    expect(screen.getByText('100%')).toBeInTheDocument();

    fireEvent.click(zoomIn);
    fireEvent.click(screen.getByRole('button', { name: 'View photo 2 of 2' }));
    expect(selectPhoto).toHaveBeenCalledWith('/detail.jpg');
    rerender(gallery(1, selectPhoto));
    expect(screen.getByText('100%')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View photo 2 of 2' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('tracks mouse motion over the displayed photo with a circular magnifier', () => {
    const { container } = render(gallery());
    const image = screen.getByRole('img', { name: 'Silk saree' });
    const stage = screen.getByRole('group', { name: /Product photo/ });
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 300, height: 375 });
    vi.spyOn(image, 'getBoundingClientRect').mockReturnValue({ left: 30, top: 25, width: 240, height: 325 });
    fireEvent.load(image);

    movePointer(stage, { pointerType: 'touch', clientX: 130, clientY: 100 });
    expect(container.querySelector('.gallery-lens')).toBeNull();
    movePointer(stage, { pointerType: 'mouse', clientX: 20, clientY: 25 });
    expect(container.querySelector('.gallery-lens')).toBeNull();
    movePointer(stage, { pointerType: 'mouse', clientX: 130, clientY: 100 });
    const lens = container.querySelector('.gallery-lens');
    expect(lens).toHaveStyle({ left: '130px', top: '100px', width: '120px', height: '120px' });
    expect(lens.querySelector('img')).toHaveStyle({ width: '480px', left: '-140px', top: '-90px' });
    fireEvent.pointerLeave(stage);
    expect(container.querySelector('.gallery-lens')).toBeNull();
  });

  it('keeps zoom disabled when the image fails to load', () => {
    render(gallery());
    fireEvent.error(screen.getByRole('img', { name: 'Silk saree' }));
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    expect(screen.getByRole('img', { name: 'Silk saree' })).toHaveClass('detail-placeholder');
  });
});
