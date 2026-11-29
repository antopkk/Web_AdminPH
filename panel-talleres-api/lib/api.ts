// Cliente y servicios HTTP hacia el microservicio administrativo Spring Boot (http://localhost:8085)
// Incluye autenticación silenciosa automática con JWT y mapeo de DTOs Java a tipos del front-end.

import type { Profesor, Taller, Stats, Recinto, ProgramaSalud, Estado } from "./types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_ADMIN_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8085"
).replace(/\/$/, "");

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "admin@saludmph.cl";
const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD ?? "123";
const TOKEN_STORAGE_KEY = "admin_jwt_token";

let memoryToken: string | null = null;
let loginInFlight: Promise<string> | null = null;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getStoredToken(): string | null {
  if (memoryToken) return memoryToken;
  if (typeof window !== "undefined") {
    try {
      const stored = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
      if (stored) {
        memoryToken = stored;
        return stored;
      }
    } catch {
      // Ignorar errores de acceso a sessionStorage
    }
  }
  return null;
}

function setStoredToken(token: string | null): void {
  memoryToken = token;
  if (typeof window !== "undefined") {
    try {
      if (token) {
        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignorar errores de acceso a sessionStorage
    }
  }
}

async function loginSilent(): Promise<string> {
  if (loginInFlight) return loginInFlight;

  loginInFlight = (async () => {
    const response = await fetch(`${API_BASE_URL}/api/admin/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correo: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    });

    if (!response.ok) {
      throw new ApiError(`Error de autenticación silenciosa (${response.status})`, response.status);
    }

    const data = (await response.json()) as { token?: string };
    if (!data?.token) {
      throw new ApiError("La respuesta de login no incluyó un token JWT válido.", 500);
    }

    setStoredToken(data.token);
    return data.token;
  })();

  try {
    return await loginInFlight;
  } finally {
    loginInFlight = null;
  }
}

async function ensureToken(): Promise<string> {
  const existing = getStoredToken();
  if (existing) return existing;
  return loginSilent();
}

async function request<T>(endpoint: string, options: RequestInit = {}, retryOn401 = true): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const token = await ensureToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    ...((options.headers as Record<string, string>) || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401 && retryOn401) {
    setStoredToken(null);
    await loginSilent();
    return request<T>(endpoint, options, false);
  }

  if (!response.ok) {
    let errorMsg = `Error HTTP ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson && (errorJson.error || errorJson.message)) {
        errorMsg = errorJson.error || errorJson.message;
      }
    } catch {
      // Si la respuesta no es JSON, se conserva el texto del status
    }
    throw new ApiError(errorMsg, response.status);
  }

  if (response.status === 204) {
    return {} as T;
  }

  const text = await response.text();
  if (!text) return {} as T;
  return JSON.parse(text) as T;
}

// --- DTOs del Back-end Java ---

interface ProfesorResponseDTO {
  id: number;
  rut?: string;
  nombre: string;
  apellido?: string;
  correo: string;
  cargo?: string;
  especialidad?: string;
  centro?: string;
  activo?: boolean;
}

interface TallerAdminResponseDTO {
  id: number;
  nombre: string;
  programaSalud: string;
  dias?: string;
  cupoMaximo?: number;
  inscritosActuales?: number;
  recinto?: string;
  profesorId?: number | null;
  estado?: string;
  activo?: boolean;
}

interface DashboardStatsDTO {
  kpis?: {
    talleresActivos?: number;
    variacionTalleresMes?: number;
    asistenciaGeneralPorcentaje?: number;
    tasaDesercionPorcentaje?: number;
    usuariosEnrolados?: number;
    nuevosUsuariosMes?: number;
  };
  asistenciaMensual?: Array<{
    mes: string;
    anioMes?: string;
    porcentaje?: number;
  }>;
  distribucionEdad?: Array<{
    rango: string;
    cantidad?: number;
  }>;
  resumenProgramas?: Array<{
    programa: string;
    inscritos?: number;
    porcentajeAsistencia?: number;
  }>;
}

// --- Mappers DTO <-> Front-end ---

function mapProfesorFromDTO(dto: ProfesorResponseDTO): Profesor {
  return {
    id: Number(dto.id),
    nombre: [dto.nombre, dto.apellido].filter(Boolean).join(" ").trim(),
    cargo: dto.cargo ?? "",
    especialidad: dto.especialidad ?? "",
    centro: dto.centro ?? "",
    email: dto.correo ?? "",
    rut: dto.rut,
  };
}

function mapProfesorToDTO(p: Omit<Profesor, "id"> | Partial<Profesor>) {
  const fullName = (p.nombre ?? "").trim();
  const parts = fullName.split(/\s+/);
  const nombre = parts[0] || fullName || "Profesor";
  const apellido = parts.length > 1 ? parts.slice(1).join(" ") : "";

  return {
    rut: p.rut && p.rut.trim() ? p.rut.trim() : "11111111-1",
    nombre,
    apellido,
    correo: p.email ?? "",
    cargo: p.cargo ?? "",
    especialidad: p.especialidad ?? "",
    centro: p.centro ?? "",
    activo: true,
  };
}

function parseDias(dias?: string): string[] {
  if (!dias) return [];
  return dias
    .split(",")
    .map(d => d.trim())
    .filter(Boolean);
}

function mapEstado(estado?: string, activo?: boolean): Estado {
  if (estado === "Suspendido" || activo === false) return "Suspendido";
  return "Activo";
}

function mapTallerFromDTO(dto: TallerAdminResponseDTO): Taller {
  return {
    id: Number(dto.id),
    nombre: dto.nombre,
    programa: dto.programaSalud ?? "",
    dias: parseDias(dto.dias),
    cupo: Number(dto.cupoMaximo ?? 0),
    inscritos: Number(dto.inscritosActuales ?? 0),
    recinto: dto.recinto ?? "",
    profesorId: dto.profesorId != null ? Number(dto.profesorId) : null,
    estado: mapEstado(dto.estado, dto.activo),
  };
}

function mapTallerToDTO(t: Omit<Taller, "id"> | Partial<Taller>) {
  return {
    nombre: t.nombre ?? "",
    programaSalud: t.programa ?? "",
    descripcion: "Taller comunitario de salud",
    dias: t.dias && t.dias.length > 0 ? t.dias.join(", ") : "Por definir",
    horario: "Por definir",
    cupoMaximo: Math.max(1, Number(t.cupo) || 1),
    recintoId: t.recintoId ?? undefined,
    lugar: t.recinto ?? "",
    profesorId: t.profesorId ?? null,
    estado: t.estado ?? "Activo",
  };
}

function mapStatsFromDTO(dto: DashboardStatsDTO): Stats {
  const asistenciaMensual: [string, number][] = (dto.asistenciaMensual ?? []).map(a => [
    a.mes,
    Math.round(a.porcentaje ?? 0),
  ]);

  const edades: [string, number][] = (dto.distribucionEdad ?? []).map(e => [
    e.rango,
    Number(e.cantidad ?? 0),
  ]);

  const asistenciaPrograma: Record<string, number> = {};
  for (const r of dto.resumenProgramas ?? []) {
    asistenciaPrograma[r.programa] = Math.round(r.porcentajeAsistencia ?? 0);
  }

  return {
    asistenciaMensual,
    metaAsistencia: 85,
    desercion: Math.round((dto.kpis?.tasaDesercionPorcentaje ?? 0) * 10) / 10,
    nuevosMes: Number(dto.kpis?.nuevosUsuariosMes ?? 0),
    edades,
    asistenciaPrograma,
  };
}

// --- Servicios de Datos ---
export const api = {
  // Dashboard Analítico
  async getStats(): Promise<Stats> {
    const dto = await request<DashboardStatsDTO>("/api/admin/dashboard/stats");
    return mapStatsFromDTO(dto);
  },

  // Profesores
  async getProfesores(): Promise<Profesor[]> {
    const list = await request<ProfesorResponseDTO[]>("/api/admin/profesores");
    return list.map(mapProfesorFromDTO);
  },

  async createProfesor(data: Omit<Profesor, "id">): Promise<Profesor> {
    const dto = await request<ProfesorResponseDTO>("/api/admin/profesores", {
      method: "POST",
      body: JSON.stringify(mapProfesorToDTO(data)),
    });
    return mapProfesorFromDTO(dto);
  },

  async updateProfesor(id: number, data: Partial<Profesor>): Promise<Profesor> {
    const dto = await request<ProfesorResponseDTO>(`/api/admin/profesores/${id}`, {
      method: "PUT",
      body: JSON.stringify(mapProfesorToDTO(data)),
    });
    return mapProfesorFromDTO(dto);
  },

  async deleteProfesor(id: number): Promise<void> {
    await request<void>(`/api/admin/profesores/${id}`, {
      method: "DELETE",
    });
  },

  // Talleres
  async getTalleres(): Promise<Taller[]> {
    const list = await request<TallerAdminResponseDTO[]>("/api/admin/talleres");
    return list.map(mapTallerFromDTO);
  },

  async createTaller(data: Omit<Taller, "id">): Promise<Taller> {
    const dto = await request<TallerAdminResponseDTO>("/api/admin/talleres", {
      method: "POST",
      body: JSON.stringify(mapTallerToDTO(data)),
    });
    return mapTallerFromDTO(dto);
  },

  async updateTaller(id: number, data: Partial<Taller>): Promise<Taller> {
    const dto = await request<TallerAdminResponseDTO>(`/api/admin/talleres/${id}`, {
      method: "PUT",
      body: JSON.stringify(mapTallerToDTO(data)),
    });
    return mapTallerFromDTO(dto);
  },

  async toggleTallerEstado(id: number): Promise<Taller> {
    const dto = await request<TallerAdminResponseDTO>(`/api/admin/talleres/${id}/estado`, {
      method: "PATCH",
    });
    return mapTallerFromDTO(dto);
  },

  // Catálogos auxiliares para modales
  async getRecintos(): Promise<Recinto[]> {
    return request<Recinto[]>("/api/admin/recintos");
  },

  async getProgramas(): Promise<ProgramaSalud[]> {
    return request<ProgramaSalud[]>("/api/admin/programas");
  },
};
