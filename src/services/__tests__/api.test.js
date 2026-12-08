import { describe, expect, it } from 'vitest';
import { getFriendlyApiError } from '../api';

describe('getFriendlyApiError', () => {
  it('uses the server message for safe client errors', () => {
    expect(getFriendlyApiError({
      response: { status: 409, data: { error: 'Email already registered' } }
    }, 'fallback')).toBe('Email already registered');
  });

  it('does not expose server details from internal errors', () => {
    expect(getFriendlyApiError({
      response: { status: 500, data: { error: 'MongoServerError: password=private' } }
    }, 'fallback')).toBe('BOYC is temporarily unavailable. Please try again later.');
  });

  it('distinguishes network errors from unexpected client-side failures', () => {
    expect(getFriendlyApiError({ request: {} }, 'fallback'))
      .toBe('Unable to reach the BOYC backend. Check that the server is running and try again.');
    expect(getFriendlyApiError(new TypeError('bad response shape'), 'fallback')).toBe('fallback');
  });
});
