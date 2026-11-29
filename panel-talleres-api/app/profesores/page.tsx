"use client";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Modal, Field } from "@/components/Modal";
import { useDB, norm, nextId } from "@/lib/useDB";
import { validarProfesor } from "@/tests/validators";
import type { DB, Profesor } from "@/lib/types";
import "./profesores.css";

const VACIO: Profesor = { id: 0, nombre: "", cargo: "", especialidad: "", centro: "", email: "" };
const CAMPOS: [keyof Profesor, string, string][] = [
  ["nombre", "Nombre completo", "Ej: Nombre Apellido"],
  ["cargo", "Cargo", "Ej: Kinesiólogo"],
  ["especialidad", "Especialidad", "Ej: Rehabilitación"],
  ["centro", "Centro", "Ej: CESFAM Padre Hurtado"],
  ["email", "Correo", "nombre@saludmph.cl"],
];

function ProfForm({
  initial,
  db,
  onSave,
  onClose,
}: {
  initial: Profesor;
  db: DB;
  onSave: (p: Profesor) => void;
  onClose: () => void;
}) {
  const [f, setF] = useState(initial);
  const [er, setEr] = useState<Record<string, string>>({});
  const submit = () => {
    const e = validarProfesor(f, db.profesores);
    const n = f.nombre.trim();
    setEr(e);
    if (Object.keys(e).length) return;
    onSave({
      ...f,
      nombre: n,
      cargo: f.cargo.trim(),
      especialidad: f.especialidad.trim(),
      centro: f.centro.trim(),
      email: f.email.trim(),
    });
  };
  return (
    <Modal title={f.id ? "Editar Profesor" : "Agregar Profesor"} onClose={onClose}>
      {CAMPOS.map(([k, l, ph]) => (
        <Field key={k} label={l} error={er[k]}>
          <input
            className={er[k] ? "bad" : ""}
            value={f[k] as string}
            onChange={e => setF({ ...f, [k]: e.target.value })}
            placeholder={ph}
          />
        </Field>
      ))}
      <div className="acts">
        <button className="btn ghost" onClick={onClose}>
          Cancelar
        </button>
        <button className="btn" onClick={submit}>
          Guardar
        </button>
      </div>
    </Modal>
  );
}

export default function ProfesoresPage() {
  const { db, addProfesor, editProfesor, removeProfesor, apiError } = useDB();
  const [q, setQ] = useState(""),
    [modal, setModal] = useState<Profesor | null>(null),
    [sel, setSel] = useState<number | null>(null);

  const tal = (id: number) => db.talleres.filter(t => t.profesorId === id);
  const list = db.profesores.filter(
    p => !q || norm(`${p.nombre} ${p.cargo} ${p.especialidad} ${p.centro}`).includes(norm(q))
  );
  const sp = db.profesores.find(p => p.id === sel);

  const save = async (p: Profesor) => {
    try {
      if (p.id) {
        await editProfesor(p);
      } else {
        const { id, ...nuevo } = p;
        void id;
        await addProfesor(nuevo);
      }
      setModal(null);
    } catch {
      // apiError gestionado en useDB
    }
  };

  const del = async (p: Profesor) => {
    if (!window.confirm(`¿Eliminar a "${p.nombre}"? Sus talleres quedarán sin asignar.`)) return;
    try {
      await removeProfesor(p.id);
      if (sel === p.id) setSel(null);
    } catch {
      // apiError gestionado en useDB
    }
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .slice(0, 2)
      .map(w => w[0])
      .join("")
      .toUpperCase();

  return (
    <>
      <PageHeader title="Profesores" />
      <div className="cont">
        <div className="tools">
          <span className="cnt">{list.length} profesores</span>
          <input
            placeholder="Buscar profesor, cargo o centro…"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <button className="btn" onClick={() => setModal(VACIO)}>
            ＋ Agregar Profesor
          </button>
        </div>

        <div className="card tbl">
          <table>
            <thead>
              <tr>
                <th>Profesor/a</th>
                <th>Cargo</th>
                <th>Especialidad</th>
                <th>Centro</th>
                <th>Talleres asignados</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {list.map(p => {
                const talleresAsignados = tal(p.id);
                return (
                  <tr key={p.id} className="click" onClick={() => setSel(p.id)}>
                    <td>
                      <div className="prof-name-cell">
                        <span className="avatar">{getInitials(p.nombre)}</span>
                        <span>{p.nombre}</span>
                      </div>
                    </td>
                    <td className="p-cargo">{p.cargo}</td>
                    <td className="p-esp">{p.especialidad}</td>
                    <td className="p-centro">{p.centro}</td>
                    <td>
                      {talleresAsignados.length ? (
                        <div className="chips-wrap">
                          {talleresAsignados.map(t => (
                            <span className="chip" key={t.id}>
                              {t.nombre}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="mut">Sin taller asignado</span>
                      )}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div className="p-acts">
                        {/* Botón Ver Detalle */}
                        <button
                          className="btn-act view"
                          title="Ver detalle"
                          onClick={() => setSel(sel === p.id ? null : p.id)}
                          aria-label="Ver detalle"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>

                        {/* Botón Editar */}
                        <button
                          className="btn-act edit"
                          title="Editar"
                          onClick={() => setModal(p)}
                          aria-label="Editar"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                            <path d="m15 5 4 4" />
                          </svg>
                        </button>

                        {/* Botón Eliminar */}
                        <button
                          className="btn-act del"
                          title="Eliminar"
                          onClick={() => del(p)}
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
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!list.length && (
            <div className="empty-box">
              <span>Sin resultados coincidentes.</span>
              {q && (
                <button className="btn ghost sm" onClick={() => setQ("")}>
                  Limpiar búsqueda
                </button>
              )}
            </div>
          )}
        </div>

        {sp && (
          <div className="card detail">
            <div className="detail-head">
              <div className="detail-user">
                <span className="avatar">{getInitials(sp.nombre)}</span>
                <div>
                  <h3>{sp.nombre}</h3>
                  <div className="detail-sub">
                    {sp.cargo} · {sp.centro} · {sp.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="detail-close"
                onClick={() => setSel(null)}
                aria-label="Cerrar detalle"
              >
                ✕
              </button>
            </div>

            <label className="detail-label">TALLERES ASIGNADOS</label>
            {tal(sp.id).length ? (
              <div className="detail-grid">
                {tal(sp.id).map(t => (
                  <div key={t.id} className="detail-item">
                    <div className="info">
                      <b>{t.nombre}</b>
                      <small>
                        {t.dias.join(" – ")} · {t.recinto}
                      </small>
                    </div>
                    <span className={`pill ${t.estado === "Activo" ? "" : "s"}`}>{t.estado}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mut">Sin talleres asignados actualmente.</div>
            )}
          </div>
        )}
      </div>

      {modal && <ProfForm initial={modal} db={db} onSave={save} onClose={() => setModal(null)} />}
    </>
  );
}
