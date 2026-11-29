// Cliente y servicios HTTP hacia la API REST
// Sigue el patrón estándar de Next.js / fetch con async/await, tipado estricto y manejo de errores.

import type { DB, Profesor, Taller, Stats } from "./types";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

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

  // Si es 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

// Servicios de Datos
export const api = {
  // Comprobación de salud
  async health(): Promise<{ status: string; modo?: string; puerto?: number }> {
    return request<{ status: string; modo?: string; puerto?: number }>("/health");
  },

  // Base completa (profesores y talleres)
  async getDb(): Promise<DB> {
    return request<DB>("/db");
  },

  async updateDb(data: DB): Promise<DB> {
    return request<DB>("/db", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  // Configuración y Estadísticas
  async getConfig(): Promise<{ programas: string[]; dias: string[]; colores: string[] }> {
    return request<{ programas: string[]; dias: string[]; colores: string[] }>("/config");
  },

  async getStats(): Promise<Stats> {
    return request<Stats>("/stats");
  },

  // Profesores
  async getProfesores(): Promise<Profesor[]> {
    return request<Profesor[]>("/profesores");
  },

  async getProfesor(id: number): Promise<Profesor> {
    return request<Profesor>(`/profesores/${id}`);
  },

  async createProfesor(data: Omit<Profesor, "id">): Promise<Profesor> {
    return request<Profesor>("/profesores", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateProfesor(id: number, data: Partial<Profesor>): Promise<Profesor> {
    return request<Profesor>(`/profesores/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteProfesor(id: number): Promise<{ eliminado: boolean; id: number }> {
    return request<{ eliminado: boolean; id: number }>(`/profesores/${id}`, {
      method: "DELETE",
    });
  },

  // Talleres
  async getTalleres(): Promise<Taller[]> {
    return request<Taller[]>("/talleres");
  },

  async getTaller(id: number): Promise<Taller> {
    return request<Taller>(`/talleres/${id}`);
  },

  async createTaller(data: Omit<Taller, "id">): Promise<Taller> {
    return request<Taller>("/talleres", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  async updateTaller(id: number, data: Partial<Taller>): Promise<Taller> {
    return request<Taller>(`/talleres/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  async deleteTaller(id: number): Promise<{ eliminado: boolean; id: number }> {
    return request<{ eliminado: boolean; id: number }>(`/talleres/${id}`, {
      method: "DELETE",
    });
  },
};
