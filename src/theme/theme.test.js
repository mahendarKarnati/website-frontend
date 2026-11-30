import { describe, expect, it } from 'vitest';
import { themeStyle } from './theme';

describe('store theme defaults', () => {
  it('applies custom values and falls back for each omitted or invalid property', () => {
    const defaults = themeStyle();
    const custom = themeStyle({ canvas: '#123456', bodySize: '20', h1Size: '800' });
    expect(custom['--theme-canvas']).toBe('#123456');
    expect(custom['--theme-body-size']).toBe('20px');
    expect(custom['--theme-h1-size']).toBe(defaults['--theme-h1-size']);
    expect(themeStyle({ bodySize: '20' })['--theme-canvas']).toBe(defaults['--theme-canvas']);
    expect(themeStyle({})).toEqual(defaults);
  });
});
