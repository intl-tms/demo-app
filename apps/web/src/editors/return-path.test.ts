import {describe, expect, it} from 'vitest';
import {safeReturn} from './return-path';

describe('where signing in returns to', () => {
  it('is a path on this website', () => {
    expect(safeReturn('/api/tms/pair?origin=http%3A%2F%2Flocalhost%3A6006&challenge=abc')).toBe(
      '/api/tms/pair?origin=http%3A%2F%2Flocalhost%3A6006&challenge=abc'
    );
    expect(safeReturn('/en/pricing#plans')).toBe('/en/pricing#plans');
  });

  it('is nothing when none was given', () => {
    expect(safeReturn(undefined)).toBeUndefined();
    expect(safeReturn('')).toBeUndefined();
  });

  it.each([
    ['another site', 'https://evil.example/'],
    ['a protocol-relative address', '//evil.example/'],
    ['a backslash, which browsers read as a slash', '/\\evil.example/'],
    ['a tab, which browsers drop', '/\t/evil.example/'],
    ['a line break, which browsers drop', '/\n/evil.example/'],
    ['a carriage return', '/\r/evil.example/'],
    ['a leading space', ' /evil'],
    ['a script', 'javascript:alert(1)'],
    ['a relative path', 'pricing'],
    ['a dot segment that leaves "//" behind', '/.//evil.example/'],
    ['a parent segment that leaves "//" behind', '/..//evil.example/'],
    ['an encoded dot segment that leaves "//" behind', '/%2e//evil.example/'],
    ['dot segments deeper in the path', '/a/..//evil.example/']
  ])('refuses %s', (_name, returnTo) => {
    expect(safeReturn(returnTo)).toBeUndefined();
  });
});
