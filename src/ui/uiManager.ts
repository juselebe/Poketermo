import {
  deleteAdminStudent,
  fetchAdminStudentDetail,
  fetchAdminStudents,
  fetchMe,
  login,
  logout,
  type AdminStudentRow,
  type AdminStudentsResponse,
} from '../api/client';
import { BattleEngine } from '../battle/battleEngine';
import { applyXpGain, CREATURES, CREATURE_MAP, getTypeMultiplier } from '../data/creatures';
import { FORMULA_SECTIONS, THERMO_CONSTANTS } from '../data/formulas';
import { getCreatureSpriteDataUrl } from '../engine/creatureSprites';
import { audio } from '../engine/audio';
import { OverworldEngine } from '../engine/overworld';
import { GameStateManager, type SyncStatus } from '../state/gameState';
import {
  DIFFICULTY_LABELS,
  TOPIC_LABELS,
  TYPE_LABELS,
  type Direction,
  type MoveSpec,
  type NpcDef,
  type TopicId,
  type WildEncounterEntry,
  type ZoneMap,
} from '../types';
import { ZONES } from '../world/maps';
import { renderDiagramSvg } from './diagrams';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class PoketermoApp {
  private root: HTMLElement;
  private state: GameStateManager;
  private battle: BattleEngine;
  private overworld: OverworldEngine | null = null;

  private sessionRole: 'none' | 'student' | 'admin' = 'none';
  private sessionUser = '';
  private adminSearch = '';
  private adminSort: 'recent' | 'accuracy' | 'answered' | 'cedula' = 'recent';
  private adminData: AdminStudentsResponse | null = null;

  private modalKind: 'none' | 'starter' | 'team' | 'termodex' | 'formulas' | 'report' = 'none';
  private activeFormulaTab: TopicId | 'constantes' = 'ley_cero_primera';

  private dialogueQueue: Array<{ speaker: string; text: string }> = [];
  private pendingTrainerAfterDialogue: NpcDef | null = null;

  // Battle UI sub-state
  private battleScreen:
    | 'closed'
    | 'menu'
    | 'bag'
    | 'switch'
    | 'question'
    | 'feedback'
    | 'finished' = 'closed';
  private battleLogText = '';
  private battleSubHeader = '';
  private feedbackData: {
    correct: boolean;
    formula: string;
    explanation: string;
    chosenText: string;
    correctText: string;
    onContinue: () => void;
  } | null = null;
  private battleEndMessage = '';

  constructor(root: HTMLElement) {
    this.root = root;
    this.state = new GameStateManager();
    this.state.onSyncStatusChange = (status) => this.updateSyncPill(status);
    this.battle = new BattleEngine(this.state);
    window.addEventListener('keydown', this.handleGlobalKeyDown);
    void this.initSession();
  }

  private async initSession(): Promise<void> {
    this.root.innerHTML = `<div class="login-card"><p class="login-subtitle">Cargando sesión de Poketermo...</p></div>`;
    try {
      const info = await fetchMe();
      if (!info.authenticated) {
        this.sessionRole = 'none';
        this.sessionUser = '';
        this.renderLoginScreen(info.studentsCount, info.maxStudents);
        return;
      }
      if (info.role === 'admin') {
        this.sessionRole = 'admin';
        this.sessionUser = info.username || 'Docente';
        await this.renderAdminDashboard();
        return;
      }
      this.sessionRole = 'student';
      this.sessionUser = info.cedula || info.username || '';
      this.state.hydrateForStudent(
        this.sessionUser,
        info.displayName || '',
        info.saveData ?? null
      );
      this.renderTitleScreen();
    } catch {
      this.renderLoginScreen(0, 300, 'No se pudo conectar con el servidor. Verifica que esté activo.');
    }
  }

  private renderLoginScreen(studentsCount: number, maxStudents: number, initialError = ''): void {
    this.overworld?.destroy();
    this.overworld = null;
    this.root.innerHTML = `
      <div class="login-card">
        <div style="text-align:center">
          <div class="title-badge">RPG Educativo · Ingeniería</div>
        </div>
        <h1>POKETERMO</h1>
        <p class="login-subtitle">
          Inicia sesión para guardar tu progreso en Termodinámica.
        </p>

        <form class="login-form" id="login-form">
          <div class="field-group">
            <label for="input-username">Usuario o número de cédula</label>
            <input class="field-input" id="input-username" type="text" autocomplete="username" placeholder="Ej: 1098765432" required />
          </div>
          <div class="field-group">
            <label for="input-password">Contraseña</label>
            <input class="field-input" id="input-password" type="password" autocomplete="current-password" placeholder="Para estudiantes: tu misma cédula" required />
          </div>
          <div class="field-group">
            <label for="input-name">Nombre completo (opcional para estudiantes)</label>
            <input class="field-input" id="input-name" type="text" maxlength="60" placeholder="Ej: Laura Gómez" />
          </div>
          <div id="login-error" class="alert-error ${initialError ? '' : 'hidden'}">${esc(initialError)}</div>
          <button type="submit" class="btn-primary" id="btn-login">Ingresar</button>
        </form>

        <div class="login-hint">
          <strong>Estudiantes:</strong> escribe tu número de cédula (solo números) tanto en <em>Usuario</em> como en <em>Contraseña</em>.<br/>
          <strong>Cupo del curso:</strong> ${studentsCount} / ${maxStudents} estudiantes registrados.
        </div>
      </div>
    `;

    const form = this.root.querySelector('#login-form') as HTMLFormElement;
    const errEl = this.root.querySelector('#login-error') as HTMLElement;
    const submitBtn = this.root.querySelector('#btn-login') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = (this.root.querySelector('#input-username') as HTMLInputElement).value.trim();
      const password = (this.root.querySelector('#input-password') as HTMLInputElement).value.trim();
      const displayName = (this.root.querySelector('#input-name') as HTMLInputElement).value.trim();

      errEl.classList.add('hidden');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Verificando...';

      try {
        const res = await login(username, password, displayName);
        audio.play('blip');
        if (res.role === 'admin') {
          this.sessionRole = 'admin';
          this.sessionUser = res.username || 'Docente';
          await this.renderAdminDashboard();
          return;
        }
        this.sessionRole = 'student';
        this.sessionUser = res.cedula || res.username || '';
        this.state.hydrateForStudent(
          this.sessionUser,
          res.displayName || displayName,
          res.saveData ?? null
        );
        this.renderTitleScreen();
      } catch (err) {
        errEl.textContent = err instanceof Error ? err.message : 'Error al iniciar sesión.';
        errEl.classList.remove('hidden');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Ingresar';
      }
    });
  }

  private async handleLogout(): Promise<void> {
    if (this.sessionRole === 'student') {
      await this.state.flushServerSync();
    }
    this.state.hydrateForPreview();
    this.overworld?.destroy();
    this.overworld = null;
    try {
      await logout();
    } catch {
      // ignore network error on logout
    }
    this.sessionRole = 'none';
    this.sessionUser = '';
    this.adminData = null;
    await this.initSession();
  }

  private async renderAdminDashboard(): Promise<void> {
    this.state.hydrateForPreview();
    this.overworld?.destroy();
    this.overworld = null;
    this.root.innerHTML = `<div class="admin-shell"><p style="color:#94a3b8;margin:0">Cargando registros de estudiantes...</p></div>`;

    try {
      this.adminData = await fetchAdminStudents();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error cargando registros.';
      this.root.innerHTML = `
        <div class="admin-shell">
          <div class="alert-error">${esc(msg)}</div>
          <div><button class="btn-secondary" id="admin-logout-btn">Cerrar sesión</button></div>
        </div>
      `;
      this.root.querySelector('#admin-logout-btn')?.addEventListener('click', () => void this.handleLogout());
      return;
    }

    this.drawAdminDashboard();
  }

  private drawAdminDashboard(): void {
    const data = this.adminData;
    if (!data) return;

    const query = this.adminSearch.trim().toLowerCase();
    let rows = data.students.filter((s) => {
      if (!query) return true;
      return (
        s.cedula.toLowerCase().includes(query) ||
        s.displayName.toLowerCase().includes(query)
      );
    });

    rows = [...rows].sort((a, b) => {
      switch (this.adminSort) {
        case 'accuracy':
          return b.accuracyPct - a.accuracyPct || b.answeredCount - a.answeredCount;
        case 'answered':
          return b.answeredCount - a.answeredCount;
        case 'cedula':
          return a.cedula.localeCompare(b.cedula);
        case 'recent':
        default:
          return b.lastLoginAt.localeCompare(a.lastLoginAt);
      }
    });

    this.root.innerHTML = `
      <div class="admin-shell">
        <div class="admin-header">
          <div>
            <div class="title-badge" style="margin-bottom:4px">Panel Docente · Poketermo</div>
            <h1>Registros de Estudiantes</h1>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <span class="badge-pill">Docente: ${esc(this.sessionUser)}</span>
            <button class="btn-secondary" id="admin-refresh-btn">Actualizar</button>
            <a class="btn-primary" href="/api/admin/export.csv" download="poketermo_registros_estudiantes.csv" style="text-decoration:none;display:inline-block">Exportar CSV</a>
            <button class="btn-secondary" id="admin-preview-btn">Probar juego</button>
            <button class="btn-danger" id="admin-logout-btn">Cerrar sesión</button>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Estudiantes registrados</div>
            <div class="kpi-value">${data.count} / ${data.maxStudents}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Preguntas respondidas</div>
            <div class="kpi-value">${data.summary.totalAnswered}</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Precisión promedio</div>
            <div class="kpi-value">${data.summary.avgAccuracyPct} %</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Medallas de Carnot</div>
            <div class="kpi-value">${data.summary.totalBadges}</div>
          </div>
        </div>

        <div class="admin-toolbar">
          <input class="field-input" id="admin-search" style="max-width:300px" type="search" placeholder="Buscar por cédula o nombre..." value="${esc(this.adminSearch)}" />
          <select class="field-input" id="admin-sort" style="max-width:230px">
            <option value="recent" ${this.adminSort === 'recent' ? 'selected' : ''}>Ordenar: Último ingreso</option>
            <option value="accuracy" ${this.adminSort === 'accuracy' ? 'selected' : ''}>Ordenar: Mayor precisión</option>
            <option value="answered" ${this.adminSort === 'answered' ? 'selected' : ''}>Ordenar: Más preguntas</option>
            <option value="cedula" ${this.adminSort === 'cedula' ? 'selected' : ''}>Ordenar: Cédula</option>
          </select>
        </div>

        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Estudiante</th>
                <th>Ingresos</th>
                <th>Última actividad</th>
                <th>Zona</th>
                <th>Precisión</th>
                <th>Racha</th>
                <th>Avance</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              ${
                rows.length === 0
                  ? `<tr><td colspan="8" style="text-align:center;color:#94a3b8;padding:18px">No hay estudiantes registrados todavía.</td></tr>`
                  : rows
                      .map(
                        (s) => `
                  <tr>
                    <td>
                      <strong>${esc(s.cedula)}</strong>
                      <div style="font-size:11.5px;color:#94a3b8">${s.displayName ? esc(s.displayName) : 'Sin nombre'}</div>
                    </td>
                    <td>${s.loginCount}</td>
                    <td>${esc(new Date(s.lastSavedAt || s.lastLoginAt).toLocaleString('es-ES'))}</td>
                    <td>${esc(ZONES[s.zoneId as keyof typeof ZONES]?.name ?? s.zoneId)}</td>
                    <td><strong>${s.correctCount}/${s.answeredCount}</strong> (${s.accuracyPct} %)</td>
                    <td>${s.bestStreak}</td>
                    <td>${s.caughtCount}/${CREATURES.length} ${s.hasBadge ? '· 🏅' : ''}</td>
                    <td>
                      <div style="display:flex;gap:6px">
                        <button class="btn-secondary admin-detail-btn" data-cedula="${esc(s.cedula)}" style="padding:4px 9px;font-size:12px">Detalle</button>
                        <button class="btn-danger admin-delete-btn" data-cedula="${esc(s.cedula)}" style="padding:4px 9px;font-size:12px">Eliminar</button>
                      </div>
                    </td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <div id="admin-modal-backdrop" class="overlay-backdrop hidden"></div>
    `;

    this.root.querySelector('#admin-refresh-btn')?.addEventListener('click', () => {
      void this.renderAdminDashboard();
    });
    this.root.querySelector('#admin-preview-btn')?.addEventListener('click', () => {
      this.state.hydrateForPreview();
      this.renderTitleScreen();
    });
    this.root.querySelector('#admin-logout-btn')?.addEventListener('click', () => {
      void this.handleLogout();
    });

    const searchInput = this.root.querySelector('#admin-search') as HTMLInputElement;
    searchInput.addEventListener('input', () => {
      this.adminSearch = searchInput.value;
      this.drawAdminDashboard();
      const refocused = this.root.querySelector('#admin-search') as HTMLInputElement | null;
      if (refocused) {
        refocused.focus();
        refocused.setSelectionRange(refocused.value.length, refocused.value.length);
      }
    });

    const sortSelect = this.root.querySelector('#admin-sort') as HTMLSelectElement;
    sortSelect.addEventListener('change', () => {
      this.adminSort = sortSelect.value as typeof this.adminSort;
      this.drawAdminDashboard();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.admin-detail-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        void this.openAdminStudentDetail(btn.dataset.cedula!);
      })
    );

    this.root.querySelectorAll<HTMLButtonElement>('.admin-delete-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        this.openAdminDeleteConfirm(btn.dataset.cedula!);
      })
    );
  }

  private async openAdminStudentDetail(cedula: string): Promise<void> {
    const backdrop = this.root.querySelector('#admin-modal-backdrop') as HTMLElement | null;
    if (!backdrop) return;
    backdrop.classList.remove('hidden');
    backdrop.innerHTML = `<div class="modal-card"><p style="margin:0;color:#94a3b8">Cargando detalle de ${esc(cedula)}...</p></div>`;

    try {
      const detail = await fetchAdminStudentDetail(cedula);
      const s: AdminStudentRow = detail.student;
      const topics = Object.keys(TOPIC_LABELS) as TopicId[];

      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h2>Detalle Estudiante: ${esc(s.cedula)} ${s.displayName ? `— ${esc(s.displayName)}` : ''}</h2>
            <button class="btn-secondary" id="admin-modal-close">Cerrar</button>
          </div>
          <div class="title-features" style="margin-bottom:14px">
            <div class="feature-pill"><strong>Precisión Global</strong>${s.correctCount}/${s.answeredCount} (${s.accuracyPct} %)</div>
            <div class="feature-pill"><strong>Mejor Racha</strong>${s.bestStreak} aciertos</div>
            <div class="feature-pill"><strong>Batallas & Termodex</strong>${s.battlesWon} ganadas · ${s.caughtCount}/${CREATURES.length}</div>
            <div class="feature-pill"><strong>Ingresos</strong>${s.loginCount} sesiones</div>
          </div>
          <h3 style="margin:8px 0;font-size:15px">Desempeño por unidad de Termodinámica</h3>
          ${topics
            .map((t) => {
              const bucket = s.statsByTopic[t] ?? { answered: 0, correct: 0 };
              const pct = bucket.answered > 0 ? Math.round((bucket.correct / bucket.answered) * 100) : 0;
              return `
                <div class="stat-row">
                  <div class="stat-row-top">
                    <span>${esc(TOPIC_LABELS[t])}</span>
                    <span><strong>${bucket.correct}/${bucket.answered}</strong> (${pct} %)</span>
                  </div>
                  <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            })
            .join('')}
          ${
            detail.team.length > 0
              ? `<h3 style="margin:12px 0 6px;font-size:15px">Equipo actual</h3>
                 <div style="display:flex;gap:8px;flex-wrap:wrap">
                  ${detail.team
                    .map((c) => {
                      const sp = CREATURE_MAP[c.speciesId];
                      return `<span class="badge-pill">${esc(sp?.name ?? c.speciesId)} Nv.${c.level} (${c.hp}/${c.maxHp} PS)</span>`;
                    })
                    .join('')}
                 </div>`
              : ''
          }
          <h3 style="margin:14px 0 6px;font-size:15px">Actividad reciente</h3>
          <div class="formula-box" style="max-height:150px;overflow-y:auto;font-size:12px">
            ${
              detail.logs.length === 0
                ? '<span style="color:#94a3b8">Sin eventos registrados.</span>'
                : detail.logs
                    .map(
                      (l) =>
                        `<div><strong>${esc(new Date(l.created_at).toLocaleString('es-ES'))}</strong> · ${esc(l.event)} — ${esc(l.detail)}</div>`
                    )
                    .join('')
            }
          </div>
        </div>
      `;
      backdrop.querySelector('#admin-modal-close')?.addEventListener('click', () => {
        backdrop.classList.add('hidden');
      });
    } catch (err) {
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="alert-error">${esc(err instanceof Error ? err.message : 'Error')}</div>
          <div style="margin-top:12px"><button class="btn-secondary" id="admin-modal-close">Cerrar</button></div>
        </div>
      `;
      backdrop.querySelector('#admin-modal-close')?.addEventListener('click', () => {
        backdrop.classList.add('hidden');
      });
    }
  }

  private openAdminDeleteConfirm(cedula: string): void {
    const backdrop = this.root.querySelector('#admin-modal-backdrop') as HTMLElement | null;
    if (!backdrop) return;
    backdrop.classList.remove('hidden');
    backdrop.innerHTML = `
      <div class="modal-card" style="max-width:460px">
        <div class="modal-header">
          <h2>Eliminar registro</h2>
        </div>
        <p style="margin-top:0;color:#cbd5e1">
          ¿Seguro que deseas eliminar el registro del estudiante <strong>${esc(cedula)}</strong>?
          Esta acción liberará su cupo dentro de los ${this.adminData?.maxStudents ?? 300} disponibles.
        </p>
        <div style="display:flex;justify-content:flex-end;gap:10px">
          <button class="btn-secondary" id="admin-cancel-delete">Cancelar</button>
          <button class="btn-danger" id="admin-confirm-delete">Sí, eliminar</button>
        </div>
      </div>
    `;
    backdrop.querySelector('#admin-cancel-delete')?.addEventListener('click', () => {
      backdrop.classList.add('hidden');
    });
    backdrop.querySelector('#admin-confirm-delete')?.addEventListener('click', async () => {
      try {
        await deleteAdminStudent(cedula);
        backdrop.classList.add('hidden');
        await this.renderAdminDashboard();
      } catch (err) {
        backdrop.innerHTML = `
          <div class="modal-card" style="max-width:460px">
            <div class="alert-error">${esc(err instanceof Error ? err.message : 'Error al eliminar')}</div>
            <div style="margin-top:12px"><button class="btn-secondary" id="admin-cancel-delete">Cerrar</button></div>
          </div>
        `;
        backdrop.querySelector('#admin-cancel-delete')?.addEventListener('click', () => {
          backdrop.classList.add('hidden');
        });
      }
    });
  }

  private handleGlobalKeyDown = (e: KeyboardEvent) => {
    if (this.battleScreen === 'question' && this.battle.pending) {
      if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        e.preventDefault();
        this.submitQuestionAnswer(idx);
      }
      return;
    }

    if (this.battleScreen === 'feedback' && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      this.feedbackData?.onContinue();
      return;
    }

    if (this.dialogueQueue.length > 0 && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) {
      e.preventDefault();
      this.advanceDialogue();
      return;
    }

    if (!this.overworld || this.battleScreen !== 'closed' || this.dialogueQueue.length > 0) return;

    if (e.code === 'Escape' && this.modalKind !== 'none' && this.modalKind !== 'starter') {
      this.closeModal();
    } else if (e.code === 'KeyT' && this.modalKind === 'none') {
      this.openModal('termodex');
    } else if (e.code === 'KeyF' && this.modalKind === 'none') {
      this.openModal('formulas');
    } else if (e.code === 'KeyP' && this.modalKind === 'none') {
      this.openModal('report');
    } else if (e.code === 'KeyM') {
      this.toggleMute();
    }
  };

  private renderTitleScreen(): void {
    const hasSave = this.state.hasExistingSave();
    const isAdminPreview = this.sessionRole === 'admin';
    this.root.innerHTML = `
      <div class="title-screen">
        <div class="title-badge">RPG Educativo · Ingeniería</div>
        <h1>POKETERMO</h1>
        <div style="margin-bottom:10px">
          <span class="badge-pill">${
            isAdminPreview
              ? `Vista previa docente (${esc(this.sessionUser)})`
              : `Estudiante CC ${esc(this.sessionUser)} (${esc(this.state.data.playerName)})`
          }</span>
        </div>
        <p>
          Explora un mundo 2D al estilo clásico, captura <strong>15 Termomon</strong> y vence a entrenadores
          resolviendo desafíos reales de <strong>Termodinámica</strong>: Leyes, Gases Ideales y Reales,
          Turbinas, Compresores, Bombas, Entropía y Ciclos de Potencia.
        </p>
        <div class="title-actions">
          ${
            hasSave
              ? `<button id="btn-continue" class="btn-primary">Continuar aventura</button>`
              : ''
          }
          <button id="btn-new-game" class="${hasSave ? 'btn-secondary' : 'btn-primary'}">
            ${hasSave ? 'Reiniciar aventura' : 'Comenzar aventura'}
          </button>
          ${
            isAdminPreview
              ? `<button id="btn-back-admin" class="btn-secondary">Volver al Panel Docente</button>`
              : `<button id="btn-logout-title" class="btn-danger">Cerrar sesión</button>`
          }
        </div>
        <div class="title-features">
          <div class="feature-pill">
            <strong>Exploración WASD / Flechas</strong>
            5 zonas temáticas conectadas desde el Laboratorio hasta el Gimnasio.
          </div>
          <div class="feature-pill">
            <strong>Combate por Dificultad</strong>
            Ataques fáciles (concepto), medios (análisis) y difíciles (cálculo).
          </div>
          <div class="feature-pill">
            <strong>Formulario & Reporte</strong>
            Consulta ecuaciones en batalla y guarda tu avance automáticamente.
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#btn-continue')?.addEventListener('click', () => {
      audio.play('blip');
      this.mountGameShell();
    });

    this.root.querySelector('#btn-new-game')?.addEventListener('click', () => {
      audio.play('blip');
      this.state.resetNewGame();
      this.mountGameShell();
      this.openModal('starter');
    });

    this.root.querySelector('#btn-back-admin')?.addEventListener('click', () => {
      void this.renderAdminDashboard();
    });

    this.root.querySelector('#btn-logout-title')?.addEventListener('click', () => {
      void this.handleLogout();
    });
  }

  private mountGameShell(): void {
    this.root.innerHTML = `
      <div class="game-shell">
        <header class="hud-bar">
          <div class="hud-zone">
            <div class="hud-zone-name" id="hud-zone-name"></div>
            <div class="hud-zone-sub" id="hud-zone-sub"></div>
          </div>
          <div class="hud-team-strip" id="hud-team-strip"></div>
          <div class="hud-buttons">
            <span class="badge-pill" id="hud-user"></span>
            <span class="sync-pill" id="hud-sync">Guardado</span>
            <span class="badge-pill" id="hud-badge">0 Medallas</span>
            <button class="btn-secondary" id="btn-team">Equipo</button>
            <button class="btn-secondary" id="btn-dex">Termodex (T)</button>
            <button class="btn-secondary" id="btn-formulas">Formulario (F)</button>
            <button class="btn-secondary" id="btn-report">Reporte (P)</button>
            <button class="btn-secondary" id="btn-mute"></button>
            <button class="btn-danger" id="btn-reset" title="Salir de la partida">${
              this.sessionRole === 'admin' ? 'Volver al Panel' : 'Salir'
            }</button>
          </div>
        </header>

        <div class="stage-wrapper">
          <canvas id="game-canvas" width="832" height="576"></canvas>
          <div id="dialogue-box" class="dialogue-box hidden">
            <div class="dialogue-speaker" id="dialogue-speaker"></div>
            <div class="dialogue-text" id="dialogue-text"></div>
            <div class="dialogue-footer">
              <button class="btn-primary" id="btn-dialogue-next">Continuar (Enter / E)</button>
            </div>
          </div>
        </div>

        <footer class="controls-bar">
          <div>
            <strong>Controles:</strong> WASD o Flechas = Mover &nbsp;|&nbsp; <strong>E / Espacio</strong> = Hablar / Curar &nbsp;|&nbsp;
            <strong>F</strong> = Formulario &nbsp;|&nbsp; <strong>T</strong> = Termodex &nbsp;|&nbsp; <strong>P</strong> = Reporte
          </div>
          <div class="touch-controls">
            <button class="dpad-btn" data-dir="left">◀</button>
            <button class="dpad-btn" data-dir="up">▲</button>
            <button class="dpad-btn" data-dir="down">▼</button>
            <button class="dpad-btn" data-dir="right">▶</button>
            <button class="btn-primary" id="btn-touch-interact" style="padding:5px 10px;font-size:12px;">Interactuar (E)</button>
          </div>
        </footer>
      </div>

      <div id="modal-backdrop" class="overlay-backdrop hidden"></div>
      <div id="battle-backdrop" class="overlay-backdrop hidden"></div>
    `;

    const canvas = this.root.querySelector('#game-canvas') as HTMLCanvasElement;
    this.overworld?.destroy();
    this.overworld = new OverworldEngine(canvas, {
      getPlayerPosition: () => ({
        zoneId: this.state.data.zoneId,
        x: this.state.data.playerX,
        y: this.state.data.playerY,
        facing: this.state.data.playerFacing,
      }),
      setPlayerPosition: (zoneId, x, y, facing) => {
        this.state.setPosition(zoneId, x, y, facing);
      },
      onZoneChanged: () => {
        this.refreshHud();
      },
      onWildEncounter: (zone, entry) => {
        this.startWildEncounter(zone, entry);
      },
      onInteractNpc: (npc) => {
        this.handleNpcInteraction(npc);
      },
      onInteractHealStation: () => {
        this.state.healAllTeam();
        this.refreshHud();
        this.showDialogue([
          {
            speaker: 'Estación de Equilibrio Térmico',
            text: '¡Sistema estabilizado! Todos tus Termomon recuperaron el 100 % de sus Puntos de Salud (PS).',
          },
        ]);
      },
      onInteractSign: (title, text) => {
        this.showDialogue([{ speaker: title, text }]);
      },
      isTrainerDefeated: (id) => this.state.data.defeatedTrainers.includes(id),
    });

    // Wire HUD buttons
    this.root.querySelector('#btn-team')?.addEventListener('click', () => this.openModal('team'));
    this.root.querySelector('#btn-dex')?.addEventListener('click', () => this.openModal('termodex'));
    this.root.querySelector('#btn-formulas')?.addEventListener('click', () => this.openModal('formulas'));
    this.root.querySelector('#btn-report')?.addEventListener('click', () => this.openModal('report'));
    this.root.querySelector('#btn-mute')?.addEventListener('click', () => this.toggleMute());
    this.root.querySelector('#btn-reset')?.addEventListener('click', () => {
      void (async () => {
        await this.state.flushServerSync();
        this.overworld?.destroy();
        this.overworld = null;
        if (this.sessionRole === 'admin') {
          await this.renderAdminDashboard();
        } else {
          this.renderTitleScreen();
        }
      })();
    });

    this.root.querySelector('#btn-dialogue-next')?.addEventListener('click', () => this.advanceDialogue());
    this.root.querySelector('#btn-touch-interact')?.addEventListener('click', () => {
      this.overworld?.triggerInteract();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir as Direction;
      const start = () => this.overworld?.setDirectionInput(dir);
      const stop = () => this.overworld?.setDirectionInput(null);
      btn.addEventListener('mousedown', start);
      btn.addEventListener('mouseup', stop);
      btn.addEventListener('mouseleave', stop);
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        start();
      });
      btn.addEventListener('touchend', stop);
    });

    this.refreshHud();
    this.overworld.start();

    if (!this.state.data.starterChosen) {
      this.openModal('starter');
    }
  }

  private toggleMute(): void {
    audio.setMuted(!audio.isMuted());
    this.refreshHud();
  }

  private updateSyncPill(status: SyncStatus): void {
    const pill = this.root.querySelector('#hud-sync');
    if (!pill) return;
    pill.classList.remove('saving', 'error');
    if (status === 'saving') {
      pill.textContent = 'Guardando...';
      pill.classList.add('saving');
    } else if (status === 'error') {
      pill.textContent = 'Error al guardar';
      pill.classList.add('error');
    } else if (status === 'preview') {
      pill.textContent = 'Vista previa';
    } else {
      pill.textContent = 'Guardado';
    }
  }

  private refreshHud(): void {
    const zone = ZONES[this.state.data.zoneId];
    const zName = this.root.querySelector('#hud-zone-name');
    const zSub = this.root.querySelector('#hud-zone-sub');
    if (zName) zName.textContent = zone.name;
    if (zSub) zSub.textContent = zone.subtitle;

    const userEl = this.root.querySelector('#hud-user');
    if (userEl) {
      userEl.textContent =
        this.sessionRole === 'admin' ? 'Vista previa' : `CC ${this.sessionUser}`;
    }
    this.updateSyncPill(this.state.syncStatus);

    const badgeEl = this.root.querySelector('#hud-badge');
    if (badgeEl) {
      const count = this.state.data.badges.length;
      badgeEl.textContent = count > 0 ? `🏅 ${this.state.data.badges.join(', ')}` : '0 Medallas';
    }

    const muteBtn = this.root.querySelector('#btn-mute');
    if (muteBtn) {
      muteBtn.textContent = audio.isMuted() ? '🔇 Sonido: OFF (M)' : '🔊 Sonido: ON (M)';
    }

    const strip = this.root.querySelector('#hud-team-strip');
    if (strip) {
      strip.innerHTML = this.state.data.team
        .slice(0, 6)
        .map((c) => {
          const sp = CREATURE_MAP[c.speciesId];
          const pct = Math.max(0, Math.round((c.hp / c.maxHp) * 100));
          const color = pct <= 25 ? '#ef4444' : pct <= 55 ? '#fbbf24' : '#22c55e';
          return `
            <div class="mini-mon" title="${esc(sp.name)} Nv.${c.level} (${c.hp}/${c.maxHp} PS)">
              <img src="${getCreatureSpriteDataUrl(c.speciesId)}" alt="${esc(sp.name)}" />
              <div>
                <div style="font-weight:700">${esc(sp.name)} <span style="color:#94a3b8">N${c.level}</span></div>
                <div class="mini-hp-bar"><div class="mini-hp-fill" style="width:${pct}%;background:${color}"></div></div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  private syncPauseState(): void {
    const paused =
      this.modalKind !== 'none' ||
      this.dialogueQueue.length > 0 ||
      this.battleScreen !== 'closed';
    this.overworld?.setPaused(paused);
  }

  private showDialogue(items: Array<{ speaker: string; text: string }>, onCompleteTrainer?: NpcDef): void {
    this.dialogueQueue = [...items];
    this.pendingTrainerAfterDialogue = onCompleteTrainer ?? null;
    this.renderDialogueBox();
    this.syncPauseState();
  }

  private renderDialogueBox(): void {
    const box = this.root.querySelector('#dialogue-box');
    if (!box) return;
    if (this.dialogueQueue.length === 0) {
      box.classList.add('hidden');
      return;
    }
    const cur = this.dialogueQueue[0];
    (this.root.querySelector('#dialogue-speaker') as HTMLElement).textContent = cur.speaker;
    (this.root.querySelector('#dialogue-text') as HTMLElement).textContent = cur.text;
    box.classList.remove('hidden');
  }

  private advanceDialogue(): void {
    audio.play('blip');
    this.dialogueQueue.shift();
    this.renderDialogueBox();
    if (this.dialogueQueue.length === 0 && this.pendingTrainerAfterDialogue) {
      const npc = this.pendingTrainerAfterDialogue;
      this.pendingTrainerAfterDialogue = null;
      this.startTrainerEncounter(npc);
    }
    this.syncPauseState();
  }

  private handleNpcInteraction(npc: NpcDef): void {
    if (npc.healsTeam) {
      this.state.healAllTeam();
      this.refreshHud();
      audio.play('heal');
    }

    if (npc.trainer && !this.state.data.defeatedTrainers.includes(npc.trainer.id)) {
      const msgs = npc.dialogue.map((text) => ({ speaker: `${npc.name} (${npc.role})`, text }));
      this.showDialogue(msgs, npc);
      return;
    }

    if (npc.trainer && this.state.data.defeatedTrainers.includes(npc.trainer.id)) {
      this.showDialogue([
        { speaker: npc.name, text: npc.trainer.victoryDialogue },
      ]);
      return;
    }

    this.showDialogue(
      npc.dialogue.map((text) => ({ speaker: `${npc.name} — ${npc.role}`, text }))
    );
  }

  /* ==================== MODALS ==================== */

  private openModal(kind: 'starter' | 'team' | 'termodex' | 'formulas' | 'report'): void {
    this.modalKind = kind;
    this.syncPauseState();
    this.renderModal();
  }

  private closeModal(): void {
    if (this.modalKind === 'starter' && !this.state.data.starterChosen) return;
    this.modalKind = 'none';
    const backdrop = this.root.querySelector('#modal-backdrop');
    backdrop?.classList.add('hidden');
    this.syncPauseState();
  }

  private renderModal(): void {
    const backdrop = this.root.querySelector('#modal-backdrop') as HTMLElement | null;
    if (!backdrop) return;
    if (this.modalKind === 'none') {
      backdrop.classList.add('hidden');
      return;
    }

    backdrop.classList.remove('hidden');

    if (this.modalKind === 'starter') {
      const starters = CREATURES.filter((c) => c.isStarter);
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h2>🧪 Elige tu Termomon inicial — Prof. Carnot</h2>
          </div>
          <p style="color:#cbd5e1;margin-top:0">
            Cada Termomon representa una rama clave de la Termodinámica. ¡Elige tu compañero para comenzar!
          </p>
          <div class="starter-grid">
            ${starters
              .map(
                (sp) => `
              <div class="starter-card">
                <img src="${getCreatureSpriteDataUrl(sp.id)}" alt="${esc(sp.name)}" />
                <div style="font-weight:700;font-size:17px">${esc(sp.name)}</div>
                <span class="type-chip type-${sp.type}">${TYPE_LABELS[sp.type]}</span>
                <div style="font-size:12px;color:#fbbf24;font-weight:600">${esc(sp.concept)}</div>
                <p style="font-size:12.5px;color:#94a3b8;margin:4px 0">${esc(sp.lore)}</p>
                <button class="btn-primary pick-starter-btn" data-id="${sp.id}">Elegir a ${esc(sp.name)}</button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      `;
      backdrop.querySelectorAll<HTMLButtonElement>('.pick-starter-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.play('capture');
          this.state.chooseStarter(btn.dataset.id!);
          this.refreshHud();
          this.closeModal();
          this.showDialogue([
            {
              speaker: 'Prof. Carnot',
              text: `¡Excelente elección! Recibiste 8 Termobolas y 4 Pociones. Sal por el sur hacia la Pradera Isotérmica y comienza a explorar.`,
            },
          ]);
        });
      });
      return;
    }

    if (this.modalKind === 'team') {
      const { team, storage, inventory } = this.state.data;
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h2>🎒 Equipo y Mochila</h2>
            <button class="btn-secondary" id="modal-close-btn">Cerrar (Esc)</button>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px;font-size:13px;color:#cbd5e1">
            <span>🔴 Termobolas: <strong>${inventory.termobolas}</strong></span>
            <span>🧪 Pociones (+50% PS): <strong>${inventory.pociones}</strong></span>
            <span>✨ Elixires (100% PS): <strong>${inventory.elixires}</strong></span>
          </div>
          <div class="dex-grid">
            ${team
              .map((c, idx) => {
                const sp = CREATURE_MAP[c.speciesId];
                const pct = Math.round((c.hp / c.maxHp) * 100);
                return `
                  <div class="dex-card">
                    <div class="dex-top">
                      <img src="${getCreatureSpriteDataUrl(c.speciesId)}" alt="${esc(sp.name)}" />
                      <div>
                        <strong>${esc(sp.name)}</strong> ${idx === 0 ? '<span style="color:#fbbf24">[Líder]</span>' : ''}
                        <div style="font-size:12px;color:#94a3b8">Nv. ${c.level} · ${TYPE_LABELS[sp.type]}</div>
                        <div style="font-size:12px">PS: ${c.hp}/${c.maxHp} (${pct}%)</div>
                      </div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                      ${
                        idx > 0
                          ? `<button class="btn-secondary team-lead-btn" data-idx="${idx}">Poner al frente</button>`
                          : ''
                      }
                      <button class="btn-secondary team-potion-btn" data-idx="${idx}" ${
                        inventory.pociones <= 0 || c.hp >= c.maxHp || c.hp <= 0 ? 'disabled' : ''
                      }>Usar Poción</button>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
          ${
            storage.length > 0
              ? `<h3 style="margin:16px 0 8px;font-size:15px">Caja de Almacenamiento (${storage.length})</h3>
                 <div class="dex-grid">
                  ${storage
                    .map((s, sIdx) => {
                      const sp = CREATURE_MAP[s.speciesId];
                      return `
                        <div class="dex-card">
                          <div class="dex-top">
                            <img src="${getCreatureSpriteDataUrl(s.speciesId)}" alt="${esc(sp.name)}" />
                            <div>
                              <strong>${esc(sp.name)}</strong>
                              <div style="font-size:12px;color:#94a3b8">Nv. ${s.level} · PS ${s.hp}/${s.maxHp}</div>
                            </div>
                          </div>
                          <button class="btn-secondary swap-storage-btn" data-sidx="${sIdx}">Intercambiar por el último del equipo</button>
                        </div>
                      `;
                    })
                    .join('')}
                 </div>`
              : ''
          }
        </div>
      `;
      backdrop.querySelector('#modal-close-btn')?.addEventListener('click', () => this.closeModal());
      backdrop.querySelectorAll<HTMLButtonElement>('.team-lead-btn').forEach((b) =>
        b.addEventListener('click', () => {
          this.state.swapTeamLead(Number(b.dataset.idx));
          this.refreshHud();
          this.renderModal();
        })
      );
      backdrop.querySelectorAll<HTMLButtonElement>('.team-potion-btn').forEach((b) =>
        b.addEventListener('click', () => {
          if (this.state.usePotionOn(Number(b.dataset.idx), false)) {
            audio.play('heal');
            this.refreshHud();
            this.renderModal();
          }
        })
      );
      backdrop.querySelectorAll<HTMLButtonElement>('.swap-storage-btn').forEach((b) =>
        b.addEventListener('click', () => {
          const teamLast = this.state.data.team.length - 1;
          this.state.swapTeamWithStorage(teamLast, Number(b.dataset.sidx));
          this.refreshHud();
          this.renderModal();
        })
      );
      return;
    }

    if (this.modalKind === 'termodex') {
      const seen = new Set(this.state.data.seenSpecies);
      const caught = new Set(this.state.data.caughtSpecies);
      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h2>📘 Termodex (${caught.size}/${CREATURES.length} capturados · ${seen.size} vistos)</h2>
            <button class="btn-secondary" id="modal-close-btn">Cerrar (Esc)</button>
          </div>
          <div class="dex-grid">
            ${CREATURES.map((sp) => {
              const isSeen = seen.has(sp.id);
              const isCaught = caught.has(sp.id);
              return `
                <div class="dex-card ${isSeen ? '' : 'unseen'}">
                  <div class="dex-top">
                    <img src="${getCreatureSpriteDataUrl(sp.id)}" alt="${esc(sp.name)}" />
                    <div>
                      <div><strong>#${String(sp.dexNumber).padStart(2, '0')} ${isSeen ? esc(sp.name) : '???'}</strong></div>
                      <span class="type-chip type-${sp.type}">${TYPE_LABELS[sp.type]}</span>
                      <div style="font-size:11px;margin-top:2px;color:${isCaught ? '#4ade80' : '#94a3b8'}">
                        ${isCaught ? '✔ Capturado' : isSeen ? '👁 Avistado' : 'Sin descubrir'}
                      </div>
                    </div>
                  </div>
                  <div style="font-weight:600;color:#fbbf24">${isSeen ? esc(sp.concept) : 'Explora nuevas zonas para descubrirlo'}</div>
                  <div style="color:#cbd5e1">${isSeen ? esc(sp.lore) : ''}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
      backdrop.querySelector('#modal-close-btn')?.addEventListener('click', () => this.closeModal());
      return;
    }

    if (this.modalKind === 'formulas') {
      const tabs: Array<{ id: TopicId | 'constantes'; label: string }> = [
        ...(Object.keys(TOPIC_LABELS) as TopicId[]).map((id) => ({ id, label: TOPIC_LABELS[id] })),
        { id: 'constantes', label: 'Constantes y Unidades' },
      ];

      let bodyHtml = '';
      if (this.activeFormulaTab === 'constantes') {
        bodyHtml = THERMO_CONSTANTS.map(
          (item) => `
          <div class="formula-box">
            <div style="font-weight:700;margin-bottom:4px">${esc(item.title)}</div>
            <div class="formula-pill">${esc(item.equation)}</div>
            <div style="font-size:12.5px;color:#cbd5e1;margin-top:5px">${esc(item.notes)}</div>
          </div>
        `
        ).join('');
      } else {
        const sec = FORMULA_SECTIONS.find((s) => s.topic === this.activeFormulaTab)!;
        bodyHtml = `
          <p style="margin:0 0 10px;color:#94a3b8;font-size:13px">${esc(sec.summary)}</p>
          ${sec.items
            .map(
              (item) => `
            <div class="formula-box">
              <div style="font-weight:700;margin-bottom:4px">${esc(item.title)}</div>
              <div class="formula-pill">${esc(item.equation)}</div>
              <div style="font-size:12.5px;color:#cbd5e1;margin-top:5px">${esc(item.notes)}</div>
            </div>
          `
            )
            .join('')}
        `;
      }

      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h2>📐 Formulario de Termodinámica (Consulta libre)</h2>
            <button class="btn-secondary" id="modal-close-btn">Cerrar (Esc)</button>
          </div>
          <div class="tabs-row">
            ${tabs
              .map(
                (t) =>
                  `<button class="tab-btn ${this.activeFormulaTab === t.id ? 'active' : ''}" data-tab="${t.id}">${esc(t.label)}</button>`
              )
              .join('')}
          </div>
          ${bodyHtml}
        </div>
      `;
      backdrop.querySelector('#modal-close-btn')?.addEventListener('click', () => this.closeModal());
      backdrop.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((b) =>
        b.addEventListener('click', () => {
          this.activeFormulaTab = b.dataset.tab as TopicId | 'constantes';
          this.renderModal();
        })
      );
      return;
    }

    if (this.modalKind === 'report') {
      const overall = this.state.getOverallAccuracy();
      const topics = Object.keys(TOPIC_LABELS) as TopicId[];
      const weak = topics
        .filter((t) => this.state.data.statsByTopic[t].answered > 0)
        .sort((a, b) => {
          const sa = this.state.data.statsByTopic[a];
          const sb = this.state.data.statsByTopic[b];
          return sa.correct / sa.answered - sb.correct / sb.answered;
        })[0];

      backdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-header">
            <h2>📊 Reporte de Progreso Académico</h2>
            <button class="btn-secondary" id="modal-close-btn">Cerrar (Esc)</button>
          </div>
          <div class="title-features" style="margin-bottom:14px">
            <div class="feature-pill">
              <strong>Precisión Global</strong>
              ${overall.correct} / ${overall.answered} correctas (${overall.pct} %)
            </div>
            <div class="feature-pill">
              <strong>Mejor Racha</strong>
              ${this.state.data.bestStreak} respuestas seguidas
            </div>
            <div class="feature-pill">
              <strong>Termodex & Gimnasio</strong>
              ${this.state.data.caughtSpecies.length}/${CREATURES.length} especies · ${this.state.data.badges.length} medalla(s)
            </div>
          </div>

          <h3 style="margin:6px 0 10px;font-size:15px">Dominio por unidad temática</h3>
          ${topics
            .map((t) => {
              const s = this.state.data.statsByTopic[t];
              const pct = s.answered > 0 ? Math.round((s.correct / s.answered) * 100) : 0;
              return `
                <div class="stat-row">
                  <div class="stat-row-top">
                    <span>${esc(TOPIC_LABELS[t])}</span>
                    <span><strong>${s.correct}/${s.answered}</strong> (${pct} %)</span>
                  </div>
                  <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:${pct}%"></div></div>
                </div>
              `;
            })
            .join('')}

          <div class="formula-box" style="margin-top:12px">
            <strong>Recomendación de estudio:</strong>
            ${
              weak
                ? `Refuerza la unidad <em>${esc(TOPIC_LABELS[weak])}</em>. Tienes ${this.state.data.reviewQueue.length} pregunta(s) pendiente(s) en tu cola de repaso.`
                : 'Responde tus primeras batallas para generar recomendaciones personalizadas.'
            }
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:12px">
            <button class="btn-primary" id="btn-download-report">Descargar reporte (.txt)</button>
          </div>
        </div>
      `;
      backdrop.querySelector('#modal-close-btn')?.addEventListener('click', () => this.closeModal());
      backdrop.querySelector('#btn-download-report')?.addEventListener('click', () => {
        const text = this.state.exportProgressReport();
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'poketermo_reporte.txt';
        a.click();
        URL.revokeObjectURL(url);
      });
    }
  }

  /* ==================== BATTLE SYSTEM ==================== */

  private startWildEncounter(zone: ZoneMap, entry: WildEncounterEntry): void {
    const lvl =
      entry.minLevel +
      Math.floor(Math.random() * (entry.maxLevel - entry.minLevel + 1));
    this.battle.startWildBattle(zone, entry.speciesId, lvl);
    const enemyName = CREATURE_MAP[entry.speciesId].name;
    this.battleSubHeader = `Encuentro salvaje en ${zone.name}`;
    this.battleLogText = `¡Un ${enemyName} salvaje (Nv. ${lvl}) apareció! Elige un ataque y responde correctamente para impactar.`;
    this.battleScreen = 'menu';
    this.syncPauseState();
    this.renderBattleOverlay();
  }

  private startTrainerEncounter(npc: NpcDef): void {
    const zone = ZONES[this.state.data.zoneId];
    this.battle.startTrainerBattle(zone, npc);
    const enemy = this.battle.getEnemyCreature();
    const enemyName = CREATURE_MAP[enemy.speciesId].name;
    this.battleSubHeader = `${npc.trainer!.title} — ${npc.trainer!.party.length} Termomon`;
    this.battleLogText = `${npc.trainer!.introDialogue} ¡Envía a ${enemyName} (Nv. ${enemy.level})!`;
    this.battleScreen = 'menu';
    this.syncPauseState();
    this.renderBattleOverlay();
  }

  private renderBattleOverlay(hitTarget?: 'player' | 'enemy'): void {
    const backdrop = this.root.querySelector('#battle-backdrop') as HTMLElement | null;
    if (!backdrop) return;

    if (this.battleScreen === 'closed' || !this.battle.ctx) {
      backdrop.classList.add('hidden');
      return;
    }

    backdrop.classList.remove('hidden');

    const bctx = this.battle.ctx;
    const player = this.battle.getPlayerCreature();
    const enemy = this.battle.getEnemyCreature();
    const pSpec = CREATURE_MAP[player.speciesId];
    const eSpec = CREATURE_MAP[enemy.speciesId];

    const hpBarClass = (hp: number, max: number) => {
      const r = hp / max;
      if (r <= 0.25) return 'hp-fill low';
      if (r <= 0.55) return 'hp-fill mid';
      return 'hp-fill';
    };

    const pPct = Math.max(0, Math.round((player.hp / player.maxHp) * 100));
    const ePct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    const xpPct = Math.min(100, Math.round((player.xp / player.nextLevelXp) * 100));

    let bottomSectionHtml = '';

    if (this.battleScreen === 'menu') {
      bottomSectionHtml = `
        <div class="battle-actions-grid">
          ${pSpec.moves
            .map((m, idx) => {
              const mult = getTypeMultiplier(pSpec.type, eSpec.type);
              const effHint = mult > 1 ? '· Ventaja ×1.25' : mult < 1 ? '· Resistido ×0.85' : '';
              return `
                <button class="move-btn battle-move-btn" data-midx="${idx}">
                  <div style="font-weight:700;font-size:14px">${esc(m.name)}</div>
                  <div class="move-meta">
                    <span class="diff-badge diff-${m.difficulty}">${DIFFICULTY_LABELS[m.difficulty]}</span>
                    <span>Poder ${m.power} ${effHint}</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;margin-top:4px">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${
              bctx.kind === 'wild'
                ? `<button class="btn-primary" id="btn-capture" ${
                    this.state.data.inventory.termobolas <= 0 ? 'disabled' : ''
                  }>🔴 Lanzar Termobola (${this.state.data.inventory.termobolas})</button>`
                : ''
            }
            <button class="btn-secondary" id="btn-bag">🎒 Mochila</button>
            <button class="btn-secondary" id="btn-switch">🔄 Cambiar Termomon</button>
            <button class="btn-secondary" id="btn-battle-formula">📐 Formulario</button>
          </div>
          ${
            bctx.kind === 'wild'
              ? `<button class="btn-danger" id="btn-flee">Huir</button>`
              : ''
          }
        </div>
      `;
    } else if (this.battleScreen === 'bag') {
      const inv = this.state.data.inventory;
      bottomSectionHtml = `
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn-primary" id="btn-use-potion" ${
            inv.pociones <= 0 || player.hp >= player.maxHp ? 'disabled' : ''
          }>🧪 Usar Poción (+50 % PS) [${inv.pociones}]</button>
          <button class="btn-primary" id="btn-use-elixir" ${
            inv.elixires <= 0 || player.hp >= player.maxHp ? 'disabled' : ''
          }>✨ Usar Elixir (100 % PS) [${inv.elixires}]</button>
          <button class="btn-secondary" id="btn-back-menu">Volver</button>
        </div>
      `;
    } else if (this.battleScreen === 'switch') {
      bottomSectionHtml = `
        <div class="battle-actions-grid">
          ${this.state.data.team
            .map((c, idx) => {
              const sp = CREATURE_MAP[c.speciesId];
              const isCur = idx === bctx.activeTeamIndex;
              return `
                <button class="move-btn switch-mon-btn" data-idx="${idx}" ${
                  isCur || c.hp <= 0 ? 'disabled' : ''
                }>
                  <strong>${esc(sp.name)} (Nv. ${c.level})</strong>
                  <div class="move-meta">PS ${c.hp}/${c.maxHp} ${isCur ? '· En combate' : c.hp <= 0 ? '· Debilitado' : ''}</div>
                </button>
              `;
            })
            .join('')}
        </div>
        ${
          player.hp > 0
            ? `<div style="margin-top:8px"><button class="btn-secondary" id="btn-back-menu">Volver</button></div>`
            : ''
        }
      `;
    } else if (this.battleScreen === 'question' && this.battle.pending) {
      const pend = this.battle.pending;
      const q = pend.question;
      bottomSectionHtml = `
        <div class="question-card">
          <div class="question-meta">
            <span>Unidad: <strong>${esc(TOPIC_LABELS[q.topic])}</strong></span>
            <span class="diff-badge diff-${q.difficulty}">${DIFFICULTY_LABELS[q.difficulty]}</span>
            <span>${
              pend.purpose === 'capture'
                ? 'Pregunta de calibración para Termobola'
                : `Ataque: ${esc(pend.move!.name)}`
            }</span>
          </div>
          <div class="question-prompt">${esc(q.prompt)}</div>
          ${q.diagram ? `<div class="diagram-wrap">${renderDiagramSvg(q.diagram)}</div>` : ''}
          <div class="options-list">
            ${q.options
              .map(
                (opt, idx) => `
              <button class="option-btn q-opt-btn" data-oidx="${idx}">
                <span class="option-key">${idx + 1}</span>
                <span>${esc(opt)}</span>
              </button>
            `
              )
              .join('')}
          </div>
          <div style="display:flex;justify-content:flex-end">
            <button class="btn-secondary" id="btn-battle-formula">📐 Consultar Formulario (sin costo)</button>
          </div>
        </div>
      `;
    } else if (this.battleScreen === 'feedback' && this.feedbackData) {
      const fb = this.feedbackData;
      bottomSectionHtml = `
        <div class="feedback-card ${fb.correct ? 'ok' : 'bad'}">
          <div style="font-weight:700;font-size:16px;color:${fb.correct ? '#86efac' : '#fca5a5'}">
            ${fb.correct ? '✔ ¡Respuesta correcta!' : '✘ Respuesta incorrecta'}
          </div>
          ${
            !fb.correct
              ? `<div style="font-size:13px;color:#fecaca">Elegiste: ${esc(fb.chosenText)}<br/>Correcta: <strong>${esc(fb.correctText)}</strong></div>`
              : ''
          }
          <div class="formula-pill">Fórmula clave: ${esc(fb.formula)}</div>
          <div style="font-size:13.5px;line-height:1.45;color:#f1f5f9">${esc(fb.explanation)}</div>
          <div style="display:flex;justify-content:flex-end">
            <button class="btn-primary" id="btn-feedback-continue">Continuar (Enter)</button>
          </div>
        </div>
      `;
    } else if (this.battleScreen === 'finished') {
      bottomSectionHtml = `
        <div class="feedback-card ok">
          <div style="font-size:15px;font-weight:600">${esc(this.battleEndMessage)}</div>
          <div style="display:flex;justify-content:flex-end">
            <button class="btn-primary" id="btn-battle-exit">Volver al mapa</button>
          </div>
        </div>
      `;
    }

    backdrop.innerHTML = `
      <div class="battle-panel">
        <div class="battle-topbar">
          <span><strong>${esc(this.battleSubHeader)}</strong></span>
          <span>Racha actual: <strong>${this.state.data.currentStreak}</strong> 🔥</span>
        </div>

        <div class="battle-arena">
          <div class="combatant-box">
            <div class="combatant-header">
              <span class="combatant-name">${esc(player.speciesId === pSpec.id ? pSpec.name : player.speciesId)} <small>Nv.${player.level}</small></span>
              <span class="type-chip type-${pSpec.type}">${TYPE_LABELS[pSpec.type]}</span>
            </div>
            <div class="hp-track"><div class="${hpBarClass(player.hp, player.maxHp)}" style="width:${pPct}%"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:#cbd5e1">
              <span>PS: ${player.hp} / ${player.maxHp}</span>
              <span>XP: ${player.xp}/${player.nextLevelXp}</span>
            </div>
            <div class="xp-track"><div class="xp-fill" style="width:${xpPct}%"></div></div>
            <div class="sprite-stage">
              <img class="${hitTarget === 'player' ? 'hit-anim' : ''}" src="${getCreatureSpriteDataUrl(player.speciesId)}" alt="${esc(pSpec.name)}" />
            </div>
          </div>

          <div class="combatant-box">
            <div class="combatant-header">
              <span class="combatant-name">${esc(eSpec.name)} <small>Nv.${enemy.level}</small></span>
              <span class="type-chip type-${eSpec.type}">${TYPE_LABELS[eSpec.type]}</span>
            </div>
            <div class="hp-track"><div class="${hpBarClass(enemy.hp, enemy.maxHp)}" style="width:${ePct}%"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:#cbd5e1">
              <span>PS: ${enemy.hp} / ${enemy.maxHp}</span>
              ${
                bctx.kind === 'trainer'
                  ? `<span>Rival ${bctx.enemyIndex + 1}/${bctx.enemyParty.length}</span>`
                  : `<span>Salvaje</span>`
              }
            </div>
            <div class="sprite-stage">
              <img class="${hitTarget === 'enemy' ? 'hit-anim' : ''}" src="${getCreatureSpriteDataUrl(enemy.speciesId)}" alt="${esc(eSpec.name)}" />
            </div>
          </div>
        </div>

        <div class="battle-log">${esc(this.battleLogText)}</div>
        ${bottomSectionHtml}
      </div>
    `;

    // Attach listeners for current battle screen
    backdrop.querySelectorAll<HTMLButtonElement>('.battle-move-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        audio.play('blip');
        const move = pSpec.moves[Number(btn.dataset.midx)];
        this.battle.prepareMoveQuestion(move);
        this.battleScreen = 'question';
        this.renderBattleOverlay();
      })
    );

    backdrop.querySelector('#btn-capture')?.addEventListener('click', () => {
      audio.play('blip');
      this.battle.prepareCaptureQuestion();
      this.battleScreen = 'question';
      this.renderBattleOverlay();
    });

    backdrop.querySelector('#btn-bag')?.addEventListener('click', () => {
      this.battleScreen = 'bag';
      this.renderBattleOverlay();
    });

    backdrop.querySelector('#btn-switch')?.addEventListener('click', () => {
      this.battleScreen = 'switch';
      this.renderBattleOverlay();
    });

    backdrop.querySelector('#btn-back-menu')?.addEventListener('click', () => {
      this.battleScreen = 'menu';
      this.renderBattleOverlay();
    });

    backdrop.querySelector('#btn-flee')?.addEventListener('click', () => {
      audio.play('blip');
      this.closeBattle();
    });

    backdrop.querySelector('#btn-battle-formula')?.addEventListener('click', () => {
      this.activeFormulaTab = bctx.zone.topics[0] ?? 'ley_cero_primera';
      this.openModal('formulas');
    });

    backdrop.querySelector('#btn-use-potion')?.addEventListener('click', () => {
      if (this.state.usePotionOn(bctx.activeTeamIndex, false)) {
        audio.play('heal');
        this.battleLogText = `Usaste una Poción en ${pSpec.name}. ¡Recuperó PS!`;
        this.enemyTurnAfterUtility();
      }
    });

    backdrop.querySelector('#btn-use-elixir')?.addEventListener('click', () => {
      if (this.state.usePotionOn(bctx.activeTeamIndex, true)) {
        audio.play('heal');
        this.battleLogText = `Usaste un Elixir en ${pSpec.name}. ¡PS restaurados al 100 %!`;
        this.enemyTurnAfterUtility();
      }
    });

    backdrop.querySelectorAll<HTMLButtonElement>('.switch-mon-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        const wasFainted = player.hp <= 0;
        bctx.activeTeamIndex = idx;
        const newName = CREATURE_MAP[this.battle.getPlayerCreature().speciesId].name;
        this.battleLogText = `¡Adelante, ${newName}!`;
        if (wasFainted) {
          this.battleScreen = 'menu';
          this.renderBattleOverlay();
        } else {
          this.enemyTurnAfterUtility();
        }
      })
    );

    backdrop.querySelectorAll<HTMLButtonElement>('.q-opt-btn').forEach((btn) =>
      btn.addEventListener('click', () => {
        this.submitQuestionAnswer(Number(btn.dataset.oidx));
      })
    );

    backdrop.querySelector('#btn-feedback-continue')?.addEventListener('click', () => {
      this.feedbackData?.onContinue();
    });

    backdrop.querySelector('#btn-battle-exit')?.addEventListener('click', () => {
      this.closeBattle();
    });
  }

  private submitQuestionAnswer(chosenIdx: number): void {
    const pend = this.battle.pending;
    if (!pend) return;
    const q = pend.question;
    const isCorrect = chosenIdx === q.correctIndex;
    this.state.recordQuestionResult(q.id, q.topic, isCorrect);

    if (isCorrect) {
      audio.play('correct');
    } else {
      audio.play('wrong');
    }

    this.feedbackData = {
      correct: isCorrect,
      formula: q.formula,
      explanation: q.explanation,
      chosenText: q.options[chosenIdx],
      correctText: q.options[q.correctIndex],
      onContinue: () => this.resolvePendingAfterFeedback(isCorrect),
    };
    this.battleScreen = 'feedback';
    this.renderBattleOverlay();
  }

  private resolvePendingAfterFeedback(isCorrect: boolean): void {
    const pend = this.battle.pending;
    const bctx = this.battle.ctx;
    if (!pend || !bctx) return;
    this.battle.pending = null;
    this.feedbackData = null;

    const player = this.battle.getPlayerCreature();
    const enemy = this.battle.getEnemyCreature();
    const pName = CREATURE_MAP[player.speciesId].name;
    const eName = CREATURE_MAP[enemy.speciesId].name;

    if (pend.purpose === 'capture') {
      const cap = this.battle.attemptCapture(isCorrect);
      if (cap.captured) {
        audio.play('capture');
        this.battleScreen = 'finished';
        this.battleLogText = `¡Capturaste a ${eName}!`;
        this.battleEndMessage = `¡${eName} fue añadido a ${
          cap.destination === 'team' ? 'tu equipo activo' : 'tu Caja de Almacenamiento'
        } y registrado en tu Termodex!`;
        this.refreshHud();
        this.renderBattleOverlay();
        return;
      }
      this.battleLogText = `¡${eName} escapó de la Termobola (probabilidad ${cap.probabilityPct} %)!`;
      this.enemyTurnAfterUtility();
      return;
    }

    // Attack move
    const move: MoveSpec = pend.move!;
    if (isCorrect) {
      audio.play('attack');
      const res = this.battle.computePlayerAttack(move);
      const tags: string[] = [];
      if (res.effectiveness > 1) tags.push('¡Muy eficaz!');
      if (res.effectiveness < 1) tags.push('Poco eficaz...');
      if (res.isCrit) tags.push('¡Golpe crítico!');
      if (res.streakBonus > 1) tags.push('¡Bono de racha!');

      this.battleLogText = `${pName} usó ${move.name} e infligió ${res.damage} de daño. ${tags.join(' ')}`;

      if (enemy.hp <= 0) {
        this.handleEnemyFainted();
        return;
      }
      this.enemyCounterTurn(1.0, 'enemy');
    } else {
      this.battleLogText = `${pName} falló ${move.name} por error de cálculo.`;
      this.enemyCounterTurn(1.15, undefined);
    }
  }

  private enemyTurnAfterUtility(): void {
    this.enemyCounterTurn(0.95, undefined);
  }

  private enemyCounterTurn(mult: number, prevHit?: 'player' | 'enemy'): void {
    const player = this.battle.getPlayerCreature();
    const enemy = this.battle.getEnemyCreature();
    const pName = CREATURE_MAP[player.speciesId].name;
    const eName = CREATURE_MAP[enemy.speciesId].name;

    const hit = this.battle.computeEnemyCounterattack(mult);
    this.battleLogText += ` ${eName} respondió con ${hit.moveName} (−${hit.damage} PS a ${pName}).`;

    if (player.hp <= 0) {
      const nextAlive = this.state.getFirstAliveIndex();
      if (nextAlive === -1) {
        this.battleScreen = 'finished';
        this.battleEndMessage =
          'Todo tu equipo quedó sin PS. Regresarás al Laboratorio del Prof. Carnot para restaurar tu energía térmica.';
        this.renderBattleOverlay('player');
        return;
      }
      this.battleLogText += ` ¡${pName} se debilitó! Elige otro Termomon.`;
      this.battleScreen = 'switch';
      this.refreshHud();
      this.renderBattleOverlay('player');
      return;
    }

    this.battleScreen = 'menu';
    this.refreshHud();
    this.renderBattleOverlay(prevHit === 'enemy' ? 'enemy' : 'player');
  }

  private handleEnemyFainted(): void {
    const bctx = this.battle.ctx!;
    const enemy = this.battle.getEnemyCreature();
    const eName = CREATURE_MAP[enemy.speciesId].name;

    const xpGain = Math.round(24 + enemy.level * 11);
    const xpRes = applyXpGain(this.battle.getPlayerCreature(), xpGain);
    this.state.save();

    if (xpRes.leveledUp) {
      audio.play('levelUp');
    }

    const pName = CREATURE_MAP[this.battle.getPlayerCreature().speciesId].name;
    let msg = `¡${eName} fue derrotado! ${pName} ganó ${xpGain} XP.`;
    if (xpRes.leveledUp) {
      msg += ` ¡Subió a nivel ${xpRes.newLevel}!`;
    }

    if (bctx.kind === 'trainer' && bctx.enemyIndex + 1 < bctx.enemyParty.length) {
      bctx.enemyIndex += 1;
      const nextEnemy = this.battle.getEnemyCreature();
      const nextName = CREATURE_MAP[nextEnemy.speciesId].name;
      this.battleLogText = `${msg} ${bctx.trainerNpc!.name} envía a ${nextName} (Nv. ${nextEnemy.level})!`;
      this.battleScreen = 'menu';
      this.refreshHud();
      this.renderBattleOverlay('enemy');
      return;
    }

    // Victory!
    audio.play('victory');
    this.state.data.totalBattlesWon += 1;

    if (bctx.kind === 'trainer' && bctx.trainerNpc?.trainer) {
      const tr = bctx.trainerNpc.trainer;
      if (!this.state.data.defeatedTrainers.includes(tr.id)) {
        this.state.data.defeatedTrainers.push(tr.id);
      }
      this.state.data.inventory.termobolas += tr.rewardTermobolas;
      this.state.data.inventory.pociones += tr.rewardPociones;
      msg += ` Recompensa: +${tr.rewardTermobolas} Termobolas y +${tr.rewardPociones} Pociones.`;

      if (tr.isGymLeader && !this.state.data.badges.includes('Medalla de Carnot')) {
        this.state.data.badges.push('Medalla de Carnot');
        msg += ' ¡Obtuviste la MEDALLA DE CARNOT! 🏆';
      }
    } else if (Math.random() < 0.45) {
      this.state.data.inventory.termobolas += 1;
      msg += ' Encontraste +1 Termobola.';
    }

    this.state.save();
    this.battleLogText = msg;
    this.battleEndMessage = msg;
    this.battleScreen = 'finished';
    this.refreshHud();
    this.renderBattleOverlay('enemy');
  }

  private closeBattle(): void {
    const teamAllFainted = this.state.getFirstAliveIndex() === -1;
    this.battle.ctx = null;
    this.battle.pending = null;
    this.battleScreen = 'closed';

    if (teamAllFainted) {
      this.state.recoverToLab();
      this.overworld?.showZoneBanner(ZONES.lab);
    }

    this.refreshHud();
    this.renderBattleOverlay();
    this.syncPauseState();
    void this.state.flushServerSync();
  }
}
