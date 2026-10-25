import { createContext, useContext } from "react";

export type Rol = "Admin" | "Recepcionista" | "Paciente" | "Auditor";

export interface RolesState {
  roles: Rol[];
  cargando: boolean;
}

export const RolesContext = createContext<RolesState>({
  roles: [],
  cargando: true,
});

/** Roles del usuario actual, leídos por RolesProvider desde los tokens. */
export function useRoles(): Rol[] {
  return useContext(RolesContext).roles;
}

export function useRolesState(): RolesState {
  return useContext(RolesContext);
}

export function useHasRole(rol: Rol): boolean {
  return useRoles().includes(rol);
}
