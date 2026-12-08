import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDatabaseUnavailableError, logSafeError } from './errors.js';

test('database authentication and network failures are recognized', () => {
  assert.equal(isDatabaseUnavailableError({ code: 18 }), true);
  assert.equal(isDatabaseUnavailableError({ name: 'MongoServerSelectionError' }), true);
  assert.equal(isDatabaseUnavailableError({ name: 'ValidationError' }), false);
});

test('safe error logging omits exception messages', () => {
  const originalError = console.error;
  const logged = [];
  console.error = (...values) => logged.push(values);
  try {
    logSafeError('Authentication failed:', new Error('password=private mongodb://user:secret@host'));
  } finally {
    console.error = originalError;
  }

  assert.equal(JSON.stringify(logged).includes('password=private'), false);
  assert.equal(JSON.stringify(logged).includes('secret@host'), false);
});
