import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../auth/apiClient";
import { useHasRole } from "../auth/useRoles";

interface Prestacion {
  id: number;
  nombre: string;
  precio: number;
  boxId: number;
  cuposDisponibles: number;
}

const VACIO = { nombre: "", precio: "", boxId: "", cupos: "" };

export default function Catalog() {
  const esAdmin = useHasRole("Admin");
  const [prestaciones, setPrestaciones] = useState<Prestacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(VACIO);
  const [editando, setEditando] = useState<number | null>(null);

  const cargar = useCallback(() => {
    api.get<Prestacion[]>("/api/catalog/services")
      .then((res) => setPrestaciones(res.data))
      .catch(() => setError("Error al cargar el catálogo."))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const limpiar = () => {
    setForm(VACIO);
    setEditando(null);
  };

  const guardar = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const datos = { precio: Number(form.precio), cuposDisponibles: Number(form.cupos) };
    try {
      if (editando === null) {
        await api.post("/api/catalog/services", { ...datos, nombre: form.nombre, boxId: Number(form.boxId) });
      } else {
        await api.put(`/api/catalog/services/${editando}`, datos);
      }
      limpiar();
      cargar();
    } catch {
      setError("No se pudo guardar la prestación.");
    }
  };

  const eliminar = async (p: Prestacion) => {
    if (!window.confirm(`¿Eliminar "${p.nombre}"?`)) return;
    setError(null);
    try {
      await api.delete(`/api/catalog/services/${p.id}`);
      limpiar();
      cargar();
    } catch {
      setError("No se pudo eliminar la prestación.");
    }
  };

  const editar = (p: Prestacion) => {
    setEditando(p.id);
    setForm({ nombre: p.nombre, precio: String(p.precio), boxId: String(p.boxId), cupos: String(p.cuposDisponibles) });
  };

  if (cargando) return <div className="loading-state"><span className="state-icon">↻</span><p>Cargando catálogo...</p></div>;

  return (
    <div className="portal-page">
      <header className="portal-page-header"><div><p className="eyebrow">Administración</p><h1>Catálogo</h1><p>Gestiona las prestaciones y la disponibilidad de tu red.</p></div><span className="portal-count">{prestaciones.length} servicios</span></header>
      {error && <div className="error-state inline-error"><span className="state-icon">!</span><p>{error}</p></div>}
      {esAdmin && (
        <form className="table-toolbar entry-form" onSubmit={guardar}>
          <label>Nombre<input required disabled={editando !== null} value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} /></label>
          <label>Precio<input required type="number" min="0" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} /></label>
          <label>Box<input required type="number" min="1" disabled={editando !== null} value={form.boxId} onChange={(e) => setForm({ ...form, boxId: e.target.value })} /></label>
          <label>Cupos<input required type="number" min="0" value={form.cupos} onChange={(e) => setForm({ ...form, cupos: e.target.value })} /></label>
          <button className="button button-primary" type="submit">{editando === null ? "Agregar" : "Guardar cambios"}</button>
          {editando !== null && <button className="table-action" type="button" onClick={limpiar}>Cancelar</button>}
        </form>
      )}
      {prestaciones.length === 0 && <div className="data-card empty-state"><span className="state-icon">+</span><h2>Catálogo vacío</h2><p>Aún no hay prestaciones disponibles.</p></div>}
      {prestaciones.length > 0 && <div className="data-card table-wrap"><table className="data-table">
        <thead>
          <tr><th>ID</th><th>Nombre</th><th>Precio</th><th>Box</th><th>Cupos</th>{esAdmin && <th>Acciones</th>}</tr>
        </thead>
        <tbody>
          {prestaciones.map((p) => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.nombre}</td>
              <td>${p.precio.toLocaleString("es-CL")}</td>
              <td>{p.boxId}</td>
              <td>{p.cuposDisponibles}</td>
              {esAdmin && <td><button className="table-action" onClick={() => editar(p)}>Editar</button> <button className="table-action" onClick={() => eliminar(p)}>Eliminar</button></td>}
            </tr>
          ))}
        </tbody>
      </table></div>}
    </div>
  );
}
