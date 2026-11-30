import React, { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import api from '../axiosConfig';
import { AuthContext } from '../AuthContext';
import { getApiErrorMessage } from '../apiError';
import { backendUrl } from '../backendUrl';
import { useCart } from '../CartContext';
import { normalizePage } from '../collections';
import { notify } from '../toast';
import ColorAttributeSelect from '../components/ColorAttributeSelect';
import CatalogTile from '../components/CatalogTile';
import ProductGallery from '../components/ProductGallery';
import {
  buildVariantAttributeCatalog,
  getAttributeControl,
  isColorAttribute,
  variantMatchesAttributeSelection,
} from '../variantAttributes';

function Product() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const { addItem } = useCart();
  const isCustomer = String(user?.role || '').toLowerCase() === 'user';
  const [product, setProduct] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [variants, setVariants] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [variantAttributeValues, setVariantAttributeValues] = useState({});
  const [selectedAttributes, setSelectedAttributes] = useState({});
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedImage, setSelectedImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attributeLoadError, setAttributeLoadError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cartNotice, setCartNotice] = useState('');
  const [cartNoticeType, setCartNoticeType] = useState('success');
  const [liveStock, setLiveStock] = useState({});

  useEffect(() => {
    if (!selectedVariantId) return undefined;
    const client = new Client({
      webSocketFactory: () => new SockJS(backendUrl('/ws')),
      reconnectDelay: 3000,
      debug: () => {},
    });
    client.onConnect = () => {
      client.subscribe(`/topic/variant-stock/${selectedVariantId}`, (message) => {
        try {
          const { variantId, stock } = JSON.parse(message.body);
          if (String(variantId) === String(selectedVariantId) && Number.isInteger(stock) && stock >= 0) {
            setLiveStock((current) => ({ ...current, [variantId]: stock }));
          }
        } catch { /* Ignore invalid stock messages. */ }
      });
    };
    client.activate();
    return () => { void client.deactivate(); };
  }, [selectedVariantId]);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const path = '/customers/products/' + id;
    const loadProduct = async () => {
      try {
        setLoading(true);
        setError('');
        const [productResponse, variantsResponse] = await Promise.all([
          api.get(path, options), api.get(path + '/variants', options),
        ]);
        const [suggestions, attributeResult] = await Promise.allSettled([
          api.get('/customers/products', { ...options, params: { page: 0, size: 5 } }),
          api.get(path + '/variants/attributes', options),
        ]);
        if (controller.signal.aborted) return;
        const matchedProduct = productResponse.data;
        setCatalog(normalizePage(suggestions.value?.data).items);
        setLiveStock({});
        setCartNotice('');
        setQuantity(1);
        const loadedVariants = variantsResponse.data || [];
        let loadedAttributes = attributeResult.value?.data || [];
        setAttributeLoadError(attributeResult.status === 'rejected'
          ? getApiErrorMessage(attributeResult.reason, 'Some variant options could not be loaded.') : '');
        if (!loadedAttributes.length) {
          loadedAttributes = loadedVariants.flatMap((variant) => (
            (variant.attributes || []).map((attribute) => ({
              productVariant: { id: variant.id },
              attribute: {
                id: attribute.attributeId,
                type: attribute.type,
                display: attribute.display,
              },
              attributeValue: {
                id: attribute.attributeValueId,
                value: attribute.value,
              },
            }))
          ));
        }
        const { attributes: dimensions, valuesByVariant: productAttributes } =
          buildVariantAttributeCatalog(loadedAttributes);

        setProduct(matchedProduct || null);
        setVariants(loadedVariants);
        setAttributes(dimensions);
        setVariantAttributeValues(productAttributes);
        const primaryVariant = loadedVariants.find((variant) => (
          String(variant.id) === String(matchedProduct?.primaryVariantId)
        )) || loadedVariants.find((variant) => variant.images?.some((image) => image.isPrimary));
        const initialVariant = primaryVariant || loadedVariants[0];
        setSelectedVariantId(initialVariant?.id || null);
        setSelectedAttributes(productAttributes[initialVariant?.id] || {});
        setSelectedImage(initialVariant?.images?.find((image) => image.isPrimary)?.imageUrl || initialVariant?.images?.[0]?.imageUrl || '');
      } catch (requestError) {
        if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Unable to load product details.'));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    if (id) loadProduct();
    return () => controller.abort();
  }, [id]);

  const selectedVariant = useMemo(() => {
    if (!attributes.length) {
      return variants.find((variant) => variant.id === selectedVariantId) || variants[0] || null;
    }

    const matchesSelection = (variant) => variantMatchesAttributeSelection(
      variant,
      attributes,
      selectedAttributes,
      variantAttributeValues
    );
    const explicitlySelected = variants.find((variant) => variant.id === selectedVariantId);
    if (explicitlySelected && matchesSelection(explicitlySelected)) return explicitlySelected;
    return variants.find(matchesSelection) || null;
  }, [attributes, selectedAttributes, selectedVariantId, variantAttributeValues, variants]);
  const availableStock = Number(liveStock[selectedVariant?.id] ?? selectedVariant?.stock ?? 0);
  const regularPrice = Number(selectedVariant?.price ?? product?.basePrice ?? 0);
  const offerPrice = Number(selectedVariant?.discountPrice || 0);
  const unitPrice = offerPrice > 0 && offerPrice < regularPrice ? offerPrice : regularPrice;

  const suggestedProducts = useMemo(() => {
    const suggestions = catalog.filter((item) => String(item.id) !== String(id) && item.isActive);
    for (let index = suggestions.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [suggestions[index], suggestions[randomIndex]] = [suggestions[randomIndex], suggestions[index]];
    }
    return suggestions.slice(0, 4);
  }, [catalog, id]);

  const variantAttributes = useMemo(() => {
    const map = {};
    attributes.forEach((attribute) => {
      const value = selectedVariant && selectedAttributes[attribute.id];
      if (value) map[attribute.id] = value;
    });
    return map;
  }, [attributes, selectedAttributes, selectedVariant]);

  const variantImages = selectedVariant?.images || [];
  const displayedImage = variantImages.find((image) => image.imageUrl === selectedImage)?.imageUrl
    || variantImages.find((image) => image.isPrimary)?.imageUrl
    || variantImages[0]?.imageUrl
    || product?.thumbnail;

  const selectAttribute = (attributeId, valueId) => {
    const compatibleVariants = variants.filter((variant) => (
      String(variantAttributeValues[variant.id]?.[attributeId]?.valueId) === String(valueId)
    ));
    const matchingVariant = compatibleVariants.find((variant) => attributes.every((attribute) => (
      String(attribute.id) === String(attributeId)
      || !selectedAttributes[attribute.id]?.valueId
      || String(selectedAttributes[attribute.id].valueId) === String(variantAttributeValues[variant.id]?.[attribute.id]?.valueId)
    ))) || compatibleVariants[0];
    const nextSelection = matchingVariant
      ? variantAttributeValues[matchingVariant.id]
      : {
        ...selectedAttributes,
        [attributeId]: {
          valueId,
          value: attributes.find((attribute) => String(attribute.id) === String(attributeId))
            ?.values.find((value) => String(value.id) === String(valueId))?.value,
          label: attributes.find((attribute) => String(attribute.id) === String(attributeId))?.label,
        },
      };
    setSelectedAttributes(nextSelection);
    setCartNotice('');

    setSelectedVariantId(matchingVariant?.id || null);
    setSelectedImage(matchingVariant?.images?.find((image) => image.isPrimary)?.imageUrl || matchingVariant?.images?.[0]?.imageUrl || '');
    setQuantity(1);
  };

  const addSelectedToCart = () => {
    if (!selectedVariant) return;
    const result = addItem({
      productVariantId: selectedVariant.id,
      productName: product.designName || 'Handloom product',
      categoryName: product.categoryName || '',
      sku: selectedVariant.sku,
      unitPrice,
      stock: availableStock,
      imageUrl: displayedImage,
      attributes: Object.values(variantAttributes)
        .filter((attribute) => attribute.label && attribute.value)
        .map((attribute) => ({ label: attribute.label, value: attribute.value })),
    }, Number(quantity));
    setCartNoticeType(result.success ? 'success' : 'error');
    notify(result.success ? 'Added to your cart.' : result.message, result.success ? 'success' : 'error');
    setCartNotice(result.success
      ? 'Added to your cart.'
      : result.message || 'Unable to add this variant to your cart.');
  };

  if (loading) {
    return <div className="empty-state"><span>Loading product details...</span></div>;
  }

  if (error) {
    return <div className="container py-4"><div className="alert alert-danger">{error}</div></div>;
  }

  if (!product) {
    return (
      <div className="container py-4">
        <div className="empty-state"><span>Product not found.</span></div>
      </div>
    );
  }

  return (
    <div className="container py-4 product-detail-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link to="/products"><i className="bi bi-arrow-left" aria-hidden="true" /> Collections</Link>
        {product.categoryName && <><span aria-hidden="true">/</span><span>{product.categoryName}</span></>}
      </nav>

      <div className="product-detail-hero">
        <ProductGallery
          src={displayedImage}
          alt={(product.designName || 'Product') + ' variant'}
          images={variantImages}
          onSelect={setSelectedImage}
        />

        <article className="detail-copy">
          {product.fabricType && <div className="detail-fabric">{product.fabricType}</div>}
          <h1>{product.designName || 'Handloom product'}</h1>
          <div className="detail-price">
            <strong>{'₹' + unitPrice.toLocaleString('en-IN')}</strong>
            {unitPrice < regularPrice && <del aria-label={'Regular price ₹' + regularPrice.toLocaleString('en-IN')}>
              {'₹' + regularPrice.toLocaleString('en-IN')}
            </del>}
          </div>
          {product.description && <p className="detail-description">{product.description}</p>}

          {attributeLoadError && <p className="variant-load-warning" role="status">{attributeLoadError}</p>}

          {attributes.length > 0 ? (
            <div className="variant-options">
              <h2 className="variant-options-title">Choose options</h2>
              {attributes.map((attribute) => (
                isColorAttribute(attribute) ? (
                  <label className="variant-option" key={attribute.id}>
                    {attribute.label}
                    <ColorAttributeSelect
                      label={attribute.label}
                      values={attribute.values}
                      value={variantAttributes[attribute.id]?.valueId || ''}
                      onChange={(valueId) => selectAttribute(attribute.id, valueId)}
                    />
                  </label>
                ) : getAttributeControl(attribute) === 'radio' ? (
                    <fieldset className="variant-option variant-option-radio" key={attribute.id}>
                      <legend>{attribute.label}</legend>
                      <div className="variant-radio-options">
                        {attribute.values.map((value) => {
                          const isSelected = String(variantAttributes[attribute.id]?.valueId || '') === String(value.id);
                          return (
                            <label className={isSelected ? 'selected' : ''} key={value.id}>
                              <input
                                type="radio"
                                name={`product-attribute-${attribute.id}`}
                                value={value.id}
                                checked={isSelected}
                                onChange={() => selectAttribute(attribute.id, value.id)}
                              />
                              {value.value}
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                ) : (
                  <label className="variant-option" key={attribute.id}>
                    {attribute.label}
                    <select
                      aria-label={attribute.label}
                      value={variantAttributes[attribute.id]?.valueId || ''}
                      onChange={(event) => selectAttribute(attribute.id, event.target.value)}
                    >
                      {attribute.values.map((value) => (
                        <option key={value.id} value={value.id}>{value.value}</option>
                      ))}
                    </select>
                  </label>
                )
              ))}
            </div>
          ) : variants.length ? (
            <p className="no-variant-match">
              Variant options have not been configured yet. Please check back soon.
            </p>
          ) : <p className="no-variant-match">No variants are available for this product yet.</p>}

          {selectedVariant && (
            <div className="selected-variant-summary" aria-live="polite">
              <span>SKU: {selectedVariant.sku}</span>
              <span className={availableStock > 0 ? 'detail-stock' : 'detail-stock detail-stock--empty'}
                role={availableStock > 0 ? undefined : 'status'}>
                {availableStock > 0 ? availableStock + ' available' : 'Out of stock'}
              </span>
            </div>
          )}

          {isCustomer && selectedVariant && availableStock > 0 && (
            <div className="detail-purchase">
              <div className="detail-purchase__controls">
                <label>
                  Quantity
                  <input type="number" min="1" max={Math.min(availableStock, 99)} value={quantity}
                    onChange={(event) => setQuantity(event.target.value)} required />
                </label>
                <button className="dashboard-primary-action" type="button" onClick={addSelectedToCart}
                  disabled={!selectedVariant.status || !Number.isInteger(Number(quantity))
                    || Number(quantity) < 1 || Number(quantity) > Math.min(availableStock, 99)}>
                  <i className="bi bi-bag-plus" aria-hidden="true" /> Add to cart
                </button>
              </div>
              {cartNotice && (
                <div className={'detail-cart-notice detail-cart-notice--' + cartNoticeType} role="status">
                  <span>{cartNotice}</span>
                  {cartNoticeType === 'success' && <Link to="/cart">View cart <i className="bi bi-arrow-right" aria-hidden="true" /></Link>}
                </div>
              )}
            </div>
          )}
        </article>
      </div>

      {!!suggestedProducts.length && (
        <section className="detail-section suggested-products" aria-labelledby="suggested-products-title">
          <h2 id="suggested-products-title">You may also like</h2>
          <div className="catalog-tiles">
            {suggestedProducts.map((item) => <CatalogTile product={item} heading="h3" key={item.id} />)}
          </div>
        </section>
      )}
    </div>
  );
}

export default Product;
