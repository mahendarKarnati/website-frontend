import { useEffect, useRef, useState } from 'react';
import { CROP_HEIGHT, CROP_WIDTH, drawCrop, saveCrop } from './imageCrop';

const centered = { zoom: 1, horizontal: 50, vertical: 50 };
const clamp = (value) => Math.min(100, Math.max(0, value));

export default function ImageCropDialog({ files, onComplete, onCancel }) {
  const [index, setIndex] = useState(0);
  const [crops, setCrops] = useState([]);
  const [position, setPosition] = useState(centered);
  const [image, setImage] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialog = useRef(null);
  const canvas = useRef(null);
  const drag = useRef(null);
  const file = files[index];

  useEffect(() => {
    const element = dialog.current;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
    return () => { if (element.open && typeof element.close === 'function') element.close(); };
  }, []);

  useEffect(() => {
    setError('');
    setImage(null);
    setPosition(centered);
    let active = true;
    const url = URL.createObjectURL(file);
    const photo = new Image();
    photo.onload = () => { if (active) setImage(photo); };
    photo.onerror = () => { if (active) setError('Could not open this photo. Choose a JPEG, PNG, or WebP image.'); };
    photo.src = url;
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    if (image && canvas.current) drawCrop(canvas.current, image, position);
  }, [image, position]);

  function next(confirmed) {
    if (index + 1 === files.length) onComplete(confirmed);
    else {
      setCrops(confirmed);
      setIndex(index + 1);
    }
  }

  async function confirm() {
    if (!image || saving) return;
    setSaving(true);
    try {
      const crop = await saveCrop(image, position, file.name);
      next([...crops, crop]);
    } catch {
      setError('Could not create the cropped photo. Try again.');
    } finally {
      setSaving(false);
    }
  }

  function startDrag(event) {
    if (!image) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    drag.current = { x: event.clientX, y: event.clientY, width: bounds.width, height: bounds.height, position };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const start = drag.current;
    if (!start) return;
    setPosition({
      ...start.position,
      horizontal: clamp(start.position.horizontal - (event.clientX - start.x) * 100 / start.width),
      vertical: clamp(start.position.vertical - (event.clientY - start.y) * 100 / start.height),
    });
  }

  return (
    <dialog ref={dialog} className="crop-dialog" aria-labelledby="crop-title"
      onCancel={(event) => { event.preventDefault(); if (!saving) onCancel(); }}>
      <div className="crop-dialog__heading">
        <div><h2 id="crop-title">Crop product photo</h2><p>Photo {index + 1} of {files.length} · {CROP_WIDTH} × {CROP_HEIGHT} px</p></div>
        <button type="button" className="quiet-button" onClick={onCancel} disabled={saving} aria-label="Close crop editor">×</button>
      </div>
      <div className="crop-dialog__body">
        <div className="crop-viewport">
          {image && <canvas ref={canvas} width={240} height={300} aria-label="Cropped photo preview"
            onPointerDown={startDrag} onPointerMove={moveDrag}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />}
          {!image && !error && <span role="status">Loading photo…</span>}
        </div>
        <div className="crop-controls">
          <strong>{file.name}</strong>
          <p>Drag the image or use the sliders to position it inside the frame.</p>
          {[
            ['zoom', 'Zoom', 1, 3, 0.05],
            ['horizontal', 'Horizontal position', 0, 100, 1],
            ['vertical', 'Vertical position', 0, 100, 1],
          ].map(([key, label, min, max, step]) => (
            <label key={key}>{label}
              <input type="range" min={min} max={max} step={step} value={position[key]} disabled={!image || saving}
                onChange={(event) => setPosition({ ...position, [key]: Number(event.target.value) })} />
            </label>
          ))}
          <button type="button" className="quiet-button" disabled={!image || saving} onClick={() => setPosition(centered)}>Center and reset zoom</button>
          {error && <div role="alert" className="form-error">{error}</div>}
        </div>
      </div>
      <div className="crop-dialog__actions">
        <button type="button" className="quiet-button" disabled={saving} onClick={() => next(crops)}>Skip photo</button>
        <button type="button" className="dashboard-primary-action" disabled={saving || !image} onClick={confirm}>
          {saving ? 'Cropping…' : 'Use cropped photo'}
        </button>
      </div>
    </dialog>
  );
}
