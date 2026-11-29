"use client";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Modal, Field } from "@/components/Modal";
import { useDB, norm, nextId } from "@/lib/useDB";
import { DIAS, PROGRAMAS, pcol } from "@/lib/db";
import { validarTaller } from "@/tests/validators";
import type { DB, Taller, Estado, Recinto, ProgramaSalud } from "@/lib/types";
import "./talleres.css";

type Form = {
  id?: number;
  nombre: string;
  programa: string;
  recinto: string;
  cupo: string;
  estado: Estado;
  profesorId: string;
  dias: string[];
  inscritos: number;
};

const VACIO: Form = {
  nombre: "",
  programa: "",
  recinto: "",
  cupo: "",
  estado: "Activo",
  profesorId: "",
  dias: [],
  inscritos: 0,
};

function TallerForm({
  initial,
  db,
  recintos,
  programas,
  onSave,
  onClose,
}: {
  initial: Form;
  db: DB;
  recintos: Recinto[];
  programas: ProgramaSalud[];
  onSave: (t: Taller) => void;
  onClose: () => void;
}) {
  const [f, setF] = useState<Form>(initial);
  const [er, setEr] = useState<Record<string, string>>({});
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF({ ...f, [k]: v });
  const toggle = (d: string) =>
    set(
      "dias",
      DIAS.filter(x => (x === d ? !f.dias.includes(d) : f.dias.includes(x)))
    );

  const programasList = programas.length > 0 ? programas.map(p => p.nombre) : PROGRAMAS;

  const submit = () => {
    const e = validarTaller(f, db.talleres, programasList);
    const n = f.nombre.trim(),
      c = Number(f.cupo);
    setEr(e);
    if (Object.keys(e).length) return;
    const matchedRecinto = recintos.find(r => r.nombre === f.recinto.trim());
    onSave({
      id: f.id ?? 0,
      nombre: n,
      programa: f.programa,
      dias: f.dias,
      cupo: c,
      inscritos: f.inscritos,
      recinto: f.recinto.trim(),
      recintoId: matchedRecinto?.id,
      estado: f.estado,
      profesorId: f.profesorId ? Number(f.profesorId) : null,
    });
  };

  return (
    <Modal title={f.id ? "Editar Taller" : "Crear Nuevo Taller"} onClose={onClose}>
      <Field label="Nombre del Taller" error={er.nombre}>
        <input
          className={er.nombre ? "bad" : ""}
          value={f.nombre}
          onChange={e => set("nombre", e.target.value)}
          placeholder="Ej: Pilates Funcional"
        />
      </Field>
      <Field label="Programa de Salud" error={er.programa}>
        <select
          className={er.programa ? "bad" : ""}
          value={f.programa}
          onChange={e => set("programa", e.target.value)}
        >
          <option value="">— Seleccionar programa —</option>
          {programasList.map(p => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </Field>
      <Field label="Recinto" error={er.recinto}>
        {recintos.length > 0 ? (
          <select
            className={er.recinto ? "bad" : ""}
            value={f.recinto}
            onChange={e => set("recinto", e.target.value)}
          >
            <option value="">— Seleccionar recinto —</option>
            {recintos.map(r => (
              <option key={r.id} value={r.nombre}>
                {r.nombre}
              </option>
            ))}
          </select>
        ) : (
          <input
            className={er.recinto ? "bad" : ""}
            value={f.recinto}
            onChange={e => set("recinto", e.target.value)}
            placeholder="Ej: Centro Comunitario Norte"
          />
        )}
      </Field>
      <Field label="Días" error={er.dias}>
        <div className="days">
          {DIAS.map(d => (
            <button
              type="button"
              key={d}
              className={f.dias.includes(d) ? "on" : ""}
              onClick={() => toggle(d)}
            >
              {d}
            </button>
          ))}
        </div>
      </Field>
      <div className="row2">
        <Field label="Cupo Máximo" error={er.cupo}>
          <input
            className={er.cupo ? "bad" : ""}
            type="number"
            value={f.cupo}
            onChange={e => set("cupo", e.target.value)}
            placeholder="20"
          />
        </Field>
        <Field label="Estado">
          <select value={f.estado} onChange={e => set("estado", e.target.value as Estado)}>
            <option>Activo</option>
            <option>Suspendido</option>
          </select>
        </Field>
      </div>
      <Field label="Asignar Profesor / Monitor">
        <select value={f.profesorId} onChange={e => set("profesorId", e.target.value)}>
          <option value="">— Sin asignar —</option>
          {db.profesores.map(p => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
        <small className="hint">Solo se muestran profesores registrados en el sistema</small>
      </Field>
      <div className="acts">
        <button className="btn ghost" onClick={onClose}>
          Cancelar
        </button>
        <button className="btn" onClick={submit}>
          Guardar Taller
        </button>
      </div>
    </Modal>
  );
}

export default function TalleresPage() {
  const { db, recintos, programas, addTaller, editTaller, toggleTallerEstado } = useDB();
  const [q, setQ] = useState(""),
    [prog, setProg] = useState(""),
    [est, setEst] = useState("");
  const [modal, setModal] = useState<Form | null>(null);

  const prof = (id: number | null) => db.profesores.find(p => p.id === id);
  const list = db.talleres.filter(
    t =>
      (!prog || t.programa === prog) &&
      (!est || t.estado === est) &&
      (!q || norm(`${t.nombre} ${t.recinto} ${prof(t.profesorId)?.nombre ?? ""}`).includes(norm(q)))
  );

  const save = async (t: Taller) => {
    try {
      if (t.id) {
        await editTaller(t);
      } else {
        const { id, ...nuevo } = t;
        void id;
        await addTaller(nuevo);
      }
      setModal(null);
    } catch {
      // apiError gestionado en el hook
    }
  };

  const toggleEstado = (t: Taller) => {
    toggleTallerEstado(t.id).catch(() => {
      // apiError gestionado en el hook
    });
  };

  const del = async (t: Taller) => {
    if (!window.confirm(`¿Suspender el taller "${t.nombre}"?`)) return;
    try {
      await toggleTallerEstado(t.id);
    } catch {
      // apiError gestionado en el hook
    }
  };

  const edit = (t: Taller) =>
    setModal({ ...t, cupo: String(t.cupo), profesorId: t.profesorId ? String(t.profesorId) : "" });

  const limpiarFiltros = () => {
    setQ("");
    setProg("");
    setEst("");
  };

  return (
    <>
      <PageHeader title="Gestión de Oferta de Talleres" />
      <div className="cont">
        <div className="tools">
          <span className="cnt">
            {list.length} de {db.talleres.length} talleres
          </span>
          <input
            placeholder="Buscar taller, recinto o profesor…"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <select value={prog} onChange={e => setProg(e.target.value)}>
            <option value="">Todos los programas</option>
            {PROGRAMAS.map(p => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select value={est} onChange={e => setEst(e.target.value)}>
            <option value="">Todos los estados</option>
            <option>Activo</option>
            <option>Suspendido</option>
          </select>
          <button className="btn" onClick={() => setModal(VACIO)}>
            ＋ Crear Nuevo Taller
          </button>
        </div>

        <div className="card tbl">
          <table>
            <thead>
              <tr>
                <th>Nombre del taller</th>
                <th>Programa</th>
                <th>Días</th>
                <th>Cupo</th>
                <th>Recinto</th>
                <th>Profesor</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {list.map(t => {
                // Cálculo de ocupación de cupo
                const pct = t.cupo > 0 ? Math.min(100, Math.round((t.inscritos / t.cupo) * 100)) : 0;
                let colorClass = "low";
                if (pct >= 100) colorClass = "full";
                else if (pct >= 80) colorClass = "warn";
                else if (pct >= 50) colorClass = "med";

                return (
                  <tr key={t.id}>
                    <td className="t-nombre">{t.nombre}</td>
                    <td
                      className="t-prog"
                      style={{
                        color: pcol(t.programa) === "#9ccbec" ? "var(--blue)" : pcol(t.programa),
                      }}
                    >
                      {t.programa}
                    </td>
                    <td>{t.dias.join(" – ")}</td>
                    <td><b>{t.cupo}</b></td>
                    <td>{t.recinto}</td>
                    <td className="t-prof">
                      {prof(t.profesorId)?.nombre ?? <span className="mut">Sin asignar</span>}
                    </td>
                    <td>
                      <span className={`pill ${t.estado === "Activo" ? "" : "s"}`}>{t.estado}</span>
                    </td>
                    <td className="t-acts">
                      {/* Botón Editar */}
                      <button
                        className="btn-act edit"
                        title="Editar taller"
                        onClick={() => edit(t)}
                        aria-label="Editar"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                          <path d="m15 5 4 4" />
                        </svg>
                      </button>

                      {/* Botón Pausar / Reanudar */}
                      <button
                        className={`btn-act ${t.estado === "Activo" ? "pause" : "play"}`}
                        title={t.estado === "Activo" ? "Suspender taller" : "Activar taller"}
                        onClick={() => toggleEstado(t)}
                        aria-label={t.estado === "Activo" ? "Suspender" : "Activar"}
                      >
                        {t.estado === "Activo" ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="6" y="4" width="4" height="16" rx="1" />
                            <rect x="14" y="4" width="4" height="16" rx="1" />
                          </svg>
                        ) : (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="5 3 19 12 5 21 5 3" />
                          </svg>
                        )}
                      </button>

                      {/* Botón Eliminar */}
                      <button
                        className="btn-act del"
                        title="Eliminar taller"
                        onClick={() => del(t)}
                        aria-label="Eliminar"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                          <line x1="10" x2="10" y1="11" y2="17" />
                          <line x1="14" x2="14" y1="11" y2="17" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!list.length && (
            <div className="empty-box">
              <span>No hay talleres que coincidan con los filtros aplicados.</span>
              {(q || prog || est) && (
                <button className="btn ghost sm" onClick={limpiarFiltros}>
                  Limpiar filtros
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <TallerForm
          initial={modal}
          db={db}
          recintos={recintos}
          programas={programas}
          onSave={save}
          onClose={() => setModal(null)}
        />
      )}
    </>
  );
}
