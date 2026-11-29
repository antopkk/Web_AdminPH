"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DB, Profesor, Taller, Stats, Recinto, ProgramaSalud } from "./types";
import { api, ApiError } from "./api";
export { norm, nextId } from "./utils";
export { api, ApiError } from "./api";

type Updater = DB | ((previous: DB) => DB);

const EMPTY_DB: DB = { profesores: [], talleres: [] };

/**
 * Hook cliente para conectar la aplicación con el microservicio Spring Boot (http://localhost:8085).
 * Realiza autenticación silenciosa automática y expone estado sincronizado + mutaciones granulares.
 */
export function useDB() {
  const [db, setDbState] = useState<DB>(EMPTY_DB);
  const dbRef = useRef<DB>(EMPTY_DB);
  const [stats, setStats] = useState<Stats | null>(null);
  const [recintos, setRecintos] = useState<Recinto[]>([]);
  const [programas, setProgramas] = useState<ProgramaSalud[]>([]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [profesores, talleres, statsData, recintosData, programasData] = await Promise.all([
        api.getProfesores(),
        api.getTalleres(),
        api.getStats().catch(() => null),
        api.getRecintos().catch(() => [] as Recinto[]),
        api.getProgramas().catch(() => [] as ProgramaSalud[]),
      ]);

      const data: DB = { profesores, talleres };
      dbRef.current = data;
      setDbState(data);
      if (statsData) setStats(statsData);
      setRecintos(recintosData);
      setProgramas(programasData);
      setApiError(null);
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "No se pudo conectar con el servidor administrativo (http://localhost:8085).";
      setApiError(msg);
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Actualizador local (mantiene compatibilidad de firma)
  const setDb = useCallback((updater: Updater) => {
    const next = typeof updater === "function" ? updater(dbRef.current) : updater;
    dbRef.current = next;
    setDbState(next);
  }, []);

  // Operaciones granulares para Profesores
  const addProfesor = useCallback(async (profesor: Omit<Profesor, "id">) => {
    try {
      const creado = await api.createProfesor(profesor);
      setDbState(prev => {
        const next = { ...prev, profesores: [...prev.profesores, creado] };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
      return creado;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al crear profesor";
      setApiError(msg);
      throw err;
    }
  }, []);

  const editProfesor = useCallback(async (profesor: Profesor) => {
    try {
      const modificado = await api.updateProfesor(profesor.id, profesor);
      setDbState(prev => {
        const next = {
          ...prev,
          profesores: prev.profesores.map(p => (p.id === profesor.id ? modificado : p)),
        };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
      return modificado;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al actualizar profesor";
      setApiError(msg);
      throw err;
    }
  }, []);

  const removeProfesor = useCallback(async (id: number) => {
    try {
      await api.deleteProfesor(id);
      setDbState(prev => {
        const next = {
          profesores: prev.profesores.filter(p => p.id !== id),
          talleres: prev.talleres.map(t => (t.profesorId === id ? { ...t, profesorId: null } : t)),
        };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al desactivar profesor";
      setApiError(msg);
      throw err;
    }
  }, []);

  // Operaciones granulares para Talleres
  const addTaller = useCallback(async (taller: Omit<Taller, "id">) => {
    try {
      const creado = await api.createTaller(taller);
      setDbState(prev => {
        const next = { ...prev, talleres: [...prev.talleres, creado] };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
      return creado;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al crear taller";
      setApiError(msg);
      throw err;
    }
  }, []);

  const editTaller = useCallback(async (taller: Taller) => {
    try {
      const modificado = await api.updateTaller(taller.id, taller);
      setDbState(prev => {
        const next = {
          ...prev,
          talleres: prev.talleres.map(t => (t.id === taller.id ? modificado : t)),
        };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
      return modificado;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al actualizar taller";
      setApiError(msg);
      throw err;
    }
  }, []);

  const toggleTallerEstado = useCallback(async (id: number) => {
    try {
      const actualizado = await api.toggleTallerEstado(id);
      setDbState(prev => {
        const next = {
          ...prev,
          talleres: prev.talleres.map(t => (t.id === id ? actualizado : t)),
        };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
      return actualizado;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al cambiar estado del taller";
      setApiError(msg);
      throw err;
    }
  }, []);

  return {
    db,
    setDb,
    stats,
    recintos,
    programas,
    ready,
    loading,
    apiError,
    refresh,
    addProfesor,
    editProfesor,
    removeProfesor,
    addTaller,
    editTaller,
    toggleTallerEstado,
  };
}
