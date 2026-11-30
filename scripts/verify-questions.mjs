import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_TOPICS = [
  'ley_cero_primera',
  'gases_ideales_reales',
  'procesos_fases',
  'flujo_estacionario',
  'segunda_ley_entropia',
  'ciclos_maquinas',
];

const REQUIRED_DIFFS = ['facil', 'medio', 'dificil'];

const VALID_DIAGRAMS = new Set([
  'pv_isobaric',
  'pv_isothermal',
  'pv_adiabatic',
  'ts_dome',
  'turbine',
  'compressor',
  'pump',
  'nozzle',
  'throttle',
  'carnot',
]);

const filePath = path.resolve('src/data/questions.json');
const raw = fs.readFileSync(filePath, 'utf8');
const questions = JSON.parse(raw);

if (!Array.isArray(questions)) {
  throw new Error('questions.json debe contener un arreglo JSON.');
}

const errors = [];
const ids = new Set();
const prompts = new Set();
const counts = {};

for (const t of REQUIRED_TOPICS) {
  counts[t] = { total: 0, facil: 0, medio: 0, dificil: 0 };
}

questions.forEach((q, idx) => {
  const tag = `[#${idx} id=${q?.id ?? '?'}]`;

  if (!q || typeof q !== 'object') {
    errors.push(`${tag} No es un objeto válido.`);
    return;
  }

  if (!q.id || typeof q.id !== 'string') {
    errors.push(`${tag} Falta id válido.`);
  } else if (ids.has(q.id)) {
    errors.push(`${tag} ID duplicado: ${q.id}`);
  } else {
    ids.add(q.id);
  }

  if (!REQUIRED_TOPICS.includes(q.topic)) {
    errors.push(`${tag} Topic inválido: ${q.topic}`);
  }

  if (!REQUIRED_DIFFS.includes(q.difficulty)) {
    errors.push(`${tag} Difficulty inválida: ${q.difficulty}`);
  }

  if (!q.prompt || typeof q.prompt !== 'string' || q.prompt.trim().length < 10) {
    errors.push(`${tag} Enunciado vacío o demasiado corto.`);
  } else if (prompts.has(q.prompt.trim())) {
    errors.push(`${tag} Enunciado duplicado.`);
  } else {
    prompts.add(q.prompt.trim());
  }

  if (!Array.isArray(q.options) || q.options.length !== 4) {
    errors.push(`${tag} Debe tener exactamente 4 opciones.`);
  } else {
    q.options.forEach((opt, oIdx) => {
      if (typeof opt !== 'string' || opt.trim().length === 0) {
        errors.push(`${tag} Opción ${oIdx} vacía.`);
      }
    });
  }

  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
    errors.push(`${tag} correctIndex inválido: ${q.correctIndex}`);
  }

  if (!q.formula || typeof q.formula !== 'string' || q.formula.trim().length === 0) {
    errors.push(`${tag} Falta formula.`);
  }

  if (!q.explanation || typeof q.explanation !== 'string' || q.explanation.trim().length < 10) {
    errors.push(`${tag} Falta explanation clara.`);
  }

  if (q.diagram !== undefined && !VALID_DIAGRAMS.has(q.diagram)) {
    errors.push(`${tag} Diagrama desconocido: ${q.diagram}`);
  }

  if (counts[q.topic] && REQUIRED_DIFFS.includes(q.difficulty)) {
    counts[q.topic].total += 1;
    counts[q.topic][q.difficulty] += 1;
  }
});

if (questions.length < 72) {
  errors.push(`Se requieren al menos 72 preguntas; encontradas ${questions.length}.`);
}

for (const t of REQUIRED_TOPICS) {
  const c = counts[t];
  if (c.total < 12) {
    errors.push(`Tema ${t} tiene ${c.total} preguntas (mínimo 12).`);
  }
  for (const d of REQUIRED_DIFFS) {
    if (c[d] < 4) {
      errors.push(`Tema ${t} (${d}) tiene ${c[d]} preguntas (mínimo 4).`);
    }
  }
}

console.log(`Total de preguntas verificadas: ${questions.length}`);
console.table(counts);

if (errors.length > 0) {
  console.error('Errores encontrados:');
  for (const err of errors) console.error(' - ' + err);
  process.exit(1);
}

console.log('✔ Todas las preguntas cumplen el esquema y cobertura curricular.');
