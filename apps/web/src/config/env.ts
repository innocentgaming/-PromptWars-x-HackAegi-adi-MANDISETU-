function resolveDefaultApiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.onrender.com')) {
    return 'https://mandisetu-api-n2jn.onrender.com/api/v1';
  }
  return 'http://localhost:4000/api/v1';
}

export const webEnv = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? resolveDefaultApiBaseUrl(),
  defaultLocale: import.meta.env.VITE_DEFAULT_LOCALE ?? 'en',
} as const;
