import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Ionic scrolls its segments, and jsdom has no scrolling.
Element.prototype.scrollTo ??= () => {};

// Pulisce il DOM dopo ogni test
afterEach(() => {
  cleanup();
});
