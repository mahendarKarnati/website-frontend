const color = (key, label, defaultValue) => ({ key, label, defaultValue, type: 'color' });
const number = (key, label, defaultValue, min, max, unit = 'px') => ({
  key, label, defaultValue: String(defaultValue), type: 'number', min, max, unit,
});

export const themeGroups = [
  {
    title: 'Surfaces and text',
    settings: [
      color('canvas', 'Page background', '#f5f3eb'),
      color('surface', 'Card background', '#fffcf6'),
      color('surfaceSoft', 'Tinted background', '#e7eee7'),
      color('text', 'Main text', '#182d29'),
      color('muted', 'Secondary text', '#53655e'),
      color('border', 'Borders', '#d5ded3'),
    ],
  },
  {
    title: 'Brand and navigation',
    settings: [
      color('accent', 'Primary buttons and links', '#17624e'),
      color('accentHover', 'Primary hover', '#0d4738'),
      color('onAccent', 'Primary button text', '#fffaf0'),
      color('nav', 'Navigation background', '#13342c'),
      color('navText', 'Navigation text', '#fff7e7'),
      color('hero', 'Banner background', '#285144'),
      color('heroDark', 'Banner gradient', '#112e27'),
      color('heroText', 'Banner text', '#fff7e7'),
      color('decor', 'Decorative accent', '#dba76b'),
    ],
  },
  {
    title: 'Status colors',
    settings: [
      color('success', 'Success', '#12694d'),
      color('danger', 'Error and delete', '#a32d37'),
      color('warning', 'Warning', '#99551e'),
    ],
  },
  {
    title: 'Typography',
    settings: [
      number('bodySize', 'Body and paragraph text', 16, 13, 24),
      number('smallSize', 'Labels and small text', 13, 10, 20),
      number('h1Size', 'Large headings', 49, 26, 68),
      number('h2Size', 'Section headings', 32, 20, 48),
      number('h3Size', 'Card headings', 22, 15, 32),
      number('lineHeight', 'Body line spacing', 155, 120, 200, '%'),
    ],
  },
  {
    title: 'Layout',
    settings: [
      number('cardRadius', 'Card corners', 21, 0, 42),
      number('buttonRadius', 'Button corners', 12, 0, 32),
      number('sectionSpace', 'Section spacing', 30, 12, 64),
      number('pageWidth', 'Maximum page width', 1280, 880, 1600),
    ],
  },
];

const settings = themeGroups.flatMap((group) => group.settings);

export function themeStyle(overrides = {}) {
  return Object.fromEntries(settings.map(({ key, type, defaultValue, unit, min, max }) => {
    const candidate = overrides[key];
    const valid = type === 'color'
      ? /^#[0-9a-f]{6}$/i.test(candidate || '')
      : /^\d+$/.test(candidate || '') && Number(candidate) >= min && Number(candidate) <= max;
    const value = valid ? candidate : defaultValue;
    const cssKey = key.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase());
    return ['--theme-' + cssKey, value + (unit || '')];
  }));
}

export function applyTheme(overrides) {
  const style = themeStyle(overrides);
  Object.entries(style).forEach(([name, value]) => document.documentElement.style.setProperty(name, value));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', style['--theme-nav']);
}
