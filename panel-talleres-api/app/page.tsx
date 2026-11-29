"use client";
import { useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useDB } from "@/lib/useDB";
import { PCOL, PROGRAMAS, STATS, pcol } from "@/lib/db";
import "./dashboard.css";

// Helper para calcular un path SVG suave con curvas cúbicas de Bézier
function getSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export default function DashboardPage() {
  const { db, stats } = useDB();
  const activeStats = stats ?? STATS;
  const T = db.talleres;
  const activos = T.filter(t => t.estado === "Activo").length;
  const enrolados = T.reduce((s, t) => s + t.inscritos, 0);
  const asis = activeStats.asistenciaMensual.length > 0
    ? activeStats.asistenciaMensual[activeStats.asistenciaMensual.length - 1][1]
    : 0;

  // Coordenadas calculadas para el gráfico de Asistencia Mensual
  // Ancho viewBox expandido a 680 para que 'Sep' (x=640) tenga margen suficiente y no se corte
  const pts = activeStats.asistenciaMensual.map(([m, v], i) => ({
    x: 45 + i * 118,
    y: 190 - (v - 50) * 3.4,
    m,
    v
  }));
  const smoothCurve = getSmoothCurvePath(pts);

  const tot = activeStats.edades.reduce((s, e) => s + e[1], 0);
  let acc = 0;
  const resumen = PROGRAMAS.map(p => ({
    p,
    ins: T.filter(t => t.programa === p).reduce((s, t) => s + t.inscritos, 0),
    pct: activeStats.asistenciaPrograma[p] ?? 0
  }));

  // Estados de hover para tooltips
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; m: string; v: number } | null>(null);
  const [hoveredDonut, setHoveredDonut] = useState<{ label: string; pct: number; color: string; index: number } | null>(null);

  return (
    <>
      <PageHeader title="Tablero Analítico" />
      <div className="cont">
        {/* Tarjetas KPI con animación escalonada */}
        <div className="grid4">
          <div className="card kpi animate-card kpi-1">
            <small>Talleres Activos</small>
            <b style={{ color: "var(--blue)" }}>{activos}</b>
            <small>{T.length} registrados</small>
          </div>
          <div className="card kpi animate-card kpi-2">
            <small>Asistencia General</small>
            <b style={{ color: "var(--green)" }}>{asis}%</b>
            <small>Meta: {activeStats.metaAsistencia}%</small>
          </div>
          <div className="card kpi animate-card kpi-3">
            <small>Tasa de Deserción</small>
            <b style={{ color: "var(--red)" }}>{activeStats.desercion}%</b>
            <small>▲ 2.1% vs anterior</small>
          </div>
          <div className="card kpi animate-card kpi-4">
            <small>Usuarios Enrolados</small>
            <b style={{ color: "var(--brown)" }}>{enrolados}</b>
            <small>{activeStats.nuevosMes} nuevos en sep.</small>
          </div>
        </div>

        <div className="grid2">
          {/* Asistencia Mensual con curva Bézier suave y Hover Tooltip */}
          <div className="card animate-card chart-card-1">
            <h3>Asistencia Mensual</h3>
            <div className="sub">Abril – Septiembre 2026</div>

            <div className="chart-container-rel">
              {hoveredPoint && (
                <div
                  className="chart-tooltip"
                  style={{
                    left: `${(hoveredPoint.x / 680) * 100}%`,
                    top: `${(hoveredPoint.y / 230) * 100}%`
                  }}
                >
                  <b>{hoveredPoint.m}</b>
                  <div className="val-blue">Asistencia : {hoveredPoint.v}%</div>
                </div>
              )}

              <svg viewBox="0 0 680 230" width="100%">
                {/* Líneas guía horizontales de porcentaje */}
                {[50, 65, 80, 100].map(v => (
                  <g key={v}>
                    <line
                      x1="40"
                      x2="660"
                      y1={190 - (v - 50) * 3.4}
                      y2={190 - (v - 50) * 3.4}
                      stroke="#eee"
                      strokeDasharray="4"
                    />
                    <text x="0" y={194 - (v - 50) * 3.4} fontSize="11" fill="#999">
                      {v}
                    </text>
                  </g>
                ))}

                {/* Línea vertical guía sutil al hacer hover */}
                {hoveredPoint && (
                  <line
                    x1={hoveredPoint.x}
                    x2={hoveredPoint.x}
                    y1={30}
                    y2={190}
                    stroke="#1f5f99"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                    opacity="0.45"
                  />
                )}

                {/* Curva suave con Bézier cúbico animada al cargar */}
                <path
                  d={smoothCurve}
                  fill="none"
                  stroke="#1f5f99"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  className="chart-line-smooth"
                />

                {/* Puntos y áreas interactivas de hover */}
                {pts.map(p => {
                  const isHovered = hoveredPoint?.m === p.m;
                  return (
                    <g key={p.m}>
                      {/* Círculo indicador */}
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isHovered ? 7 : 5}
                        fill="#1f5f99"
                        stroke="#ffffff"
                        strokeWidth={isHovered ? 2.5 : 1.5}
                        style={{
                          transition: "r 0.2s ease, stroke-width 0.2s ease",
                          pointerEvents: "none"
                        }}
                      />
                      {/* Etiqueta del mes */}
                      <text
                        x={p.x}
                        y="215"
                        fontSize="11"
                        fill={isHovered ? "#1f5f99" : "#999"}
                        fontWeight={isHovered ? "bold" : "normal"}
                        textAnchor="middle"
                        style={{ transition: "fill 0.2s ease" }}
                      >
                        {p.m}
                      </text>
                      {/* Zona invisible amplia para capturar el cursor */}
                      <rect
                        x={p.x - 30}
                        y="20"
                        width="60"
                        height="200"
                        fill="transparent"
                        style={{ cursor: "pointer" }}
                        onMouseEnter={() => setHoveredPoint(p)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Gráfico Distribución por Edad (Dona interactiva) */}
          <div className="card animate-card chart-card-2">
            <div>
              <h3>Distribución por Edad</h3>
              <div className="sub">Participantes activos</div>
            </div>

            <div className="chart-container-rel donut-container">
              {hoveredDonut && (
                <div
                  className="chart-tooltip"
                  style={{
                    left: "50%",
                    top: "40%",
                    transform: "translate(-50%, -50%)"
                  }}
                >
                  <b style={{ color: hoveredDonut.color }}>{hoveredDonut.label}</b>
                  <div className="val-color">{hoveredDonut.pct}% de participantes</div>
                </div>
              )}

              <svg viewBox="0 0 160 160" style={{ width: "100%", maxWidth: "250px", height: "auto" }}>
                <g transform="rotate(-90 80 80)">
                  {STATS.edades.map((e, i) => {
                    const pctVal = Math.round((e[1] / tot) * 100);
                    const len = (e[1] / tot) * 377;
                    const o = -acc;
                    acc += len;
                    const isHovered = hoveredDonut?.index === i;
                    const isDimmed = hoveredDonut !== null && !isHovered;

                    return (
                      <circle
                        key={i}
                        cx="80"
                        cy="80"
                        r="60"
                        fill="none"
                        stroke={PCOL[i]}
                        strokeWidth="22"
                        strokeDasharray={`${len - 2} ${377 - len + 2}`}
                        strokeDashoffset={o}
                        className={`donut-segment ${isHovered ? "active" : ""} ${isDimmed ? "dimmed" : ""}`}
                        onMouseEnter={() =>
                          setHoveredDonut({
                            label: e[0],
                            pct: pctVal,
                            color: PCOL[i],
                            index: i
                          })
                        }
                        onMouseLeave={() => setHoveredDonut(null)}
                      />
                    );
                  })}
                </g>
              </svg>
            </div>

            <div className="legend">
              {STATS.edades.map((e, i) => {
                const isHovered = hoveredDonut?.index === i;
                return (
                  <span
                    key={e[0]}
                    style={{
                      color: PCOL[i],
                      fontWeight: isHovered ? "700" : "400",
                      cursor: "pointer",
                      transition: "opacity 0.2s ease, font-weight 0.2s ease",
                      opacity: hoveredDonut !== null && !isHovered ? 0.4 : 1
                    }}
                    onMouseEnter={() =>
                      setHoveredDonut({
                        label: e[0],
                        pct: Math.round((e[1] / tot) * 100),
                        color: PCOL[i],
                        index: i
                      })
                    }
                    onMouseLeave={() => setHoveredDonut(null)}
                  >
                    ● {e[0]}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        {/* Resumen por Programa con barras animadas */}
        <div className="card animate-card summary-card">
          <h3>Resumen por Programa de Salud</h3>
          {resumen.map(r => (
            <div className="prog" key={r.p}>
              <span className="dot" style={{ background: pcol(r.p) }} />
              <span className="name">{r.p}</span>
              <span className="ins">{r.ins} inscritos</span>
              <div className="bar">
                <i style={{ width: `${r.pct}%`, background: pcol(r.p) }} />
              </div>
              <b className="pct" style={{ color: pcol(r.p) }}>
                {r.pct}%
              </b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
