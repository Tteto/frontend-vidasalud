import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../auth/apiClient";

interface Evento {
  eventoId: string;
  atencionId: number;
  pacienteId: string;
  prestacion: string;
  boxId: number;
  accion: string;
  ocurridoEn: string;
  realizadoPor: string | null;
}

const ACCIONES = ["SOLICITADA", "CONFIRMADA", "EN_ESPERA", "EN_ATENCION", "CERRADA", "CANCELADA"];

export default function Audit() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [filtros, setFiltros] = useState({ pacienteId: "", usuario: "", accion: "", from: "", to: "" });
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback((f: Record<string, string>) => {
    const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ""));
    api.get<Evento[]>("/api/audit/events", { params })
      .then((res) => {
        setEventos(res.data);
        setError(null);
      })
      .catch(() => setError("No se pudo cargar la auditoría."));
  }, []);

  useEffect(() => {
    cargar({});
  }, [cargar]);

  const filtrar = (event: FormEvent) => {
    event.preventDefault();
    cargar(filtros);
  };

  return (
    <div className="portal-page">
      <header className="portal-page-header"><div><p className="eyebrow">Trazabilidad</p><h1>Auditoría</h1><p>Historial de eventos de cada atención (solo lectura).</p></div><span className="portal-count">{eventos.length} eventos</span></header>
      {error && <div className="error-state inline-error"><span className="state-icon">!</span><p>{error}</p></div>}
      <form className="table-toolbar entry-form" onSubmit={filtrar}>
        <label>Paciente (ID)<input value={filtros.pacienteId} onChange={(e) => setFiltros({ ...filtros, pacienteId: e.target.value })} /></label>
        <label>Usuario<input value={filtros.usuario} onChange={(e) => setFiltros({ ...filtros, usuario: e.target.value })} /></label>
        <label>Tipo de evento<select value={filtros.accion} onChange={(e) => setFiltros({ ...filtros, accion: e.target.value })}><option value="">Todos</option>{ACCIONES.map((a) => <option key={a} value={a}>{a.replace("_", " ")}</option>)}</select></label>
        <label>Desde<input type="datetime-local" value={filtros.from} onChange={(e) => setFiltros({ ...filtros, from: e.target.value })} /></label>
        <label>Hasta<input type="datetime-local" value={filtros.to} onChange={(e) => setFiltros({ ...filtros, to: e.target.value })} /></label>
        <button className="button button-primary" type="submit">Filtrar</button>
      </form>
      <div className="data-card table-wrap"><table className="data-table">
        <thead><tr><th>Fecha</th><th>Atención</th><th>Evento</th><th>Prestación</th><th>Box</th><th>Paciente</th><th>Realizado por</th></tr></thead>
        <tbody>
          {eventos.map((e) => (
            <tr key={e.eventoId}>
              <td>{new Date(e.ocurridoEn).toLocaleString("es-CL")}</td>
              <td>#{e.atencionId}</td>
              <td>{e.accion.replace("_", " ")}</td>
              <td>{e.prestacion}</td>
              <td>{e.boxId}</td>
              <td>{e.pacienteId}</td>
              <td>{e.realizadoPor ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
