export const CROP_WIDTH = 1200;
export const CROP_HEIGHT = 1500;
export const ACCEPTED_IMAGES = 'image/jpeg,image/png,image/webp';
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export function cropBounds(width, height, zoom, horizontal, vertical) {
  const ratio = CROP_WIDTH / CROP_HEIGHT;
  const cropWidth = Math.min(width, height * ratio) / zoom;
  const cropHeight = cropWidth / ratio;
  return {
    x: (width - cropWidth) * horizontal / 100,
    y: (height - cropHeight) * vertical / 100,
    width: cropWidth,
    height: cropHeight,
  };
}

export function drawCrop(canvas, image, options) {
  const { zoom, horizontal, vertical } = options;
  const box = cropBounds(image.naturalWidth, image.naturalHeight, zoom, horizontal, vertical);
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, box.x, box.y, box.width, box.height, 0, 0, canvas.width, canvas.height);
}

export function saveCrop(image, options, filename) {
  const canvas = document.createElement('canvas');
  canvas.width = CROP_WIDTH;
  canvas.height = CROP_HEIGHT;
  drawCrop(canvas, image, options);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not save the crop.'));
        return;
      }
      const name = filename.replace(/\.[^.]+$/, '');
      resolve(new File([blob], name + '.jpg', { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.93);
  });
}
