export const getApiErrorMessage = (error, fallback) => {
  if (!error?.response || error.response.status >= 500) {
    return 'Something went wrong. Please try again.';
  }

  const serverMessage = error.response.data?.message || error.response.data?.error;
  return typeof serverMessage === 'string' ? serverMessage : fallback;
};
