import React, { useState } from 'react';

function ProductImage({
  src, alt, placeholderClassName = '', className, style, imageRef, loading = 'lazy', onLoad, onError,
}) {
  const [failedSrc, setFailedSrc] = useState('');
  const placeholder = `product-image-placeholder ${placeholderClassName}`.trim();

  if (!src || failedSrc === src) {
    return (
      <div className={placeholder} role="img" aria-label={alt || 'Product image unavailable'}>
        <i className="bi bi-bag-heart" />
      </div>
    );
  }

  return <img ref={imageRef} className={className} style={style} src={src} alt={alt} loading={loading}
    decoding="async" draggable={false} onLoad={onLoad} onError={() => {
      setFailedSrc(src);
      onError?.();
    }} />;
}

export default ProductImage;
