import React, { useEffect, useRef, useState } from 'react';

const isHexColor = (value) => /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value || '');

function ColorAttributeSelect({ label, ariaLabel = label, values, extraOptions = [], value, onChange }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const options = [...values, ...extraOptions];
  const selectedValue = options.find((option) => String(option.id) === String(value));

  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  return (
    <div className="color-dropdown" ref={containerRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`${ariaLabel}: ${selectedValue?.value || `Select ${label}`}`}
        className="color-dropdown__trigger"
        type="button"
        onClick={() => setOpen((current) => !current)}
      >
        {selectedValue && isHexColor(selectedValue.value) && (
          <span aria-hidden="true" className="color-dropdown__swatch" style={{ backgroundColor: selectedValue.value }} />
        )}
        <span>{selectedValue?.value || `Select ${label}`}</span>
        <i aria-hidden="true" className="bi bi-chevron-down" />
      </button>
      {open && (
        <div aria-label={`${ariaLabel} options`} className="color-dropdown__options" role="listbox">
          {options.map((option) => (
            <button
              aria-selected={String(option.id) === String(value)}
              className="color-dropdown__option"
              key={option.id}
              role="option"
              type="button"
              onClick={() => {
                onChange(String(option.id));
                setOpen(false);
              }}
            >
              {isHexColor(option.value) && (
                <span aria-hidden="true" className="color-dropdown__swatch" style={{ backgroundColor: option.value }} />
              )}
              <span>{option.value}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default ColorAttributeSelect;
