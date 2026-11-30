const controlModes = new Set(['radio', 'select', 'dropdown', 'checkbox']);

const normalize = (value) => String(value || '').trim().toLowerCase();

export const getAttributeLabel = (attribute) => {
  const type = String(attribute?.type || '').trim();
  const display = String(attribute?.display || '').trim();
  const typeIsControl = controlModes.has(normalize(type));
  const displayIsControl = controlModes.has(normalize(display));
  const label = type && !typeIsControl ? type : display && !displayIsControl ? display : '';

  const formattedLabel = label
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  return formattedLabel || `Attribute ${attribute?.id ?? ''}`.trim();
};

export const getAttributeControl = (attribute) => {
  const modes = [attribute?.display, attribute?.type].map(normalize);
  return modes.includes('radio') ? 'radio' : 'select';
};

export const isColorAttribute = (attribute) => /\bcolou?r\b/i.test(getAttributeLabel(attribute));

export const getUniqueAttributes = (attributes) => {
  const ids = new Set();
  return attributes.filter((attribute) => {
    if (attribute?.id == null || ids.has(String(attribute.id))) return false;
    ids.add(String(attribute.id));
    return true;
  });
};

export const buildVariantAttributeCatalog = (rows) => {
  const attributes = new Map();
  const valuesByVariant = {};

  rows.forEach((row) => {
    const attribute = row.attribute;
    const attributeValue = row.attributeValue;
    const variantId = row.productVariant?.id;
    if (attribute?.id == null || attributeValue?.id == null || variantId == null) return;

    const attributeId = String(attribute.id);
    if (!attributes.has(attributeId)) {
      attributes.set(attributeId, {
        ...attribute,
        label: getAttributeLabel(attribute),
        values: new Map(),
      });
    }
    attributes.get(attributeId).values.set(String(attributeValue.id), {
      id: attributeValue.id,
      value: attributeValue.value,
    });

    if (!valuesByVariant[variantId]) valuesByVariant[variantId] = {};
    valuesByVariant[variantId][attributeId] = {
      valueId: attributeValue.id,
      value: attributeValue.value,
      label: getAttributeLabel(attribute),
    };
  });

  return {
    attributes: [...attributes.values()].map((attribute) => ({
      ...attribute,
      values: [...attribute.values.values()],
    })),
    valuesByVariant,
  };
};

export const variantMatchesAttributeSelection = (variant, attributes, selectedAttributes, valuesByVariant) => (
  attributes.every((attribute) => {
    const selectedValue = selectedAttributes[attribute.id]?.valueId;
    return !selectedValue || String(selectedValue) === String(
      valuesByVariant[variant.id]?.[attribute.id]?.valueId
    );
  })
);
