import React, { useState } from 'react';
import { productImageUrl } from '../backendUrl';

function ProductImage({
  src, alt, placeholderClassName = '', className, style, imageRef, loading = 'lazy', onLoad, onError,
}) {
  const [failedSrc, setFailedSrc] = useState('');
  const placeholder = `product-image-placeholder ${placeholderClassName}`.trim();
  const imageSrc = productImageUrl(src);

  if (!imageSrc || failedSrc === imageSrc) {
    return (
      <div className={placeholder} role="img" aria-label={alt || 'Product image unavailable'}>
        <i className="bi bi-bag-heart" />
      </div>
    );
  }

  return <img ref={imageRef} className={className} style={style} src={imageSrc} alt={alt} loading={loading}
    decoding="async" draggable={false} onLoad={onLoad} onError={() => {
      setFailedSrc(imageSrc);
      onError?.();
    }} />;
}

export default ProductImage;
