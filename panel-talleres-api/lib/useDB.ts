"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { DB, Profesor, Taller } from "./types";
import { SEED_DB } from "./db";
import { api, ApiError } from "./api";
export { norm, nextId } from "./utils";
export { api, ApiError } from "./api";

type Updater = DB | ((previous: DB) => DB);

/**
 * Hook cliente para conectar la aplicación con la API real.
 * Proporciona el estado sincronizado de la DB, estado de carga (ready/loading),
 * manejo de errores de conexión y métodos granulares para mutaciones directas.
 */
export function useDB() {
  const [db, setDbState] = useState<DB>(SEED_DB);
  const dbRef = useRef<DB>(SEED_DB);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  // Carga inicial de datos desde la API
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      // Intentamos cargar profesores y talleres en paralelo
      const [profesores, talleres] = await Promise.all([
        api.getProfesores().catch(async () => {
          // Si el endpoint individual falla, intentamos /db
          const full = await api.getDb();
          return full.profesores;
        }),
        api.getTalleres().catch(async () => {
          const full = await api.getDb();
          return full.talleres;
        }),
      ]);

      const data: DB = { profesores, talleres };
      dbRef.current = data;
      setDbState(data);
      setApiError(null);
    } catch {
      // Fallback seguro a SEED_DB
      setApiError("No se pudo conectar con la API en el servidor. Mostrando datos locales de respaldo.");
    } finally {
      setLoading(false);
      setReady(true);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Actualizador general compatible con la firma anterior setDb
  const setDb = useCallback((updater: Updater) => {
    const next = typeof updater === "function" ? updater(dbRef.current) : updater;
    dbRef.current = next;
    setDbState(next);

    // Enviar sincronización a la API
    api.updateDb(next).catch(() => {
      setApiError("Error al sincronizar cambios con la API. Comprueba la conexión con el servidor.");
    });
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
      const msg = err instanceof Error ? err.message : "Error al eliminar profesor";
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

  const removeTaller = useCallback(async (id: number) => {
    try {
      await api.deleteTaller(id);
      setDbState(prev => {
        const next = {
          ...prev,
          talleres: prev.talleres.filter(t => t.id !== id),
        };
        dbRef.current = next;
        return next;
      });
      setApiError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error al eliminar taller";
      setApiError(msg);
      throw err;
    }
  }, []);

  return {
    db,
    setDb,
    ready,
    loading,
    apiError,
    refresh,
    addProfesor,
    editProfesor,
    removeProfesor,
    addTaller,
    editTaller,
    removeTaller,
  };
}
