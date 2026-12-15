import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useMsal } from "@azure/msal-react";
import { api } from "../auth/apiClient";
import { useRoles } from "../auth/useRoles";

interface Prestacion {
  id: number;
  nombre: string;
  boxId: number;
  cuposDisponibles: number;
}

export default function NuevaAtencion({ onCreada }: { onCreada: () => void }) {
  const { instance } = useMsal();
  const roles = useRoles();
  const personal = roles.includes("Admin") || roles.includes("Recepcionista");

  const [prestaciones, setPrestaciones] = useState<Prestacion[]>([]);
  const [prestacionId, setPrestacionId] = useState("");
  const [paciente, setPaciente] = useState("");
  const [pacienteId, setPacienteId] = useState("");
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api
      .get<Prestacion[]>("/api/catalog/services")
      .then((res) => setPrestaciones(res.data))
      .catch(() => setError("No se pudo cargar el catálogo de prestaciones."));
  }, []);

  const enviar = async (event: FormEvent) => {
    event.preventDefault();
    const prestacion = prestaciones.find((p) => String(p.id) === prestacionId);
    if (!prestacion) return;
    const cuenta = instance.getActiveAccount();
    setEnviando(true);
    setError(null);
    try {
      await api.post("/api/appointments", {
        pacienteId: personal ? pacienteId : (cuenta?.localAccountId ?? "yo"),
        paciente: personal ? paciente : (cuenta?.name ?? cuenta?.username ?? "yo"),
        prestacion: prestacion.nombre,
        boxId: prestacion.boxId,
        fecha,
      });
      setPrestacionId("");
      setPaciente("");
      setPacienteId("");
      setFecha("");
      onCreada();
    } catch {
      setError("No se pudo crear la atención.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="table-toolbar entry-form" onSubmit={enviar}>
      {personal && (
        <>
          <label>
            Paciente
            <input required value={paciente} onChange={(e) => setPaciente(e.target.value)} />
          </label>
          <label>
            RUT o correo
            <input required value={pacienteId} onChange={(e) => setPacienteId(e.target.value)} />
          </label>
        </>
      )}
      <label>
        Prestación
        <select required value={prestacionId} onChange={(e) => setPrestacionId(e.target.value)}>
          <option value="">Seleccionar...</option>
          {prestaciones.map((p) => (
            <option key={p.id} value={p.id} disabled={p.cuposDisponibles <= 0}>
              {p.nombre} · box {p.boxId} ({p.cuposDisponibles} cupos)
            </option>
          ))}
        </select>
      </label>
      <label>
        Fecha y hora
        <input type="datetime-local" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>
      <button className="button button-primary" type="submit" disabled={enviando}>
        {enviando ? "Guardando..." : "Solicitar atención"}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
    </form>
  );
}
