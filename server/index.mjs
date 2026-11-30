import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createDb } from './db.mjs';

const COOKIE_NAME = 'poketermo_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function safeEqualText(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function getOrCreateSecret(dataDir, providedSecret) {
  if (providedSecret && providedSecret.length >= 16) return providedSecret;
  fs.mkdirSync(dataDir, { recursive: true });
  const secretPath = path.join(dataDir, '.session_secret');
  if (fs.existsSync(secretPath)) {
    const existing = fs.readFileSync(secretPath, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const fresh = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(secretPath, fresh, { mode: 0o600 });
  return fresh;
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function readJsonBody(req, maxBytes = 1024 * 512) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

export function createServerApp(options = {}) {
  const dataDir = options.dataDir ?? process.env.DATA_DIR ?? path.resolve('data');
  const maxStudents = Number(options.maxStudents ?? process.env.MAX_STUDENTS ?? 300);
  const adminUser = options.adminUser ?? process.env.ADMIN_USER ?? 'Juselebe';
  const adminPass = options.adminPass ?? process.env.ADMIN_PASS ?? '1098711808';
  const distDir = path.resolve(options.distDir ?? path.resolve('dist'));
  const secret = getOrCreateSecret(dataDir, options.sessionSecret ?? process.env.SESSION_SECRET);

  const db = createDb(dataDir, maxStudents);

  function signSession(payload) {
    const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
    return `${data}.${sig}`;
  }

  function verifySession(token) {
    if (!token || typeof token !== 'string') return null;
    const dot = token.indexOf('.');
    if (dot === -1) return null;
    const data = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
    if (!safeEqualText(sig, expected)) return null;
    try {
      const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
      if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
        return null;
      }
      if (parsed.role !== 'admin' && parsed.role !== 'student') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function makeSessionCookie(token, maxAgeSeconds) {
    const isProdSecure = process.env.COOKIE_SECURE === '1';
    const parts = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax',
      `Max-Age=${maxAgeSeconds}`,
    ];
    if (isProdSecure) parts.push('Secure');
    return parts.join('; ');
  }

  function getSessionFromReq(req) {
    const cookies = parseCookies(req.headers.cookie);
    return verifySession(cookies[COOKIE_NAME]);
  }

  function serveStatic(req, res, pathname) {
    if (!fs.existsSync(distDir)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Compilación dist/ no encontrada. Ejecuta "npm run build".');
      return;
    }

    const cleanRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    let candidate = path.resolve(distDir, cleanRel);
    if (!candidate.startsWith(distDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (!fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
      candidate = path.join(distDir, 'index.html');
    }

    const ext = path.extname(candidate).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(candidate).pipe(res);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = decodeURIComponent(url.pathname);
      const method = (req.method || 'GET').toUpperCase();

      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          studentsCount: db.getStudentCount(),
          maxStudents,
        });
      }

      if (method === 'GET' && pathname === '/api/auth/me') {
        const session = getSessionFromReq(req);
        const studentsCount = db.getStudentCount();
        if (!session) {
          return sendJson(res, 200, {
            authenticated: false,
            maxStudents,
            studentsCount,
          });
        }

        if (session.role === 'admin') {
          return sendJson(res, 200, {
            authenticated: true,
            role: 'admin',
            username: session.username,
            maxStudents,
            studentsCount,
          });
        }

        const student = db.getStudent(session.username);
        if (!student) {
          return sendJson(
            res,
            200,
            { authenticated: false, maxStudents, studentsCount },
            { 'Set-Cookie': makeSessionCookie('', 0) }
          );
        }

        let saveData = null;
        if (student.save_json) {
          try {
            saveData = JSON.parse(student.save_json);
          } catch {
            saveData = null;
          }
        }

        return sendJson(res, 200, {
          authenticated: true,
          role: 'student',
          username: student.cedula,
          cedula: student.cedula,
          displayName: student.display_name || '',
          saveData,
          maxStudents,
          studentsCount,
        });
      }

      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const username = String(body.username ?? '').trim();
        const password = String(body.password ?? '').trim();
        const displayName = String(body.displayName ?? '').trim();

        if (!username || !password) {
          return sendJson(res, 400, {
            error: 'Ingresa tu usuario (cédula) y contraseña.',
          });
        }

        // 1. Check Teacher/Admin credentials
        if (safeEqualText(username, adminUser)) {
          if (!safeEqualText(password, adminPass)) {
            return sendJson(res, 401, {
              error: 'Contraseña incorrecta para la cuenta docente.',
            });
          }
          const token = signSession({
            role: 'admin',
            username: adminUser,
            exp: Date.now() + SESSION_TTL_MS,
          });
          return sendJson(
            res,
            200,
            {
              authenticated: true,
              role: 'admin',
              username: adminUser,
              maxStudents,
              studentsCount: db.getStudentCount(),
            },
            { 'Set-Cookie': makeSessionCookie(token, Math.floor(SESSION_TTL_MS / 1000)) }
          );
        }

        // 2. Student login: numeric cédula (5-15 digits) and password === cedula
        if (!/^\d{5,15}$/.test(username)) {
          return sendJson(res, 400, {
            error: 'La cédula debe contener únicamente números (entre 5 y 15 dígitos).',
          });
        }

        if (!safeEqualText(password, username)) {
          return sendJson(res, 401, {
            error: 'Para estudiantes, la contraseña debe ser exactamente tu mismo número de cédula.',
          });
        }

        const result = db.loginOrRegisterStudent(username, displayName);
        if (!result.ok) {
          return sendJson(res, 403, { error: result.error });
        }

        const student = result.student;
        let saveData = null;
        if (student.save_json) {
          try {
            saveData = JSON.parse(student.save_json);
          } catch {
            saveData = null;
          }
        }

        const token = signSession({
          role: 'student',
          username: student.cedula,
          exp: Date.now() + SESSION_TTL_MS,
        });

        return sendJson(
          res,
          200,
          {
            authenticated: true,
            role: 'student',
            username: student.cedula,
            cedula: student.cedula,
            displayName: student.display_name || '',
            isNew: result.isNew,
            saveData,
            maxStudents,
            studentsCount: db.getStudentCount(),
          },
          { 'Set-Cookie': makeSessionCookie(token, Math.floor(SESSION_TTL_MS / 1000)) }
        );
      }

      if (method === 'POST' && pathname === '/api/auth/logout') {
        return sendJson(
          res,
          200,
          { ok: true },
          { 'Set-Cookie': makeSessionCookie('', 0) }
        );
      }

      if (method === 'POST' && pathname === '/api/student/save') {
        const session = getSessionFromReq(req);
        if (!session || session.role !== 'student') {
          return sendJson(res, 401, { error: 'Sesión de estudiante no válida.' });
        }
        const body = await readJsonBody(req);
        const saveData = body?.saveData;
        if (!saveData || typeof saveData !== 'object') {
          return sendJson(res, 400, { error: 'Datos de progreso inválidos.' });
        }
        const resSave = db.saveStudentProgress(session.username, saveData);
        if (!resSave.ok) {
          return sendJson(res, 404, { error: resSave.error });
        }
        return sendJson(res, 200, resSave);
      }

      // Admin endpoints
      if (pathname.startsWith('/api/admin/')) {
        const session = getSessionFromReq(req);
        if (!session) {
          return sendJson(res, 401, { error: 'Autenticación requerida.' });
        }
        if (session.role !== 'admin') {
          return sendJson(res, 403, { error: 'Acceso restringido al docente.' });
        }

        if (method === 'GET' && pathname === '/api/admin/students') {
          return sendJson(res, 200, db.listStudentsForAdmin());
        }

        if (method === 'GET' && pathname === '/api/admin/export.csv') {
          const csv = db.exportStudentsCsv();
          res.writeHead(200, {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="poketermo_registros_estudiantes.csv"',
            'Cache-Control': 'no-store',
          });
          res.end(csv);
          return;
        }

        const match = pathname.match(/^\/api\/admin\/students\/(\d{5,15})$/);
        if (match) {
          const cedula = match[1];
          if (method === 'GET') {
            const detail = db.getStudentDetailForAdmin(cedula);
            if (!detail) return sendJson(res, 404, { error: 'Estudiante no encontrado.' });
            return sendJson(res, 200, detail);
          }
          if (method === 'DELETE') {
            const deleted = db.deleteStudent(cedula);
            if (!deleted) return sendJson(res, 404, { error: 'Estudiante no encontrado.' });
            return sendJson(res, 200, { ok: true, cedula });
          }
        }
      }

      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'Ruta API no encontrada.' });
      }

      if (method !== 'GET' && method !== 'HEAD') {
        res.writeHead(405);
        res.end('Method Not Allowed');
        return;
      }

      serveStatic(req, res, pathname);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      if (msg === 'INVALID_JSON') {
        return sendJson(res, 400, { error: 'Cuerpo JSON mal formado.' });
      }
      if (msg === 'PAYLOAD_TOO_LARGE') {
        return sendJson(res, 413, { error: 'Solicitud demasiado grande.' });
      }
      console.error('[server error]', err);
      return sendJson(res, 500, { error: 'Error interno del servidor.' });
    }
  });

  return {
    server,
    db,
    listen: (port = Number(process.env.PORT || 3000), host = '0.0.0.0') =>
      new Promise((resolve) => {
        server.listen(port, host, () => resolve(server.address()));
      }),
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
      }),
  };
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const app = createServerApp();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0').then(() => {
    console.log(`Poketermo servidor listo en http://localhost:${port}`);
  });
}
