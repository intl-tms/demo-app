import {describe, expect, it} from 'vitest';
import {accessPageAllowed} from './access';

describe('the access page', () => {
  it('works in development', () => {
    expect(accessPageAllowed({NODE_ENV: 'development'})).toBe(true);
  });

  it('works elsewhere only when DEMO_ACCESS_PAGE=1 says so', () => {
    expect(accessPageAllowed({NODE_ENV: 'production'})).toBe(false);
    expect(accessPageAllowed({NODE_ENV: 'production', DEMO_ACCESS_PAGE: '1'})).toBe(true);
    expect(accessPageAllowed({NODE_ENV: 'production', DEMO_ACCESS_PAGE: 'true'})).toBe(false);
  });
});
