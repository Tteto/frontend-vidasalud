import { useEffect, useState } from "react";
import { api } from "../auth/apiClient";
import { useRoles } from "../auth/useRoles";

interface Atencion {
  id: number;
  paciente: string;
  prestacion: string;
  estado: string;
  fecha: string;
}

interface Kpis {
  atencionesPorHora: number;
  tiempoEsperaPromedioMinutos: number;
  enEspera: number;
  enAtencion: number;
}

function Lista({ titulo, atenciones }: { titulo: string; atenciones: Atencion[] }) {
  return (
    <div className="chart-placeholder">
      <p className="kpi-label">{titulo} · {atenciones.length}</p>
      {atenciones.length === 0 ? (
        <p className="kpi-footnote">Sin atenciones por ahora.</p>
      ) : (
        <div className="table-wrap"><table className="data-table"><tbody>
          {atenciones.map((a) => (
            <tr key={a.id}>
              <td><strong>{a.paciente}</strong></td>
              <td>{a.prestacion}</td>
              <td>{new Date(a.fecha).toLocaleString("es-CL")}</td>
              <td>{a.estado.replace("_", " ")}</td>
            </tr>
          ))}
        </tbody></table></div>
      )}
    </div>
  );
}

export default function ResumenRol() {
  const roles = useRoles();
  const admin = roles.includes("Admin");
  const recepcion = roles.includes("Recepcionista");
  const auditor = roles.includes("Auditor");
  const paciente = !admin && !recepcion && !auditor;

  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [atenciones, setAtenciones] = useState<Atencion[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (admin) {
      api.get<Kpis>("/api/report/kpis?range=last24h")
        .then((res) => setKpis(res.data))
        .catch(() => setError(true));
    }
    if (recepcion || paciente) {
      api.get<Atencion[]>("/api/appointments")
        .then((res) => setAtenciones(res.data))
        .catch(() => setError(true));
    }
  }, [admin, recepcion, paciente]);

  if (error) return <p className="kpi-footnote">No se pudo cargar el resumen.</p>;

  const activas = atenciones.filter((a) => a.estado !== "CERRADA" && a.estado !== "CANCELADA");

  return (
    <>
      {admin && kpis && (
        <div className="kpi-grid">
          <article className="kpi-card"><span className="kpi-label">ATENCIONES / HORA</span><p className="kpi-value">{kpis.atencionesPorHora}</p></article>
          <article className="kpi-card"><span className="kpi-label">ESPERA PROMEDIO</span><p className="kpi-value">{kpis.tiempoEsperaPromedioMinutos} <small>min</small></p></article>
          <article className="kpi-card"><span className="kpi-label">EN ESPERA / ATENCIÓN</span><p className="kpi-value">{kpis.enEspera} / {kpis.enAtencion}</p></article>
        </div>
      )}
      {recepcion && (
        <>
          <Lista titulo="SALA DE ESPERA" atenciones={activas.filter((a) => a.estado === "EN_ESPERA")} />
          <Lista titulo="PENDIENTES" atenciones={activas.filter((a) => a.estado === "SOLICITADA" || a.estado === "CONFIRMADA")} />
        </>
      )}
      {paciente && <Lista titulo="MIS PRÓXIMAS ATENCIONES" atenciones={activas} />}
    </>
  );
}
