import { describe, expect, it } from 'vitest';
import { normalizeIndianMobile, telLink, toE164India, whatsappLink } from './phone';

describe('normalizeIndianMobile', () => {
  it.each([
    ['9876543210', '9876543210'],
    ['98765 43210', '9876543210'],
    ['+91 98765 43210', '9876543210'],
    ['+91-98765-43210', '9876543210'],
    ['919876543210', '9876543210'],
    ['09876543210', '9876543210'],
    ['6000000000', '6000000000'],
  ])('accepts %s', (input, expected) => {
    expect(normalizeIndianMobile(input)).toBe(expected);
  });

  it.each([
    ['12345'],
    ['5876543210'], // Indian mobiles start with 6–9
    ['98765432101'], // 11 digits without a leading 0
    ['+1 415 555 0100'],
    [''],
    ['abcdefghij'],
  ])('rejects %s', (input) => {
    expect(normalizeIndianMobile(input)).toBeNull();
  });
});

describe('whatsappLink', () => {
  it('adds the India country code to 10-digit numbers', () => {
    expect(whatsappLink('9876543210')).toBe('https://wa.me/919876543210');
  });

  it('keeps numbers that already have a country code', () => {
    expect(whatsappLink('+91 98765 43210')).toBe('https://wa.me/919876543210');
  });

  it('url-encodes the prefilled message', () => {
    expect(whatsappLink('9876543210', 'Hi & hello')).toBe('https://wa.me/919876543210?text=Hi%20%26%20hello');
  });
});

describe('toE164India', () => {
  it('stores every accepted format the same way', () => {
    for (const input of ['9876543210', '98765 43210', '+91-98765-43210', '09876543210']) {
      expect(toE164India(input)).toBe('+919876543210');
    }
  });

  it('rejects invalid numbers', () => {
    expect(toE164India('12345')).toBeNull();
  });
});

describe('whatsappLink for legacy stored numbers', () => {
  it('fixes bare 10-digit numbers saved before validation existed', () => {
    expect(whatsappLink('98765 43210')).toBe('https://wa.me/919876543210');
  });

  it('leaves non-Indian numbers as digits', () => {
    expect(whatsappLink('+1 415 555 0100')).toBe('https://wa.me/14155550100');
  });
});

describe('telLink', () => {
  it('dials Indian mobiles with the country code', () => {
    expect(telLink('9876543210')).toBe('tel:+919876543210');
    expect(telLink('+919876543210')).toBe('tel:+919876543210');
  });
});
