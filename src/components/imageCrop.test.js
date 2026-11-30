import { afterEach, describe, expect, it, vi } from 'vitest';
import { cropBounds, saveCrop } from './imageCrop';

describe('product image cropping', () => {
  afterEach(() => vi.restoreAllMocks());

  it('keeps the 4:5 frame inside landscape and portrait originals', () => {
    expect(cropBounds(2400, 1500, 1, 50, 50)).toEqual({ x: 600, y: 0, width: 1200, height: 1500 });
    expect(cropBounds(1200, 2100, 2, 100, 100)).toEqual({ x: 600, y: 1350, width: 600, height: 750 });
  });

  it('exports a JPEG with the configured dimensions', async () => {
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage, fillRect: vi.fn() });
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (callback, type) {
      expect([this.width, this.height]).toEqual([1200, 1500]);
      callback(new Blob(['photo'], { type }));
    });
    const image = { naturalWidth: 2400, naturalHeight: 1500 };
    const file = await saveCrop(image, { zoom: 1, horizontal: 50, vertical: 50 }, 'sample.png');
    expect(file.name).toBe('sample.jpg');
    expect(file.type).toBe('image/jpeg');
    expect(drawImage).toHaveBeenCalledWith(image, 600, 0, 1200, 1500, 0, 0, 1200, 1500);
  });
});
