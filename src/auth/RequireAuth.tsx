import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import { InteractionStatus } from "@azure/msal-browser";
import type { Rol } from "./useRoles";
import { useRolesState } from "./useRoles";

interface Props {
  children: ReactNode;
  /** Si se omite, solo exige estar autenticado (cualquier rol). */
  rolesPermitidos?: Rol[];
}

function Cargando() {
  return (
    <div className="loading-state" role="status">
      <span className="state-icon" aria-hidden="true">
        ↻
      </span>
      <p>Verificando tu sesión...</p>
    </div>
  );
}

export function RequireAuth({ children, rolesPermitidos }: Props) {
  const isAuthenticated = useIsAuthenticated();
  const { inProgress } = useMsal();
  const { roles, cargando } = useRolesState();

  // Mientras MSAL procesa un login, isAuthenticated puede ser false un instante.
  if (inProgress !== InteractionStatus.None) return <Cargando />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Espera a tener los roles antes de decidir; si no, redirige a /sin-permiso antes de tiempo.
  if (cargando) return <Cargando />;

  if (rolesPermitidos && !rolesPermitidos.some((r) => roles.includes(r))) {
    return <Navigate to="/sin-permiso" replace />;
  }

  return <>{children}</>;
}
