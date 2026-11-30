import { describe, expect, it } from 'vitest';
import { getApiErrorMessage } from './apiError';

describe('getApiErrorMessage', () => {
  it('shows a retry message when the backend cannot be reached', () => {
    expect(getApiErrorMessage(new Error('Network Error'), 'Request failed.')).toBe(
      'Something went wrong. Please try again.'
    );
  });

  it('shows a retry message for server errors', () => {
    expect(getApiErrorMessage({ response: { status: 503 } }, 'Request failed.')).toBe(
      'Something went wrong. Please try again.'
    );
  });

  it('uses the server message for an HTTP error', () => {
    expect(getApiErrorMessage(
      { response: { data: { message: 'Invalid request.' } } },
      'Request failed.'
    )).toBe('Invalid request.');
  });
});
