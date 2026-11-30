import { describe, expect, it } from 'vitest';
import {
  buildVariantAttributeCatalog,
  getAttributeControl,
  getAttributeLabel,
  getUniqueAttributes,
  isColorAttribute,
} from './variantAttributes';

describe('variant attribute display', () => {
  it('uses the attribute name instead of exposing the radio control mode', () => {
    const attribute = { id: 1, type: 'Color', display: 'radio' };

    expect(getAttributeLabel(attribute)).toBe('Color');
    expect(getAttributeControl(attribute)).toBe('radio');
    expect(isColorAttribute(attribute)).toBe(true);
  });

  it('keeps distinct attributes even when their labels match', () => {
    expect(getUniqueAttributes([
      { id: 1, type: 'RADIO', display: 'radio' },
      { id: 2, type: 'Color', display: 'radio' },
      { id: 3, type: 'color', display: 'select' },
    ])).toEqual([
      { id: 1, type: 'RADIO', display: 'radio' },
      { id: 2, type: 'Color', display: 'radio' },
      { id: 3, type: 'color', display: 'select' },
    ]);
  });

  it('builds arbitrary attribute groups from the backend variant data', () => {
    const catalog = buildVariantAttributeCatalog([
      {
        productVariant: { id: 8 },
        attribute: { id: 4, type: 'WEAVE', display: 'select' },
        attributeValue: { id: 41, value: 'Brocade' },
      },
      {
        productVariant: { id: 9 },
        attribute: { id: 4, type: 'WEAVE', display: 'select' },
        attributeValue: { id: 42, value: 'Plain' },
      },
      {
        productVariant: { id: 9 },
        attribute: { id: 5, type: 'FINISH', display: 'radio' },
        attributeValue: { id: 51, value: 'Soft' },
      },
    ]);

    expect(catalog.attributes.map(({ label, values }) => [label, values.map(({ value }) => value)])).toEqual([
      ['Weave', ['Brocade', 'Plain']],
      ['Finish', ['Soft']],
    ]);
    expect(catalog.valuesByVariant[9][4].value).toBe('Plain');
    expect(catalog.valuesByVariant[9][5].value).toBe('Soft');
  });
});
