import { describe, expect, it } from 'vitest';
import { validatePublicEnvironment } from '../../config/deployment.js';
import vercel from '../../vercel.json';

describe('deployment configuration', () => {
  it('permits local proxy and loopback, and requires an explicit HTTPS hosted origin', () => {
    expect(validatePublicEnvironment({})).toBe('');
    expect(validatePublicEnvironment({ VITE_API_URL: 'http://127.0.0.1:4188/' })).toBe('http://127.0.0.1:4188');
    expect(validatePublicEnvironment({ VITE_API_URL: 'https://api.example.invalid/' }, { hosted: true })).toBe('https://api.example.invalid');
    for (const value of ['', '/api', 'http://127.0.0.1:4188', 'https://user:password@api.example.invalid',
      'https://api.example.invalid/api', 'https://api.example.invalid?x=1', 'https://api.example.invalid/#x']) {
      expect(() => validatePublicEnvironment({ VITE_API_URL: value }, { hosted: true })).toThrow();
    }
    expect(() => validatePublicEnvironment({ VITE_PRIVATE_KEY: 'synthetic-value' })).toThrow('VITE_PRIVATE_KEY');
  });

  it('rewrites only application routes and includes browser security headers', () => {
    expect(vercel.rewrites.map(rule => rule.source)).toEqual(['/upload', '/results', '/privacy']);
    expect(vercel.rewrites.every(rule => rule.destination === '/index.html')).toBe(true);
    expect(vercel.headers[0].headers.map(header => header.key)).toContain('Content-Security-Policy');
  });
});
