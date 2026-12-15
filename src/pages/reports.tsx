import { useCallback, useEffect, useState } from "react";
import { api } from "../auth/apiClient";

interface Kpis {
  range: string;
  atencionesPorHora: number;
  tiempoEsperaPromedioMinutos: number;
  enEspera: number;
  enAtencion: number;
}

interface Box {
  boxId: number;
  ocupado: boolean;
  atencionId: number | null;
  prestacion: string | null;
  actualizadoEn: string;
}

interface OcupacionBoxes {
  totalBoxes: number;
  ocupados: number;
  libres: number;
  boxes: Box[];
}

interface TopServicios {
  range: string;
  prestaciones: { prestacion: string; totalAtenciones: number }[];
}

const REFRESCO_MS = 5000;

export default function Reports() {
  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [ocupacion, setOcupacion] = useState<OcupacionBoxes | null>(null);
  const [top, setTop] = useState<TopServicios | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(() => {
    Promise.all([
      api.get<Kpis>("/api/report/kpis?range=last24h"),
      api.get<OcupacionBoxes>("/api/report/boxes"),
      api.get<TopServicios>("/api/report/top-services?range=last7d"),
    ])
      .then(([resKpis, resBoxes, resTop]) => {
        setTop(resTop.data);
        setKpis(resKpis.data);
        setOcupacion(resBoxes.data);
        setError(null);
      })
      .catch((err) => {
        console.error(err);
        setError("Error al cargar los KPIs.");
      });
  }, []);

  useEffect(() => {
    cargar();
    const intervalo = window.setInterval(cargar, REFRESCO_MS);
    return () => window.clearInterval(intervalo);
  }, [cargar]);

  if (error && !kpis) return <div className="error-state"><span className="state-icon">!</span><p>{error}</p></div>;
  if (!kpis) return <div className="loading-state"><span className="state-icon">↻</span><p>Cargando indicadores...</p></div>;

  return (
    <div className="portal-page">
      <header className="portal-page-header"><div><p className="eyebrow">Visión operativa</p><h1>Reportería</h1><p>Indicadores en tiempo real calculados a partir de los eventos de atenciones (Kafka).</p></div><span className="portal-count">{kpis.range}</span></header>
      <div className="kpi-grid"><article className="kpi-card"><span className="kpi-label">ATENCIONES / HORA</span><p className="kpi-value">{kpis.atencionesPorHora}</p><p className="kpi-footnote">Cerradas en la última hora</p></article><article className="kpi-card"><span className="kpi-label">ESPERA PROMEDIO</span><p className="kpi-value">{kpis.tiempoEsperaPromedioMinutos} <small>min</small></p><p className="kpi-footnote">Tiempo hasta ser atendido</p></article><article className="kpi-card"><span className="kpi-label">EN ESPERA / ATENCIÓN</span><p className="kpi-value">{kpis.enEspera} / {kpis.enAtencion}</p><p className="kpi-footnote">Personas en flujo activo</p></article></div>
      <div className="chart-placeholder"><p className="kpi-label">FLUJO ACTUAL</p><div className="flow-metric"><span>En espera</span><strong>{kpis.enEspera}</strong><div className="metric-track"><span style={{ width: `${Math.min(kpis.enEspera * 10, 100)}%` }} /></div></div><div className="flow-metric"><span>En atención</span><strong>{kpis.enAtencion}</strong><div className="metric-track active"><span style={{ width: `${Math.min(kpis.enAtencion * 10, 100)}%` }} /></div></div></div>
      <div className="chart-placeholder">
        <p className="kpi-label">PRESTACIONES MÁS DEMANDADAS</p>
        {!top || top.prestaciones.length === 0 ? (
          <p className="kpi-footnote">Aún no hay atenciones registradas.</p>
        ) : (
          top.prestaciones.map((p) => (
            <div className="flow-metric" key={p.prestacion}>
              <span>{p.prestacion}</span>
              <strong>{p.totalAtenciones}</strong>
              <div className="metric-track"><span style={{ width: `${(p.totalAtenciones / top.prestaciones[0].totalAtenciones) * 100}%` }} /></div>
            </div>
          ))
        )}
      </div>
      <div className="chart-placeholder">
        <p className="kpi-label">OCUPACIÓN DE BOXES {ocupacion ? `· ${ocupacion.ocupados} ocupados de ${ocupacion.totalBoxes}` : ""}</p>
        {!ocupacion || ocupacion.boxes.length === 0 ? (
          <p className="kpi-footnote">Aún no hay boxes con movimiento. Se llenan cuando una atención pasa a "en atención".</p>
        ) : (
          <div className="box-grid">
            {ocupacion.boxes.map((b) => (
              <article key={b.boxId} className={`box-card ${b.ocupado ? "ocupado" : "libre"}`}>
                <span className="kpi-label">BOX {b.boxId}</span>
                <strong>{b.ocupado ? "Ocupado" : "Libre"}</strong>
                <small>{b.ocupado ? `${b.prestacion ?? ""} · atención #${b.atencionId}` : "Disponible"}</small>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
