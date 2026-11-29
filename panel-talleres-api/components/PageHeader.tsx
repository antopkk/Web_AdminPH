"use client";
import { useState, useRef, useEffect } from "react";
import { useDB } from "@/lib/useDB";

export default function PageHeader({ title }: { title: string }) {
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { db } = useDB();

  const rawDate = new Date().toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const dateFormatted = rawDate.charAt(0).toUpperCase() + rawDate.slice(1);

  // Alertas calculadas dinámicamente desde useDB
  const sinProfesor = db.talleres.filter(t => t.profesorId === null);
  const suspendidos = db.talleres.filter(t => t.estado === "Suspendido");
  const totalAlertas = sinProfesor.length + suspendidos.length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  return (
    <header className="top">
      <div className="top-text">
        <h1>{title}</h1>
        <p className="date">{dateFormatted}</p>
      </div>

      <div className="top-actions" ref={popoverRef}>
        <button
          type="button"
          className={`notif-btn ${open ? "active" : ""}`}
          onClick={() => setOpen(!open)}
          aria-label="Notificaciones"
          title="Notificaciones y alertas"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
          {totalAlertas > 0 && <span className="notif-badge" />}
        </button>

        {open && (
          <div className="notif-popover">
            <div className="notif-header">
              <b>Alertas del Sistema</b>
              <span className="notif-count">{totalAlertas} pendientes</span>
            </div>

            <div className="notif-body">
              {totalAlertas === 0 ? (
                <div className="notif-empty">Sin alertas pendientes. Todo está al día.</div>
              ) : (
                <div className="notif-list">
                  {sinProfesor.map(t => (
                    <div key={`sin-prof-${t.id}`} className="notif-item warn">
                      <span className="notif-dot" />
                      <div>
                        <strong>{t.nombre}</strong>
                        <p>Taller sin profesor o monitor asignado.</p>
                      </div>
                    </div>
                  ))}
                  {suspendidos.map(t => (
                    <div key={`susp-${t.id}`} className="notif-item alert">
                      <span className="notif-dot" />
                      <div>
                        <strong>{t.nombre}</strong>
                        <p>Taller actualmente en estado suspendido.</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
