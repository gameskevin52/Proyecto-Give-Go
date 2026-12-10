import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import app from '../backend/src/app';
import { initDB } from '../backend/src/config/db';
import { authenticateJWT, authorizeRoles, AuthenticatedRequest } from '../backend/src/middlewares/authMiddleware';
import { generateToken, verifyToken, hashPassword, comparePassword } from '../backend/src/utils/auth';

const createMockResponse = () => {
  const res: any = {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.body = payload;
      return this;
    }
  };
  return res;
};

// ============================================================================
// TÉCNICA 1: CAJA BLANCA — COBERTURA DE CAMINOS EN SEGURIDAD JWT Y BCRYPT
// ============================================================================
test('Caja Blanca - Cifrado bcrypt y verificación de credenciales válidas/inválidas', async () => {
  const plain = 'ClaveSeguraKennedy2026!';
  const hash = await hashPassword(plain);

  assert.ok(hash.startsWith('$2'), 'El hash generado debe usar formato bcrypt');
  assert.notEqual(hash, plain, 'La contraseña nunca debe guardarse en texto plano');
  assert.equal(await comparePassword(plain, hash), true, 'Debe validar contraseña correcta');
  assert.equal(await comparePassword('ClaveErronea999', hash), false, 'Debe rechazar contraseña incorrecta');
});

test('Caja Blanca - Generación, validación y rechazo de tokens JWT manipulados', () => {
  const token = generateToken({ id: 2, rol: 'Voluntario', correo: 'carlos@volunteer.com' });
  const decoded = verifyToken(token);

  assert.equal(decoded.id, 2);
  assert.equal(decoded.rol, 'Voluntario');
  assert.equal(verifyToken(`${token}tampered`), null, 'Token alterado debe retornar null');
  assert.equal(verifyToken(''), null, 'Token vacío debe retornar null');
});

// ============================================================================
// TÉCNICA 2: CAJA NEGRA — TABLA DE DECISIÓN RBAC (AUTORIZACIÓN POR ROL)
// ============================================================================
test('Caja Negra (Tabla de Decisión RBAC) - authenticateJWT y authorizeRoles', () => {
  // Caso 1: Sin cabecera Authorization -> 401
  const reqNoAuth = { headers: {}, cookies: {} } as unknown as AuthenticatedRequest;
  const resNoAuth = createMockResponse();
  let nextCalled = false;
  authenticateJWT(reqNoAuth, resNoAuth, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(resNoAuth.statusCode, 401);

  // Caso 2: Token válido de Voluntario intentando acceder a ruta exclusiva Admin/Organizacion -> 403
  const volToken = generateToken({ id: 2, rol: 'Voluntario', correo: 'carlos@volunteer.com' });
  const reqVol = { headers: { authorization: `Bearer ${volToken}` } } as unknown as AuthenticatedRequest;
  const resVol = createMockResponse();
  authenticateJWT(reqVol, resVol, () => {});
  assert.equal(reqVol.user?.rol, 'Voluntario');

  let adminNext = false;
  const guardAdminOrOrg = authorizeRoles('Admin', 'Organizacion');
  guardAdminOrOrg(reqVol, resVol, () => { adminNext = true; });
  assert.equal(adminNext, false);
  assert.equal(resVol.statusCode, 403);

  // Caso 3: Token válido de Organización (comparación insensible a mayúsculas) -> next()
  const orgToken = generateToken({ id: 101, rol: 'organizacion', correo: 'contacto@manosporkennedy.org' });
  const reqOrg = { headers: { authorization: `Bearer ${orgToken}` } } as unknown as AuthenticatedRequest;
  const resOrg = createMockResponse();
  authenticateJWT(reqOrg, resOrg, () => {});
  let orgNext = false;
  guardAdminOrOrg(reqOrg, resOrg, () => { orgNext = true; });
  assert.equal(orgNext, true);
});

const httpRequest = (url: string, options: { method?: string; headers?: Record<string, string>; body?: any } = {}) =>
  new Promise<{ status: number; json: any }>((resolve, reject) => {
    const parsed = new URL(url);
    const payload = options.body ? JSON.stringify(options.body) : undefined;
    const headers: Record<string, string> = { ...(options.headers || {}) };
    if (payload) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload).toString();
    }
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: Number(parsed.port),
        path: `${parsed.pathname}${parsed.search}`,
        method: options.method || 'GET',
        agent: false,
        headers
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode || 0, json: data ? JSON.parse(data) : null });
          } catch {
            resolve({ status: res.statusCode || 0, json: data });
          }
        });
      }
    );
    req.setTimeout(5000, () => req.destroy(new Error(`Timeout calling ${url}`)));
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });

// ============================================================================
// TÉCNICA 3 & 4: CAJA NEGRA (PARTICIÓN DE EQUIVALENCIA / VALORES LÍMITE) +
//                PRUEBAS DE INTEGRACIÓN API HTTP SOBRE EXPRESS
// ============================================================================
test('Integración API + Valores Límite y Partición de Equivalencia sobre /api/*', async () => {
  await initDB();
  const expressApp = typeof app === 'function' ? app : (app as unknown as { default: any }).default;
  const server = http.createServer((req, res) => expressApp(req, res));
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check del servidor unificado
    const healthRes = await httpRequest(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.json.success, true);

    // 2. Consulta pública de eventos y verificación de cobertura de colores / público objetivo
    const eventsRes = await httpRequest(`${baseUrl}/api/events`);
    assert.equal(eventsRes.status, 200);
    assert.equal(eventsRes.json.success, true);
    assert.ok(Array.isArray(eventsRes.json.data));

    // 3. Seguridad RBAC: Verificaciones sin token debe retornar 401
    const verifUnauth = await httpRequest(`${baseUrl}/api/verifications`);
    assert.equal(verifUnauth.status, 401);

    // 4. Seguridad RBAC: Voluntario intentando crear evento debe retornar 403 Forbidden
    const volToken = generateToken({ id: 2, rol: 'Voluntario', correo: 'carlos@volunteer.com' });
    const createAsVol = await httpRequest(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${volToken}` },
      body: {
        nombre: 'Evento No Autorizado',
        fecha: '2026-12-01 09:00:00',
        latitud: 4.62,
        longitud: -74.15
      }
    });
    assert.equal(createAsVol.status, 403);

    // 5. Valores Límite (Partición Inválida): Organización enviando latitud > 90 y nombre < 3 chars -> 400 Bad Request
    const orgToken = generateToken({ id: 101, rol: 'Organizacion', correo: 'contacto@manosporkennedy.org' });
    const invalidBoundary = await httpRequest(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${orgToken}` },
      body: {
        nombre: 'AB',
        fecha: '2026-12-01 09:00:00',
        latitud: 95.5,
        longitud: -190.2
      }
    });
    assert.equal(invalidBoundary.status, 400);
    assert.equal(invalidBoundary.json.success, false);
  } finally {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
