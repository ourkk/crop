import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { Select } from './Select';

describe('Select', () => {
  it('renders a labeled select with forwarded attributes', () => {
    const markup = renderToStaticMarkup(
      <Select
        aria-label="Language"
        data-testid="language-select"
        label="Language"
        onChange={vi.fn()}
        options={[
          { label: 'English', value: 'en' },
          { label: 'Thai', value: 'th' },
        ]}
        value="en"
      />,
    );

    expect(markup).toContain('Language');
    expect(markup).toContain('aria-label="Language"');
    expect(markup).toContain('data-testid="language-select"');
    expect(markup).toContain('<option value="en" selected="">English</option>');
    expect(markup).toContain('<option value="th">Thai</option>');
  });
});
