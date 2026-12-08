const databaseUnavailableNames = new Set([
  'MongoNetworkError',
  'MongoNotConnectedError',
  'MongoServerSelectionError',
  'MongoTopologyClosedError'
]);

export const isDatabaseUnavailableError = (error) =>
  databaseUnavailableNames.has(error?.name) ||
  error?.code === 18 ||
  error?.codeName === 'AuthenticationFailed';

export const logSafeError = (context, error) => {
  const code = typeof error?.code === 'number'
    ? error.code
    : typeof error?.code === 'string' && /^[A-Z0-9_]{1,40}$/.test(error.code)
      ? error.code
      : undefined;
  console.error(context, {
    name: typeof error?.name === 'string' ? error.name : 'Error',
    code
  });
};
