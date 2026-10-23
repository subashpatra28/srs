import { describe, expect, it } from 'vitest';

describe('frontend test setup', () => {
  it('loads the browser test environment', () => {
    expect(window.matchMedia('(min-width: 1px)').matches).toBe(false);
  });
});
