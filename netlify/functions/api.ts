import serverless from 'serverless-http';
import type { Handler, HandlerEvent, HandlerContext } from '@netlify/functions';
import app from '../../backend/src/app';
import { db, initDB } from '../../backend/src/config/db';

const serverlessApp = serverless(app, {
  binary: ['application/vnd.android.package-archive', 'application/octet-stream'],
});

let initPromise: Promise<void> | null = null;

async function ensureDbReady() {
  if (!initPromise) {
    initPromise = initDB()
      .then(() => {
        if (process.env.DB_HOST && !db.isMySQLConnected()) {
          initPromise = null;
        }
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

function normalizeApiPath(rawPath: string): string {
  if (!rawPath) return '/api';
  if (rawPath.startsWith('/.netlify/functions/api')) {
    const rest = rawPath.slice('/.netlify/functions/api'.length);
    return `/api${rest.startsWith('/') || rest === '' ? rest : `/${rest}`}`;
  }
  if (!rawPath.startsWith('/api')) {
    return `/api${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
  }
  return rawPath;
}

export const handler: Handler = async (event: HandlerEvent, context: HandlerContext) => {
  context.callbackWaitsForEmptyEventLoop = false;
  await ensureDbReady();

  const normalizedEvent: HandlerEvent = {
    ...event,
    path: normalizeApiPath(event.path),
  };

  const result = await serverlessApp(normalizedEvent as any, context as any);
  return result as any;
};
