import { describe, expect, it } from 'vitest';
import { checkoutSchema, loginSchema, signupSchema } from '../utils/schemas';

const valid = { name: 'Asha Rao', username: 'asha_rao', email: 'asha@example.com', mobile: '9876543210', password: 'Abcdef12', confirmPassword: 'Abcdef12' };

describe('signupSchema', () => {
  it('accepts valid input', async () => {
    await expect(signupSchema.validate(valid)).resolves.toBeTruthy();
  });
  it('rejects weak passwords', async () => {
    await expect(signupSchema.validate({ ...valid, password: 'abcdefgh', confirmPassword: 'abcdefgh' })).rejects.toThrow();
  });
  it('rejects mismatched confirmation', async () => {
    await expect(signupSchema.validate({ ...valid, confirmPassword: 'Different1' })).rejects.toThrow(/do not match/i);
  });
  it('rejects an invalid mobile number', async () => {
    await expect(signupSchema.validate({ ...valid, mobile: '12345' })).rejects.toThrow(/mobile/i);
  });
  it('normalises +91 prefixed numbers', async () => {
    const out = await signupSchema.validate({ ...valid, mobile: '+91 98765 43210' });
    expect(out.mobile).toBe('9876543210');
  });
});

describe('loginSchema', () => {
  it('requires both fields', async () => {
    await expect(loginSchema.validate({ identifier: '', password: '' })).rejects.toThrow();
  });
});

describe('checkoutSchema', () => {
  it('requires a 6 digit pincode', async () => {
    await expect(checkoutSchema.validate({ name: 'A B', mobile: '9876543210', line1: 'x', city: 'Kanpur', state: 'Uttar Pradesh', pincode: '2080' })).rejects.toThrow(/6 digits/);
  });
});
