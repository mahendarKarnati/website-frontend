import { useRef, useState } from 'react';
import { productImageUrl } from '../backendUrl';
import ProductImage from './ProductImage';

const ZOOM_LEVELS = [1, 1.5, 2, 2.5, 3];
const CENTER = { x: 0, y: 0 };
const LENS_SIZE = 120;
const LENS_SCALE = 2;

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function magnifierPosition(frame, photo, clientX, clientY) {
  const photoX = clientX - photo.left;
  const photoY = clientY - photo.top;
  if (photoX < 0 || photoY < 0 || photoX >= photo.width || photoY >= photo.height) return null;

  const size = Math.min(LENS_SIZE, frame.width, frame.height);
  const radius = size / 2;
  return {
    x: clamp(clientX - frame.left, radius, frame.width - radius),
    y: clamp(clientY - frame.top, radius, frame.height - radius),
    size,
    width: photo.width * LENS_SCALE,
    height: photo.height * LENS_SCALE,
    imageLeft: radius - photoX * LENS_SCALE,
    imageTop: radius - photoY * LENS_SCALE,
  };
}

function ZoomablePhoto({ src, alt }) {
  const [ready, setReady] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(0);
  const [pan, setPan] = useState(CENTER);
  const [lens, setLens] = useState(null);
  const frameRef = useRef(null);
  const imageRef = useRef(null);
  const drag = useRef(null);
  const zoom = ZOOM_LEVELS[zoomIndex];

  function resetView() {
    setPan(CENTER);
    setLens(null);
    drag.current = null;
  }

  function changeZoom(direction) {
    resetView();
    setZoomIndex((current) => clamp(current + direction, 0, ZOOM_LEVELS.length - 1));
  }

  function resetZoom() {
    resetView();
    setZoomIndex(0);
  }

  function panTo(x, y) {
    const photo = imageRef.current;
    const frame = frameRef.current;
    if (!photo || !frame) return;
    const maxX = Math.max(0, (photo.offsetWidth * zoom - frame.clientWidth) / 2);
    const maxY = Math.max(0, (photo.offsetHeight * zoom - frame.clientHeight) / 2);
    setPan({ x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) });
  }

  function startDrag(event) {
    if (!ready || zoom === 1 || event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX - pan.x, y: event.clientY - pan.y };
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setLens(null);
  }

  function movePointer(event) {
    if (!ready || !imageRef.current) return;
    if (drag.current && drag.current.id === event.pointerId) {
      panTo(event.clientX - drag.current.x, event.clientY - drag.current.y);
      return;
    }
    if (event.pointerType === 'touch') return;
    setLens(magnifierPosition(event.currentTarget.getBoundingClientRect(),
      imageRef.current.getBoundingClientRect(), event.clientX, event.clientY));
  }

  function stopDrag(event) {
    if (drag.current?.id === event.pointerId) drag.current = null;
  }

  function panWithKeys(event) {
    if (zoom === 1) return;
    const step = 35;
    const direction = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
    if (!direction) return;
    event.preventDefault();
    setLens(null);
    panTo(pan.x + direction[0], pan.y + direction[1]);
  }

  return (
    <>
      <div className={'gallery-stage' + (zoom > 1 ? ' gallery-stage--zoomed' : '')}
        ref={frameRef}
        role="group"
        aria-label="Product photo. Use the arrow keys to move around when zoomed."
        tabIndex={zoom > 1 ? 0 : undefined}
        onPointerDown={startDrag}
        onPointerMove={movePointer}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
        onPointerLeave={() => setLens(null)}
        onKeyDown={panWithKeys}>
        <ProductImage src={src} alt={alt} placeholderClassName="detail-placeholder" className="gallery-stage__image"
          loading="eager" imageRef={imageRef} onLoad={() => setReady(true)}
          onError={() => { setReady(false); resetZoom(); }}
          style={{ transform: 'translate(' + pan.x + 'px, ' + pan.y + 'px) scale(' + zoom + ')' }} />
        {lens && (
          <div className="gallery-lens" aria-hidden="true" style={{
            left: lens.x, top: lens.y, width: lens.size, height: lens.size,
          }}>
            <img src={productImageUrl(src)} alt="" draggable={false} style={{
              width: lens.width, height: lens.height, left: lens.imageLeft, top: lens.imageTop,
            }} />
          </div>
        )}
      </div>
      <div className="gallery-zoom">
        <div className="gallery-zoom__controls" role="group" aria-label="Photo zoom controls">
          <button type="button" aria-label="Zoom out" title="Zoom out" disabled={!ready || zoomIndex === 0}
            onClick={() => changeZoom(-1)}><i className="bi bi-dash-lg" aria-hidden="true" /></button>
          <span className="gallery-zoom__level" aria-label="Image zoom level" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <button type="button" aria-label="Zoom in" title="Zoom in" disabled={!ready || zoomIndex === ZOOM_LEVELS.length - 1}
            onClick={() => changeZoom(1)}><i className="bi bi-plus-lg" aria-hidden="true" /></button>
        </div>
        <button type="button" className="gallery-zoom__reset" disabled={!ready || zoomIndex === 0}
          aria-label="Reset zoom" onClick={resetZoom}><i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Reset</button>
      </div>
      {ready && <p className="gallery-zoom__hint">Hover over the photo to magnify.</p>}
    </>
  );
}

export default function ProductGallery({ src, alt, images, onSelect }) {
  return (
    <section className="detail-gallery" aria-label="Product images">
      <div className="detail-gallery__view">
        <ZoomablePhoto key={src || 'placeholder'} src={src} alt={alt} />
        {images.length > 1 && (
          <div className="variant-image-thumbnails" role="group" aria-label="Choose a product photo">
            {images.map((image, index) => (
              <button type="button" key={image.id ?? index}
                className={image.imageUrl === src ? 'selected' : ''}
                aria-label={'View photo ' + (index + 1) + ' of ' + images.length}
                aria-pressed={image.imageUrl === src}
                onClick={() => onSelect(image.imageUrl)}>
                <ProductImage src={image.imageUrl} alt="" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
