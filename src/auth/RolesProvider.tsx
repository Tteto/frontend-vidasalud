import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useMsal } from "@azure/msal-react";
import { API_SCOPES } from "./authConfig";
import { RolesContext } from "./useRoles";
import type { Rol, RolesState } from "./useRoles";

const ROLES_VALIDOS: Rol[] = ["Admin", "Recepcionista", "Paciente", "Auditor"];

function decodificarJwt(token: string): Record<string, unknown> {
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = new TextDecoder().decode(
      Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function extraerRoles(claims: unknown): string[] {
  const roles = (claims as { roles?: unknown } | undefined)?.roles;
  return Array.isArray(roles)
    ? roles.filter((r): r is string => typeof r === "string")
    : [];
}

export function RolesProvider({ children }: { children: ReactNode }) {
  const { instance, accounts } = useMsal();
  const accountId = (instance.getActiveAccount() ?? accounts[0])?.homeAccountId;
  const [resultado, setResultado] = useState<{
    accountId: string;
    roles: Rol[];
  } | null>(null);

  useEffect(() => {
    if (!accountId) return;
    const account = instance
      .getAllAccounts()
      .find((a) => a.homeAccountId === accountId);
    if (!account) return;

    let cancelado = false;
    const desdeIdToken = extraerRoles(account.idTokenClaims);

    instance
      .acquireTokenSilent({ scopes: API_SCOPES, account })
      .then((r) => extraerRoles(decodificarJwt(r.accessToken)))
      .catch(() => [] as string[])
      .then((desdeAccessToken) => {
        if (cancelado) return;
        const todos = new Set([...desdeIdToken, ...desdeAccessToken]);
        setResultado({
          accountId,
          roles: ROLES_VALIDOS.filter((r) => todos.has(r)),
        });
      });

    return () => {
      cancelado = true;
    };
  }, [instance, accountId]);

  const state: RolesState = !accountId
    ? { roles: [], cargando: false }
    : resultado?.accountId === accountId
      ? { roles: resultado.roles, cargando: false }
      : { roles: [], cargando: true };

  return (
    <RolesContext.Provider value={state}>{children}</RolesContext.Provider>
  );
}
