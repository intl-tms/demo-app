import {describe, expect, it} from 'vitest';
import {storybookOrigins} from './storybook';

describe('the Storybook origins that may sign in', () => {
  it('are the configured one', () => {
    expect(storybookOrigins({STORYBOOK_URL: 'https://storybook.example.com', NODE_ENV: 'production'})).toEqual(['https://storybook.example.com']);
  });

  it('default to localhost in development only', () => {
    expect(storybookOrigins({NODE_ENV: 'development'})).toEqual(['http://localhost:6006']);
    expect(storybookOrigins({NODE_ENV: 'production'})).toEqual([]);
  });

  it('are given without a trailing slash, as a browser sends an origin', () => {
    expect(storybookOrigins({STORYBOOK_URL: 'https://storybook.example.com/', NODE_ENV: 'production'})).toEqual(['https://storybook.example.com']);
  });
});
