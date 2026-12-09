import type { FastifyInstance } from 'fastify';
import { SUPPORTED_LOCALES } from '@mandisetu/shared';
import { ok } from '../../lib/response.js';

const LOCALE_METADATA = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

export async function i18nRoutes(app: FastifyInstance): Promise<void> {
  app.get('/locales', async (request) => {
    return ok(
      {
        supported: SUPPORTED_LOCALES,
        locales: LOCALE_METADATA,
      },
      { requestId: request.id },
    );
  });
}
