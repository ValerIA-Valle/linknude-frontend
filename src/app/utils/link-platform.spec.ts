import { describe, expect, it } from 'vitest';
import { makePlatformUrl } from './link-platform';

describe('makePlatformUrl', () => {
  it('normalizes Peruvian WhatsApp numbers', () => {
    expect(makePlatformUrl('WHATSAPP', '904 549 289')).toBe('https://wa.me/51904549289');
    expect(makePlatformUrl('WHATSAPP', '+51 904-549-289')).toBe('https://wa.me/51904549289');
  });

  it('keeps international WhatsApp numbers and rejects invalid input', () => {
    expect(makePlatformUrl('WHATSAPP', '+1 202-555-0123')).toBe('https://wa.me/12025550123');
    expect(makePlatformUrl('WHATSAPP', '1234567')).toBeNull();
    expect(makePlatformUrl('WHATSAPP', 'phone number')).toBeNull();
  });

  it('builds social profile URLs from handles', () => {
    expect(makePlatformUrl('INSTAGRAM', ' @valeria crea ')).toBe('https://www.instagram.com/valeriacrea');
    expect(makePlatformUrl('TIKTOK', '@valeria')).toBe('https://www.tiktok.com/@valeria');
    expect(makePlatformUrl('YOUTUBE', 'valeria')).toBe('https://www.youtube.com/@valeria');
    expect(makePlatformUrl('FACEBOOK', 'valeria.crea')).toBe('https://www.facebook.com/valeria.crea');
    expect(makePlatformUrl('X', '@valeria_crea')).toBe('https://x.com/valeria_crea');
  });

  it('preserves valid complete URLs except for surrounding whitespace', () => {
    const url = 'https://www.instagram.com/valeria.crea/?igsh=abc';
    expect(makePlatformUrl('INSTAGRAM', `  ${url}  `)).toBe(url);
    expect(makePlatformUrl('INSTAGRAM', 'https://example.com/valeria')).toBeNull();
  });
});
