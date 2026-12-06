import '@testing-library/jest-dom'

// Minimal ResizeObserver polyfill for Recharts in jsdom
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
