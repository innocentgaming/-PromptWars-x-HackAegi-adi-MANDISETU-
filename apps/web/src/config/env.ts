export const webEnv = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api/v1',
  defaultLocale: import.meta.env.VITE_DEFAULT_LOCALE ?? 'en',
} as const;
