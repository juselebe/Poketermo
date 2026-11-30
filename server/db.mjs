import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createDb(dataDir = path.resolve('data'), maxStudents = 300) {
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'poketermo.db');
  const db = new DatabaseSync(dbPath);

  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS students (
      cedula TEXT PRIMARY KEY,
      display_name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL,
      last_saved_at TEXT NOT NULL,
      login_count INTEGER NOT NULL DEFAULT 1,
      zone_id TEXT NOT NULL DEFAULT 'lab',
      answered_count INTEGER NOT NULL DEFAULT 0,
      correct_count INTEGER NOT NULL DEFAULT 0,
      best_streak INTEGER NOT NULL DEFAULT 0,
      battles_won INTEGER NOT NULL DEFAULT 0,
      caught_count INTEGER NOT NULL DEFAULT 0,
      has_badge INTEGER NOT NULL DEFAULT 0,
      stats_by_topic_json TEXT NOT NULL DEFAULT '{}',
      save_json TEXT
    );
    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cedula TEXT NOT NULL,
      event TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const stmtCount = db.prepare('SELECT COUNT(*) AS cnt FROM students');
  const stmtGet = db.prepare('SELECT * FROM students WHERE cedula = ?');
  const stmtInsertStudent = db.prepare(`
    INSERT INTO students (
      cedula, display_name, created_at, last_login_at, last_saved_at, login_count
    ) VALUES (?, ?, ?, ?, ?, 1)
  `);
  const stmtUpdateLogin = db.prepare(`
    UPDATE students
    SET last_login_at = ?,
        login_count = login_count + 1,
        display_name = CASE WHEN ? != '' THEN ? ELSE display_name END
    WHERE cedula = ?
  `);
  const stmtSaveProgress = db.prepare(`
    UPDATE students
    SET last_saved_at = ?,
        display_name = CASE WHEN ? != '' THEN ? ELSE display_name END,
        zone_id = ?,
        answered_count = ?,
        correct_count = ?,
        best_streak = ?,
        battles_won = ?,
        caught_count = ?,
        has_badge = ?,
        stats_by_topic_json = ?,
        save_json = ?
    WHERE cedula = ?
  `);
  const stmtListAdmin = db.prepare(`
    SELECT cedula, display_name, created_at, last_login_at, last_saved_at,
           login_count, zone_id, answered_count, correct_count, best_streak,
           battles_won, caught_count, has_badge, stats_by_topic_json
    FROM students
    ORDER BY last_login_at DESC
  `);
  const stmtLogsByCedula = db.prepare(`
    SELECT id, event, detail, created_at
    FROM activity_log
    WHERE cedula = ?
    ORDER BY id DESC
    LIMIT 30
  `);
  const stmtDeleteStudent = db.prepare('DELETE FROM students WHERE cedula = ?');
  const stmtDeleteLogs = db.prepare('DELETE FROM activity_log WHERE cedula = ?');
  const stmtLog = db.prepare(
    'INSERT INTO activity_log (cedula, event, detail, created_at) VALUES (?, ?, ?, ?)'
  );

  function nowIso() {
    return new Date().toISOString();
  }

  function getStudentCount() {
    const row = stmtCount.get();
    return Number(row?.cnt ?? 0);
  }

  function getStudent(cedula) {
    return stmtGet.get(cedula) ?? null;
  }

  function loginOrRegisterStudent(cedula, displayName = '') {
    const cleanName = String(displayName || '').trim().slice(0, 60);
    const now = nowIso();

    db.exec('BEGIN IMMEDIATE');
    try {
      const existing = stmtGet.get(cedula);
      if (existing) {
        stmtUpdateLogin.run(now, cleanName, cleanName, cedula);
        stmtLog.run(cedula, 'login', 'Inicio de sesión de estudiante', now);
        const updated = stmtGet.get(cedula);
        db.exec('COMMIT');
        return { ok: true, isNew: false, student: updated };
      }

      const count = getStudentCount();
      if (count >= maxStudents) {
        db.exec('ROLLBACK');
        return {
          ok: false,
          code: 'MAX_STUDENTS_REACHED',
          error: `Se alcanzó el límite máximo de ${maxStudents} estudiantes registrados.`,
        };
      }

      stmtInsertStudent.run(cedula, cleanName, now, now, now);
      stmtLog.run(cedula, 'register', 'Registro inicial de estudiante', now);
      const created = stmtGet.get(cedula);
      db.exec('COMMIT');
      return { ok: true, isNew: true, student: created };
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore rollback error
      }
      throw err;
    }
  }

  function saveStudentProgress(cedula, saveData) {
    const existing = stmtGet.get(cedula);
    if (!existing) return { ok: false, error: 'Estudiante no encontrado.' };

    const now = nowIso();
    const statsByTopic = saveData?.statsByTopic && typeof saveData.statsByTopic === 'object'
      ? saveData.statsByTopic
      : {};

    let answered = 0;
    let correct = 0;
    for (const bucket of Object.values(statsByTopic)) {
      if (bucket && typeof bucket === 'object') {
        answered += Number(bucket.answered || 0);
        correct += Number(bucket.correct || 0);
      }
    }

    const playerName = String(saveData?.playerName || '').trim().slice(0, 60);
    const displayNameUpdate = playerName && playerName !== 'Estudiante' && playerName !== cedula
      ? playerName
      : '';
    const zoneId = String(saveData?.zoneId || 'lab').slice(0, 32);
    const bestStreak = Number(saveData?.bestStreak || 0);
    const battlesWon = Number(saveData?.totalBattlesWon || 0);
    const caughtCount = Array.isArray(saveData?.caughtSpecies) ? saveData.caughtSpecies.length : 0;
    const hasBadge = Array.isArray(saveData?.badges) && saveData.badges.length > 0 ? 1 : 0;
    const serializedSave = JSON.stringify(saveData);

    stmtSaveProgress.run(
      now,
      displayNameUpdate,
      displayNameUpdate,
      zoneId,
      answered,
      correct,
      bestStreak,
      battlesWon,
      caughtCount,
      hasBadge,
      JSON.stringify(statsByTopic),
      serializedSave,
      cedula
    );

    if (battlesWon > Number(existing.battles_won || 0)) {
      stmtLog.run(cedula, 'battle_win', `Zona: ${zoneId}, batallas ganadas: ${battlesWon}`, now);
    } else if (hasBadge && !existing.has_badge) {
      stmtLog.run(cedula, 'badge', 'Obtuvo la Medalla de Carnot', now);
    }

    return { ok: true, lastSavedAt: now };
  }

  function mapStudentRow(row) {
    let statsByTopic = {};
    try {
      statsByTopic = JSON.parse(row.stats_by_topic_json || '{}');
    } catch {
      statsByTopic = {};
    }
    const answered = Number(row.answered_count || 0);
    const correct = Number(row.correct_count || 0);
    return {
      cedula: row.cedula,
      displayName: row.display_name || '',
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      lastSavedAt: row.last_saved_at,
      loginCount: Number(row.login_count || 0),
      zoneId: row.zone_id || 'lab',
      answeredCount: answered,
      correctCount: correct,
      accuracyPct: answered > 0 ? Math.round((correct / answered) * 100) : 0,
      bestStreak: Number(row.best_streak || 0),
      battlesWon: Number(row.battles_won || 0),
      caughtCount: Number(row.caught_count || 0),
      hasBadge: Boolean(row.has_badge),
      statsByTopic,
    };
  }

  function listStudentsForAdmin() {
    const rows = stmtListAdmin.all();
    const students = rows.map(mapStudentRow);

    let totalAnswered = 0;
    let totalCorrect = 0;
    let totalBadges = 0;
    for (const s of students) {
      totalAnswered += s.answeredCount;
      totalCorrect += s.correctCount;
      if (s.hasBadge) totalBadges += 1;
    }

    return {
      maxStudents,
      count: students.length,
      summary: {
        totalAnswered,
        totalCorrect,
        avgAccuracyPct: totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0,
        totalBadges,
      },
      students,
    };
  }

  function getStudentDetailForAdmin(cedula) {
    const row = stmtGet.get(cedula);
    if (!row) return null;
    let saveData = null;
    if (row.save_json) {
      try {
        saveData = JSON.parse(row.save_json);
      } catch {
        saveData = null;
      }
    }
    const logs = stmtLogsByCedula.all(cedula);
    return {
      student: mapStudentRow(row),
      team: Array.isArray(saveData?.team) ? saveData.team : [],
      logs,
    };
  }

  function deleteStudent(cedula) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const info = stmtDeleteStudent.run(cedula);
      stmtDeleteLogs.run(cedula);
      db.exec('COMMIT');
      return Number(info?.changes ?? 0) > 0;
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // ignore
      }
      throw err;
    }
  }

  function csvCell(val) {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function exportStudentsCsv() {
    const { students } = listStudentsForAdmin();
    const headers = [
      'Cedula',
      'Nombre',
      'Ingresos',
      'PrimerRegistro',
      'UltimoIngreso',
      'UltimoGuardado',
      'ZonaActual',
      'PreguntasRespondidas',
      'RespuestasCorrectas',
      'PrecisionPorcentaje',
      'MejorRacha',
      'BatallasGanadas',
      'TermomonCapturados',
      'MedallaCarnot',
    ];
    const lines = [headers.join(',')];
    for (const s of students) {
      lines.push(
        [
          s.cedula,
          s.displayName,
          s.loginCount,
          s.createdAt,
          s.lastLoginAt,
          s.lastSavedAt,
          s.zoneId,
          s.answeredCount,
          s.correctCount,
          s.accuracyPct,
          s.bestStreak,
          s.battlesWon,
          s.caughtCount,
          s.hasBadge ? 'Si' : 'No',
        ]
          .map(csvCell)
          .join(',')
      );
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  function close() {
    db.close();
  }

  return {
    getStudentCount,
    getStudent,
    loginOrRegisterStudent,
    saveStudentProgress,
    listStudentsForAdmin,
    getStudentDetailForAdmin,
    deleteStudent,
    exportStudentsCsv,
    close,
  };
}
