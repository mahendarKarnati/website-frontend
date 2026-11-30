import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import api from '../axiosConfig';
import { getApiErrorMessage } from '../apiError';
import ColorAttributeSelect from '../components/ColorAttributeSelect';
import ProductImage from '../components/ProductImage';
import ImageCropDialog from '../components/ImageCropDialog';
import { ACCEPTED_IMAGES, MAX_IMAGE_BYTES } from '../components/imageCrop';
import { usePagedCollection } from '../collections';
import { ListControls, ListFeedback, Pagination } from '../components/ListControls';
import { notify } from '../toast';
import {
  getAttributeControl,
  getAttributeLabel,
  getUniqueAttributes,
  isColorAttribute,
} from '../variantAttributes';

const CUSTOM_COLOR_VALUE = '__custom_color__';

const emptyProduct = () => ({
  categoryId: '',
  fabricTypeId: '',
  designId: '',
  basePrice: '',
  description: '',
});

const createVariant = (product, sequence, isPrimary = false) => {
  const designSku = (product?.designName || 'VARIANT')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 20) || 'VARIANT';

  return {
    sku: `${designSku}-${String(sequence).padStart(2, '0')}`,
    price: '',
    discountPrice: '',
    stock: '',
    attributeValues: {},
    customColors: {},
    images: [],
    primaryImageIndex: 0,
    isPrimary,
  };
};

const buildAttributePayload = (attributeValues, customColors) => [
  ...Object.entries(attributeValues)
    .filter(([, valueId]) => valueId && valueId !== CUSTOM_COLOR_VALUE)
    .map(([attributeId, attributeValueId]) => ({
      attributeId: Number(attributeId),
      attributeValueId: Number(attributeValueId),
    })),
  ...Object.entries(customColors)
    .filter(([attributeId]) => attributeValues[attributeId] === CUSTOM_COLOR_VALUE)
    .map(([attributeId, value]) => ({
      attributeId: Number(attributeId),
      value: value.toUpperCase(),
    })),
];

const productFilters = [{ label: 'Status', options: [
  { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' },
] }];
const variantFilters = [{ label: 'Status or stock', options: [
  ...productFilters[0].options, { value: 'available', label: 'In stock' }, { value: 'sold-out', label: 'Sold out' },
] }];

function withAttributeLabels(variant) {
  const attributeLabels = [];
  const attributeValues = {};
  for (const entry of variant.attributes || []) {
    const label = getAttributeLabel(entry);
    if (!label || !entry.value) continue;
    attributeLabels.push(label + ': ' + entry.value);
    attributeValues[entry.attributeId] = { valueId: entry.attributeValueId, value: entry.value };
  }
  return { ...variant, attributeLabels, attributeValues };
}

function ProductManagement({ user }) {
  const [business, setBusiness] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [crop, setCrop] = useState(null);
  const [categories, setCategories] = useState([]);
  const [designs, setDesigns] = useState([]);
  const [fabrics, setFabrics] = useState([]);
  const [attributes, setAttributes] = useState([]);
  const [attributeOptions, setAttributeOptions] = useState({});
  const [productForm, setProductForm] = useState(emptyProduct);
  const [variantsForm, setVariantsForm] = useState([createVariant(null, 1)]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [editingVariantId, setEditingVariantId] = useState(null);
  const [editingVariantForm, setEditingVariantForm] = useState(null);
  const [editingAttributeValues, setEditingAttributeValues] = useState({});
  const [editingCustomColors, setEditingCustomColors] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingVariants, setSavingVariants] = useState(false);
  const [savingVariantEdit, setSavingVariantEdit] = useState(false);
  const [uploadingImagesVariantId, setUploadingImagesVariantId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const productList = usePagedCollection(business ? '/vendors/' + business.id + '/products' : null);
  const variantList = usePagedCollection(business && selectedProduct
    ? '/vendors/' + business.id + '/catalog-products/' + selectedProduct.id + '/variants' : null, { size: 10 });
  const products = productList.data.items;
  const existingVariants = useMemo(() => variantList.data.items.map(withAttributeLabels), [variantList.data.items]);

  function cropSelection(event, slots, onComplete) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    input.value = '';
    if (!files.length) return;
    if (files.length > slots) {
      notify('There is room for ' + Math.max(0, slots) + ' more photos for this variant.', 'error');
      return;
    }
    if (files.some((file) => !ACCEPTED_IMAGES.split(',').includes(file.type) || file.size > MAX_IMAGE_BYTES)) {
      notify('Choose JPEG, PNG, or WebP photos up to 10 MB each.', 'error');
      return;
    }
    setCrop({ files, onComplete });
  }

  function refreshCatalog() {
    productList.refresh();
    variantList.refresh();
  }

  const loadPageData = async () => {
    try {
      setLoading(true);
      const [businessResponse, categoriesResponse, designsResponse, fabricsResponse, attributesResponse] = await Promise.all([
        api.get(`/vendors/users/${user.userId}`),
        api.get('/master/categories'),
        api.get('/master/designs'),
        api.get('/master/fabric-types'),
        api.get('/master/attributes'),
      ]);

      const currentBusiness = businessResponse.data?.[0] || null;
      setBusinesses(businessResponse.data || []);
      setBusiness(currentBusiness);
      setCategories(categoriesResponse.data || []);
      setDesigns(designsResponse.data || []);
      setFabrics(fabricsResponse.data || []);

      const availableAttributes = attributesResponse.data || [];
      const options = await Promise.all(availableAttributes.map(async (attribute) => {
        const response = await api.get(`/master/attributes/${attribute.id}/values`);
        return [attribute.id, response.data || []];
      }));
      const optionsByAttribute = Object.fromEntries(options);
      setAttributeOptions(optionsByAttribute);
      setAttributes(getUniqueAttributes(availableAttributes).filter((attribute) => (
        isColorAttribute(attribute) || (optionsByAttribute[attribute.id] || []).length > 0
      )));

    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load product management data.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPageData();
  }, [user.userId]);

  const updateProductField = (event) => {
    const { name, value, files } = event.target;
    setProductForm((current) => ({ ...current, [name]: files ? files[0] : value }));
    setError('');
    setSuccess('');
  };

  const createProduct = async (event) => {
    event.preventDefault();
    if (!business) {
      setError('Create a business profile before adding products.');
      return;
    }

    setError('');
    setSuccess('');
    try {
      setSavingProduct(true);
      const data = new FormData();
      data.append('product', new Blob([JSON.stringify({
        categoryId: Number(productForm.categoryId),
        fabricTypeId: Number(productForm.fabricTypeId),
        designId: Number(productForm.designId),
        basePrice: Number(productForm.basePrice),
        description: productForm.description,
      })], { type: 'application/json' }));

      const response = await api.post(`/vendors/${business.id}/products`, data);
      setProductForm(emptyProduct());
      event.target.reset();
      setSelectedProduct(response.data);
      setVariantsForm([createVariant(response.data, 1, true)]);
      setSuccess('Product created. Add one or more variants below.');
      productList.refresh();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create this product.'));
    } finally {
      setSavingProduct(false);
    }
  };

  const selectProduct = (product) => {
    setError('');
    setSuccess('');
    setEditingVariantId(null);
    setEditingVariantForm(null);
    setSelectedProduct(product);
    variantList.setField('search', '');
    variantList.setField('filter', '');
    setVariantsForm([createVariant(product, 1, !product.primaryVariantId)]);
  };

  const changeBusiness = (id) => {
    setSelectedProduct(null);
    setEditingVariantId(null);
    setBusiness(businesses.find((item) => String(item.id) === id));
    productList.setField('search', '');
    productList.setField('filter', '');
  };

  const updateVariantField = (index, name, value) => {
    setVariantsForm((current) => current.map((variant, variantIndex) => (
      variantIndex === index ? { ...variant, [name]: value } : variant
    )));
    setError('');
    setSuccess('');
  };

  const appendVariantImages = (index, files) => {
    if (!files.length) return;
    setVariantsForm((current) => current.map((variant, variantIndex) => (
      variantIndex === index
        ? { ...variant, images: [...variant.images, ...files] }
        : variant
    )));
    setError('');
    setSuccess('');
  };

  const removeVariantImage = (index, imageIndex) => {
    setVariantsForm((current) => current.map((variant, variantIndex) => {
      if (variantIndex !== index) return variant;
      const images = variant.images.filter((_, currentImageIndex) => currentImageIndex !== imageIndex);
      const primaryImageIndex = variant.primaryImageIndex === imageIndex
        ? 0
        : variant.primaryImageIndex > imageIndex
          ? variant.primaryImageIndex - 1
          : variant.primaryImageIndex;
      return { ...variant, images, primaryImageIndex };
    }));
    setError('');
    setSuccess('');
    notify('Photo removed from this draft.');
  };

  const updateVariantAttribute = (index, attributeId, attributeValueId) => {
    setVariantsForm((current) => current.map((variant, variantIndex) => (
      variantIndex === index
        ? {
          ...variant,
          attributeValues: { ...variant.attributeValues, [attributeId]: attributeValueId },
          customColors: Object.fromEntries(
            Object.entries(variant.customColors).filter(([id]) => id !== String(attributeId))
          ),
        }
        : variant
    )));
    setError('');
  };

  const updateColorChoice = (index, attributeId, value) => {
    if (value !== CUSTOM_COLOR_VALUE) {
      updateVariantAttribute(index, attributeId, value);
      return;
    }

    setVariantsForm((current) => current.map((variant, variantIndex) => (
      variantIndex === index
        ? {
          ...variant,
          attributeValues: { ...variant.attributeValues, [attributeId]: CUSTOM_COLOR_VALUE },
          customColors: {
            ...variant.customColors,
            [attributeId]: variant.customColors[attributeId] || '#000000',
          },
        }
        : variant
    )));
    setError('');
  };

  const updateCustomColor = (index, attributeId, color) => {
    setVariantsForm((current) => current.map((variant, variantIndex) => (
      variantIndex === index
        ? { ...variant, customColors: { ...variant.customColors, [attributeId]: color } }
        : variant
    )));
    setError('');
  };

  const editVariant = (variant) => {
    setEditingVariantId(variant.id);
    setEditingVariantForm({
      sku: variant.sku || '',
      price: variant.price ?? '',
      discountPrice: variant.discountPrice ?? '',
      stock: variant.stock ?? '',
      isPrimary: Boolean(variant.isPrimary),
      status: variant.status !== false,
    });
    setEditingAttributeValues(Object.fromEntries(
      Object.entries(variant.attributeValues || {}).map(([attributeId, entry]) => (
        [attributeId, String(entry.valueId)]
      ))
    ));
    setEditingCustomColors({});
    setError('');
    setSuccess('');
  };

  const updateEditingVariantField = (name, value) => {
    setEditingVariantForm((current) => ({ ...current, [name]: value }));
    setError('');
    setSuccess('');
  };

  const updateEditingAttribute = (attributeId, value) => {
    setEditingAttributeValues((current) => ({ ...current, [attributeId]: value }));
    setEditingCustomColors((current) => {
      const next = { ...current };
      delete next[attributeId];
      return next;
    });
  };

  const updateEditingColorChoice = (attributeId, value) => {
    if (value !== CUSTOM_COLOR_VALUE) {
      updateEditingAttribute(attributeId, value);
      return;
    }

    setEditingAttributeValues((current) => ({ ...current, [attributeId]: CUSTOM_COLOR_VALUE }));
    setEditingCustomColors((current) => ({
      ...current,
      [attributeId]: current[attributeId] || '#000000',
    }));
  };

  const saveVariant = async (event, variantId) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    const missingAttribute = attributes.find((attribute) => !editingAttributeValues[attribute.id]);
    if (missingAttribute) {
      setError(`Select ${getAttributeLabel(missingAttribute)} before saving.`);
      return;
    }

    try {
      setSavingVariantEdit(true);
      await api.put(`/vendors/${business.id}/products/${variantId}`, {
        sku: editingVariantForm.sku.trim(),
        price: Number(editingVariantForm.price),
        discountPrice: editingVariantForm.discountPrice === ''
          ? null
          : Number(editingVariantForm.discountPrice),
        clearDiscountPrice: editingVariantForm.discountPrice === '',
        stock: Number(editingVariantForm.stock),
        isPrimary: Boolean(editingVariantForm.isPrimary),
        status: Boolean(editingVariantForm.status),
        attributes: buildAttributePayload(editingAttributeValues, editingCustomColors),
      });
      refreshCatalog();
      setEditingVariantId(null);
      setEditingVariantForm(null);
      setSuccess('Variant details updated.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this variant.'));
    } finally {
      setSavingVariantEdit(false);
    }
  };

  const deleteVariant = async (variantId) => {
    if (!window.confirm('Delete this product variant?')) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/vendors/${business.id}/product-variants/${variantId}`);
      refreshCatalog();
      setSuccess('Product variant deleted.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to delete this product variant.'));
    }
  };

  const uploadVariantImages = async (variantId, selectedFiles) => {
    const files = Array.from(selectedFiles || []);
    if (!files.length) return;
    setError('');
    setSuccess('');
    const data = new FormData();
    files.forEach((file) => data.append('files', file));
    data.append('primaryFileIndex', '0');
    try {
      setUploadingImagesVariantId(variantId);
      await api.post(`/vendors/${business.id}/product-variants/${variantId}/images`, data);
      refreshCatalog();
      setSuccess(`Uploaded ${files.length} image(s). The first image is now primary.`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to upload variant images.'));
    } finally {
      setUploadingImagesVariantId(null);
    }
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete ${product.designName || 'this product'} and all its variants?`)) return;
    setError('');
    setSuccess('');
    try {
      await api.delete(`/vendors/${business.id}/catalog-products/${product.id}`);
      productList.refresh();
      if (selectedProduct?.id === product.id) {
        setSelectedProduct(null);
      }
      setSuccess('Product and its variants deleted.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to delete this product.'));
    }
  };

  async function removeUploadedPhoto(variantId, imageId) {
    if (!window.confirm('Remove this product photo?')) return;
    setError('');
    try {
      await api.delete('/vendors/' + business.id + '/product-variants/' + variantId + '/images/' + imageId);
      refreshCatalog();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to remove this photo.'));
    }
  }

  async function togglePublication(product) {
    setError('');
    try {
      await api.put('/vendors/' + business.id + '/catalog-products/' + product.id, { isActive: !product.isActive });
      productList.refresh();
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update this product.'));
    }
  }

  const addVariants = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (variantsForm.some((variant) => variant.images.length === 0)) {
      setError('Add at least one image to every variant before saving.');
      return;
    }
    const missingAttribute = attributes.find((attribute) => (
      variantsForm.some((variant) => !variant.attributeValues[attribute.id])
    ));
    if (missingAttribute) {
      setError(`Select ${getAttributeLabel(missingAttribute)} for every variant before saving.`);
      return;
    }

    try {
      setSavingVariants(true);
      const data = new FormData();
      const payload = variantsForm.map((variant) => {
        const images = variant.images.map((image, imageIndex) => {
          data.append('files', image);
          return { isPrimary: imageIndex === variant.primaryImageIndex };
        });
        return {
          sku: variant.sku.trim(),
          isPrimary: variant.isPrimary,
          price: Number(variant.price),
          discountPrice: variant.discountPrice ? Number(variant.discountPrice) : null,
          stock: Number(variant.stock),
          attributes: buildAttributePayload(variant.attributeValues, variant.customColors),
          images,
        };
      });
      data.append('variants', new Blob([JSON.stringify(payload)], { type: 'application/json' }));

      const response = await api.post(
        `/vendors/${business.id}/products/${selectedProduct.id}/variants`,
        data
      );
      event.target.reset();
      const savedCount = Array.isArray(response.data) ? response.data.length : variantsForm.length;
      const featured = response.data?.find?.((variant) => variant.isPrimary);
      if (featured) setSelectedProduct((current) => ({ ...current, primaryVariantId: featured.id }));
      setVariantsForm([createVariant(selectedProduct, variantList.data.totalItems + savedCount + 1,
        !selectedProduct.primaryVariantId && !featured)]);
      refreshCatalog();
      setSuccess(savedCount + ' variant(s) saved.');
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to add product variants.'));
    } finally {
      setSavingVariants(false);
    }
  };

  if (loading) {
    return <div className="empty-state">Loading product management...</div>;
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <Link className="back-link" to="/vendor"><i className="bi bi-arrow-left" /> Vendor dashboard</Link>
          <span className="eyebrow">Catalog tools</span>
          <h1>Product management</h1>
          <p>Create product details first, then add its colors, sizes, stock, and images as variants.</p>
        </div>
      </div>

      {!business && <div className="alert alert-warning">Create your business profile on the vendor dashboard before adding products.</div>}
      {businesses.length > 1 && <label className="business-switch">Business
        <select value={business?.id || ''} onChange={(event) => changeBusiness(event.target.value)}>
          {businesses.map((item) => <option value={item.id} key={item.id}>{item.businessTitle || 'Business #' + item.id}</option>)}
        </select>
      </label>}
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {success && <div className="alert alert-success" role="status">{success}</div>}

      <div className="management-layout">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div><h2>1. Product details</h2><p>These details describe the shared product listing.</p></div>
          </div>
          <form className="dashboard-form product-form" onSubmit={createProduct}>
            <label>
              Category
              <select name="categoryId" value={productForm.categoryId} onChange={updateProductField} required>
                <option value="">Select category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label>
              Design
              <select name="designId" value={productForm.designId} onChange={updateProductField} required>
                <option value="">Select design</option>
                {designs.map((design) => <option key={design.id} value={design.id}>{design.name}</option>)}
              </select>
            </label>
            <label>
              Fabric
              <select name="fabricTypeId" value={productForm.fabricTypeId} onChange={updateProductField} required>
                <option value="">Select fabric</option>
                {fabrics.map((fabric) => <option key={fabric.id} value={fabric.id}>{fabric.name}</option>)}
              </select>
            </label>
            <label>
              Base price ({'\u20B9'})
              <input name="basePrice" type="number" min="0.01" step="0.01" value={productForm.basePrice} onChange={updateProductField} required />
            </label>
            <label className="form-wide">
              Description
              <textarea name="description" rows="3" value={productForm.description} onChange={updateProductField} />
            </label>
            <button className="dashboard-primary-action form-wide" type="submit" disabled={savingProduct || !business}>
              {savingProduct ? 'Creating product...' : 'Create product'}
            </button>
          </form>

          {selectedProduct && (
            <div className="variant-builder">
              <div className="panel-heading">
                <div>
                  <h2>2. Variants for {selectedProduct.designName}</h2>
                  <p>Add a separate variant for each color/size combination.</p>
                </div>
                <button className="checkout-cancel" type="button" onClick={() => setSelectedProduct(null)}>Close</button>
              </div>
              <ListControls list={variantList} placeholder="Search variant SKUs" filters={variantFilters} />
              <ListFeedback list={variantList} emptyMessage="No variants match this view." />
              {!variantList.loading && !variantList.error && !!existingVariants.length && (
                <div className="existing-variant-list">
                  {existingVariants.map((variant) => (
                    <div className="existing-variant-block" key={variant.id}>
                      <div className="existing-variant">
                        <ProductImage
                          src={(variant.images?.find((image) => image.isPrimary) || variant.images?.[0])?.imageUrl}
                          alt={`${variant.sku} image unavailable`}
                        />
                        <span>
                          <strong>{variant.sku}</strong>
                          <small>{'\u20B9'}{Number(variant.price).toLocaleString('en-IN')} · Stock {variant.stock}</small>
                          {variant.isPrimary && <small>Primary product variant</small>}
                          {variant.attributeLabels.length
                            ? variant.attributeLabels.map((label) => <small key={label}>{label}</small>)
                            : <small>No attributes assigned yet</small>}
                        </span>
                        <button
                          className="checkout-cancel"
                          type="button"
                          onClick={() => editVariant(variant)}
                        >
                          {editingVariantId === variant.id ? 'Editing variant' : 'Edit variant'}
                        </button>
                        <button
                          className="order-cancel-btn"
                          type="button"
                          onClick={() => deleteVariant(variant.id)}
                        >
                          Delete variant
                        </button>
                      </div>
                      {editingVariantId === variant.id && editingVariantForm && (
                        <form
                          className="existing-variant-attribute-editor dashboard-form product-form"
                          onSubmit={(event) => saveVariant(event, variant.id)}
                        >
                          <label>
                            SKU
                            <input
                              aria-label={`SKU for ${variant.sku}`}
                              value={editingVariantForm.sku}
                              onChange={(event) => updateEditingVariantField('sku', event.target.value)}
                              maxLength={100}
                              required
                            />
                          </label>
                          <label>
                            Price ({'\u20B9'})
                            <input
                              aria-label={`Price for ${variant.sku}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={editingVariantForm.price}
                              onChange={(event) => updateEditingVariantField('price', event.target.value)}
                              required
                            />
                          </label>
                          <label>
                            Offer price ({'\u20B9'}, optional)
                            <input
                              aria-label={`Offer price for ${variant.sku}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={editingVariantForm.discountPrice}
                              onChange={(event) => updateEditingVariantField('discountPrice', event.target.value)}
                            />
                          </label>
                          <label>
                            Stock
                            <input
                              aria-label={`Stock for ${variant.sku}`}
                              type="number"
                              min="0"
                              step="1"
                              value={editingVariantForm.stock}
                              onChange={(event) => updateEditingVariantField('stock', event.target.value)}
                              required
                            />
                          </label>
                          <label className="variant-primary-toggle">
                            <input
                              type="checkbox"
                              aria-label={`Set ${variant.sku} as primary product variant`}
                              checked={editingVariantForm.isPrimary}
                              onChange={(event) => updateEditingVariantField('isPrimary', event.target.checked)}
                            />
                            Primary product variant
                          </label>
                          <label>
                            Variant status
                            <select
                              aria-label={`Status for ${variant.sku}`}
                              value={editingVariantForm.status ? 'true' : 'false'}
                              onChange={(event) => updateEditingVariantField('status', event.target.value === 'true')}
                            >
                              <option value="true">Active</option>
                              <option value="false">Inactive</option>
                            </select>
                          </label>
                          <div className="form-wide variant-images-field">
                            <strong>Images</strong>
                            {!!variant.images?.length && (
                              <div className="variant-current-images" role="group" aria-label={`Current images for ${variant.sku}`}>
                                {variant.images.map((image, imageIndex) => (
                                  <div className="variant-current-image" key={image.id || image.imageUrl || imageIndex}>
                                    <ProductImage src={image.imageUrl} alt={`Image ${imageIndex + 1} for ${variant.sku}`} />
                                    {image.isPrimary && <small>Primary image</small>}
                                    {image.id && <button type="button" className="quiet-button"
                                      onClick={() => removeUploadedPhoto(variant.id, image.id)}>Remove photo</button>}
                                  </div>
                                ))}
                              </div>
                            )}
                            <label className="variant-image-upload">
                              {uploadingImagesVariantId === variant.id ? 'Uploading images...' : 'Add/re-upload images'}
                              <input
                                type="file"
                                accept={ACCEPTED_IMAGES}
                                multiple
                                disabled={uploadingImagesVariantId === variant.id}
                                aria-label={`Add or re-upload images for ${variant.sku}`}
                                onChange={(event) => cropSelection(event, 10 - (variant.images?.length || 0),
                                  (files) => uploadVariantImages(variant.id, files))}
                              />
                            </label>
                            <small>Crop each photo. The first new photo becomes primary.</small>
                          </div>
                          {attributes.map((attribute) => (
                            <label className="variant-attribute-field" key={attribute.id}>
                              {getAttributeLabel(attribute)}
                              {isColorAttribute(attribute) ? (
                                <>
                                  <ColorAttributeSelect
                                    ariaLabel={`${getAttributeLabel(attribute)} for ${variant.sku}`}
                                    extraOptions={[{ id: CUSTOM_COLOR_VALUE, value: 'Custom color' }]}
                                    label={getAttributeLabel(attribute)}
                                    onChange={(value) => updateEditingColorChoice(attribute.id, value)}
                                    value={editingAttributeValues[attribute.id] || ''}
                                    values={attributeOptions[attribute.id] || []}
                                  />
                                  {editingAttributeValues[attribute.id] === CUSTOM_COLOR_VALUE && (
                                    <span className="custom-color-picker">
                                      <input
                                        aria-label={`Choose custom color for ${variant.sku}`}
                                        type="color"
                                        value={editingCustomColors[attribute.id] || '#000000'}
                                        onChange={(event) => setEditingCustomColors((current) => ({
                                          ...current,
                                          [attribute.id]: event.target.value,
                                        }))}
                                      />
                                      <span>{(editingCustomColors[attribute.id] || '#000000').toUpperCase()}</span>
                                    </span>
                                  )}
                                </>
                              ) : getAttributeControl(attribute) === 'radio' ? (
                                <span className="variant-radio-options">
                                  {(attributeOptions[attribute.id] || []).map((option) => (
                                    <span key={option.id}>
                                      <input
                                        type="radio"
                                        name={`existing-${variant.id}-attribute-${attribute.id}`}
                                        value={option.id}
                                        checked={String(editingAttributeValues[attribute.id] || '') === String(option.id)}
                                        onChange={() => updateEditingAttribute(attribute.id, String(option.id))}
                                      />
                                      {option.value}
                                    </span>
                                  ))}
                                </span>
                              ) : (
                                <select
                                  aria-label={`${getAttributeLabel(attribute)} for ${variant.sku}`}
                                  value={editingAttributeValues[attribute.id] || ''}
                                  onChange={(event) => updateEditingAttribute(attribute.id, event.target.value)}
                                >
                                  <option value="">Select {getAttributeLabel(attribute)}</option>
                                  {(attributeOptions[attribute.id] || []).map((option) => (
                                    <option key={option.id} value={option.id}>{option.value}</option>
                                  ))}
                                </select>
                              )}
                            </label>
                          ))}
                          <div className="form-wide existing-variant-attribute-actions">
                            <button
                              className="dashboard-primary-action"
                              type="submit"
                              disabled={savingVariantEdit}
                            >
                              {savingVariantEdit ? 'Saving variant...' : 'Save variant'}
                            </button>
                            <button
                              className="checkout-cancel"
                              type="button"
                              onClick={() => {
                                setEditingVariantId(null);
                                setEditingVariantForm(null);
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <Pagination list={variantList} />
              <form className="variant-builder-form" onSubmit={addVariants}>
                {variantsForm.map((variant, index) => (
                  <fieldset className="variant-editor" key={index}>
                    <legend>Variant {index + 1}</legend>
                    <div className="dashboard-form product-form">
                      <label>
                        SKU
                        <input value={variant.sku} onChange={(event) => updateVariantField(index, 'sku', event.target.value)} required />
                      </label>
                      <label className="variant-primary-toggle">
                        <input
                          type="radio"
                          name="primary-product-variant"
                          checked={variant.isPrimary}
                          aria-label={`Set variant ${index + 1} as primary`}
                          onChange={() => setVariantsForm((current) => current.map((item, variantIndex) => ({
                            ...item,
                            isPrimary: variantIndex === index,
                          })))}
                        />
                        Primary product variant
                      </label>
                      <label>
                        Price ({'\u20B9'})
                        <input type="number" min="0.01" step="0.01" value={variant.price} onChange={(event) => updateVariantField(index, 'price', event.target.value)} required />
                      </label>
                      <label>
                        Offer price ({'\u20B9'}, optional)
                        <input type="number" min="0.01" step="0.01" value={variant.discountPrice} onChange={(event) => updateVariantField(index, 'discountPrice', event.target.value)} />
                      </label>
                      <label>
                        Stock
                        <input type="number" min="0" step="1" value={variant.stock} onChange={(event) => updateVariantField(index, 'stock', event.target.value)} required />
                      </label>
                      {attributes.map((attribute) => (
                        <label className="variant-attribute-field" key={attribute.id}>
                          {getAttributeLabel(attribute)}
                          {isColorAttribute(attribute) ? (
                            <>
                              <ColorAttributeSelect
                                ariaLabel={`${getAttributeLabel(attribute)} for variant ${index + 1}`}
                                extraOptions={[{ id: CUSTOM_COLOR_VALUE, value: 'Custom color' }]}
                                label={getAttributeLabel(attribute)}
                                onChange={(value) => updateColorChoice(index, attribute.id, value)}
                                value={variant.attributeValues[attribute.id] || ''}
                                values={attributeOptions[attribute.id] || []}
                              />
                              {variant.attributeValues[attribute.id] === CUSTOM_COLOR_VALUE && (
                                <span className="custom-color-picker">
                                  <input
                                    aria-label={`Choose custom color for variant ${index + 1}`}
                                    type="color"
                                    value={variant.customColors[attribute.id] || '#000000'}
                                    onChange={(event) => updateCustomColor(index, attribute.id, event.target.value)}
                                  />
                                  <span>{(variant.customColors[attribute.id] || '#000000').toUpperCase()}</span>
                                </span>
                              )}
                            </>
                          ) : getAttributeControl(attribute) === 'radio' ? (
                            <span className="variant-radio-options">
                              {(attributeOptions[attribute.id] || []).map((option) => (
                                <span key={option.id}>
                                  <input
                                    type="radio"
                                    name={`variant-${index}-attribute-${attribute.id}`}
                                    value={option.id}
                                    checked={String(variant.attributeValues[attribute.id] || '') === String(option.id)}
                                    onChange={() => updateVariantAttribute(index, attribute.id, String(option.id))}
                                  />
                                  {option.value}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <select
                              value={variant.attributeValues[attribute.id] || ''}
                              onChange={(event) => updateVariantAttribute(index, attribute.id, event.target.value)}
                            >
                              <option value="">Select {getAttributeLabel(attribute)}</option>
                              {(attributeOptions[attribute.id] || []).map((option) => (
                                <option key={option.id} value={option.id}>{option.value}</option>
                              ))}
                            </select>
                          )}
                        </label>
                      ))}
                      <div className="form-wide variant-images-field">
                        <label htmlFor={`variant-images-${index}`}>Add variant images (select multiple)</label>
                        <input
                          id={`variant-images-${index}`}
                          type="file"
                          accept={ACCEPTED_IMAGES}
                          multiple
                          onChange={(event) => cropSelection(event, 10 - variant.images.length,
                            (files) => appendVariantImages(index, files))}
                        />
                        <small>Crop each photo to the same 4:5 frame before saving.</small>
                        {!!variant.images.length && (
                          <div className="selected-image-list" role="group" aria-label={`Selected images for variant ${index + 1}`}>
                            {variant.images.length} image(s) selected
                            {variant.images.map((image, imageIndex) => (
                              <div className="selected-image-item" key={`${image.name}-${imageIndex}`}>
                                <input
                                  type="radio"
                                  name={`primary-image-${index}`}
                                  aria-label={`Use ${image.name} as primary image for variant ${index + 1}`}
                                  checked={variant.primaryImageIndex === imageIndex}
                                  onChange={() => updateVariantField(index, 'primaryImageIndex', imageIndex)}
                                />
                                <span>{image.name}{variant.primaryImageIndex === imageIndex ? ' (primary)' : ''}</span>
                                <button
                                  type="button"
                                  aria-label={`Remove ${image.name} from variant ${index + 1}`}
                                  onClick={() => removeVariantImage(index, imageIndex)}
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    {variantsForm.length > 1 && (
                      <button className="checkout-cancel" type="button" onClick={() => setVariantsForm((current) => current.filter((_, variantIndex) => variantIndex !== index))}>
                        Remove variant
                      </button>
                    )}
                  </fieldset>
                ))}
                <div className="variant-builder-actions">
                  <button className="checkout-cancel" type="button" disabled={variantsForm.length >= 20} onClick={() => setVariantsForm((current) => [...current, createVariant(selectedProduct, variantList.data.totalItems + current.length + 1)])}>
                    <i className="bi bi-plus-lg" /> Add another variant
                  </button>
                  <button className="dashboard-primary-action" type="submit" disabled={savingVariants}>
                    {savingVariants ? 'Saving variants...' : 'Save variants'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div><h2>Your products</h2><p>{productList.data.totalItems} catalog items</p></div>
          </div>
          <ListControls list={productList} placeholder="Search products" filters={productFilters} />
          <ListFeedback list={productList} emptyMessage="No products match this view." />
          {!productList.loading && !productList.error && products.length > 0 && (
            <div className="management-product-list">
              {products.map((product) => (
                <article className="management-product" key={product.id}>
                  <ProductImage src={product.thumbnail} alt={`${product.designName || 'Product'} image unavailable`} />
                  <div>
                    <strong>{product.designName || 'Handloom product'}</strong>
                    <span>{product.categoryName} · {product.fabricType}</span>
                    <span>{'\u20B9'}{Number(product.displayPrice ?? product.basePrice ?? 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="management-product__actions">
                    <button className="catalog-detail-btn" type="button" onClick={() => selectProduct(product)}>Manage variants</button>
                    <button className="quiet-button" type="button" onClick={() => togglePublication(product)}>{product.isActive ? 'Deactivate' : 'Activate'}</button>
                    <button className="order-cancel-btn" type="button" onClick={() => deleteProduct(product)}>Delete product</button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <Pagination list={productList} />
        </section>
      </div>
      {crop && <ImageCropDialog files={crop.files} onCancel={() => setCrop(null)} onComplete={(files) => {
        setCrop(null);
        if (files.length) crop.onComplete(files);
      }} />}
    </div>
  );
}

export default ProductManagement;
