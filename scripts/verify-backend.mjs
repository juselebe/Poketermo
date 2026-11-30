import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServerApp } from '../server/index.mjs';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'poketermo-test-'));
const app = createServerApp({
  dataDir: tmpDir,
  maxStudents: 2,
  adminUser: 'Juselebe',
  adminPass: '1098711808',
  sessionSecret: 'test-secret-0123456789abcdef',
});

async function request(baseUrl, pathname, { method = 'GET', body, cookie } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const nextCookie = setCookie ? setCookie.split(';')[0] : cookie;
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text, cookie: nextCookie };
}

try {
  const addr = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  // 1. Unauthenticated admin access rejected
  const unauthAdmin = await request(baseUrl, '/api/admin/students');
  assert.equal(unauthAdmin.status, 401, 'Debe rechazar admin sin sesión');

  // 2. Non-numeric cedula and mismatched password rejected
  const badFmt = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: 'abc123', password: 'abc123' },
  });
  assert.equal(badFmt.status, 400, 'Debe rechazar cédula no numérica');

  const badPass = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: '1001001001', password: 'otra' },
  });
  assert.equal(badPass.status, 401, 'Debe rechazar contraseña distinta a la cédula');

  // 3. Register student #1 and save progress
  const s1Login = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: '1001001001', password: '1001001001', displayName: 'Ana Pérez' },
  });
  assert.equal(s1Login.status, 200);
  assert.equal(s1Login.json.role, 'student');
  assert.equal(s1Login.json.isNew, true);
  assert.ok(s1Login.cookie, 'Debe entregar cookie de sesión');

  const sampleSave = {
    version: 1,
    playerName: 'Ana Pérez',
    zoneId: 'pradera',
    playerX: 12,
    playerY: 5,
    playerFacing: 'down',
    starterChosen: true,
    team: [{ uid: 'cal_1', speciesId: 'calorix', level: 5, xp: 10, nextLevelXp: 50, maxHp: 90, hp: 90, atk: 25, def: 20, spd: 20 }],
    storage: [],
    seenSpecies: ['calorix'],
    caughtSpecies: ['calorix'],
    defeatedTrainers: [],
    badges: [],
    inventory: { termobolas: 8, pociones: 4, elixires: 2 },
    statsByTopic: {
      ley_cero_primera: { answered: 5, correct: 4 },
      gases_ideales_reales: { answered: 0, correct: 0 },
      procesos_fases: { answered: 0, correct: 0 },
      flujo_estacionario: { answered: 0, correct: 0 },
      segunda_ley_entropia: { answered: 0, correct: 0 },
      ciclos_maquinas: { answered: 0, correct: 0 },
    },
    reviewQueue: [],
    bestStreak: 4,
    currentStreak: 4,
    totalBattlesWon: 2,
  };

  const s1Save = await request(baseUrl, '/api/student/save', {
    method: 'POST',
    cookie: s1Login.cookie,
    body: { saveData: sampleSave },
  });
  assert.equal(s1Save.status, 200);

  // Re-login student #1 and verify persisted save
  const s1ReLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: '1001001001', password: '1001001001' },
  });
  assert.equal(s1ReLogin.status, 200);
  assert.equal(s1ReLogin.json.isNew, false);
  assert.equal(s1ReLogin.json.saveData?.zoneId, 'pradera');

  // 4. Register student #2
  const s2Login = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: '1002002002', password: '1002002002', displayName: 'Luis Díaz' },
  });
  assert.equal(s2Login.status, 200);

  // 5. Reject student #3 because maxStudents = 2
  const s3Blocked = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: '1003003003', password: '1003003003' },
  });
  assert.equal(s3Blocked.status, 403, 'Debe bloquear registro al superar el cupo máximo');

  // 6. Reject wrong admin password
  const badAdmin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: 'Juselebe', password: 'wrong' },
  });
  assert.equal(badAdmin.status, 401);

  // 7. Login as teacher admin Juselebe / 1098711808
  const adminLogin = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: 'Juselebe', password: '1098711808' },
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.json.role, 'admin');

  const adminList = await request(baseUrl, '/api/admin/students', {
    cookie: adminLogin.cookie,
  });
  assert.equal(adminList.status, 200);
  assert.equal(adminList.json.count, 2);
  const ana = adminList.json.students.find((s) => s.cedula === '1001001001');
  assert.equal(ana.answeredCount, 5);
  assert.equal(ana.correctCount, 4);
  assert.equal(ana.accuracyPct, 80);

  const csvRes = await request(baseUrl, '/api/admin/export.csv', {
    cookie: adminLogin.cookie,
  });
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.text.includes('1001001001'));
  assert.ok(csvRes.text.includes('Ana Pérez'));

  // Delete student #2 and verify student #3 can now register
  const delRes = await request(baseUrl, '/api/admin/students/1002002002', {
    method: 'DELETE',
    cookie: adminLogin.cookie,
  });
  assert.equal(delRes.status, 200);

  const s3Allowed = await request(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { username: '1003003003', password: '1003003003' },
  });
  assert.equal(s3Allowed.status, 200);

  console.log('✔ Todas las pruebas de backend, cupo, persistencia y panel docente pasaron.');
} finally {
  await app.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
