import pino from 'pino';
import { env } from '../config/env.js';

export const logger = pino({
  name: env.APP_NAME,
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  redact: ['req.headers.authorization', 'password', 'passwordHash', 'GEMINI_API_KEY'],
});
