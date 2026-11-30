import type { SaveData, TopicId } from '../types';

export interface SessionInfo {
  authenticated: boolean;
  role?: 'student' | 'admin';
  username?: string;
  cedula?: string;
  displayName?: string;
  isNew?: boolean;
  saveData?: SaveData | null;
  maxStudents: number;
  studentsCount: number;
}

export interface AdminStudentRow {
  cedula: string;
  displayName: string;
  createdAt: string;
  lastLoginAt: string;
  lastSavedAt: string;
  loginCount: number;
  zoneId: string;
  answeredCount: number;
  correctCount: number;
  accuracyPct: number;
  bestStreak: number;
  battlesWon: number;
  caughtCount: number;
  hasBadge: boolean;
  statsByTopic: Record<TopicId, { answered: number; correct: number }>;
}

export interface AdminStudentsResponse {
  maxStudents: number;
  count: number;
  summary: {
    totalAnswered: number;
    totalCorrect: number;
    avgAccuracyPct: number;
    totalBadges: number;
  };
  students: AdminStudentRow[];
}

export interface AdminStudentDetailResponse {
  student: AdminStudentRow;
  team: Array<{ speciesId: string; level: number; hp: number; maxHp: number }>;
  logs: Array<{ id: number; event: string; detail: string; created_at: string }>;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Error HTTP ${res.status}`);
  }
  return data;
}

export function fetchMe(): Promise<SessionInfo> {
  return apiJson<SessionInfo>('/api/auth/me');
}

export function login(
  username: string,
  password: string,
  displayName?: string
): Promise<SessionInfo> {
  return apiJson<SessionInfo>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password, displayName: displayName ?? '' }),
  });
}

export function logout(): Promise<{ ok: boolean }> {
  return apiJson<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function saveProgressToServer(saveData: SaveData): Promise<{ ok: boolean; lastSavedAt: string }> {
  return apiJson<{ ok: boolean; lastSavedAt: string }>('/api/student/save', {
    method: 'POST',
    body: JSON.stringify({ saveData }),
  });
}

export function fetchAdminStudents(): Promise<AdminStudentsResponse> {
  return apiJson<AdminStudentsResponse>('/api/admin/students');
}

export function fetchAdminStudentDetail(cedula: string): Promise<AdminStudentDetailResponse> {
  return apiJson<AdminStudentDetailResponse>(`/api/admin/students/${encodeURIComponent(cedula)}`);
}

export function deleteAdminStudent(cedula: string): Promise<{ ok: boolean; cedula: string }> {
  return apiJson<{ ok: boolean; cedula: string }>(`/api/admin/students/${encodeURIComponent(cedula)}`, {
    method: 'DELETE',
  });
}
