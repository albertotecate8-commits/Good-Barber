"use client";

import { fetchEmployeeHours, fetchEmployees, fetchPositions, fetchServiceTypes, fetchStations } from "../data/queries";
import { useSite } from "../site/SiteProvider";
import type { Employee, EmployeeHoursRow, Position, ServiceType, Station } from "../domain/types";
import { useAsync } from "./useAsync";

export type Catalog = {
  employees: Employee[];
  positions: Position[];
  serviceTypes: ServiceType[];
  employeeHours: EmployeeHoursRow[];
  stations: Station[];
};

/** Empleados, puestos, catálogo de servicios y horarios del establecimiento. */
export function useCatalog() {
  const { membership, businesses } = useSite();
  const ids = businesses.map((b) => b.id);
  return useAsync<Catalog>(async () => {
    const [employees, positions, serviceTypes, stations] = await Promise.all([
      fetchEmployees(membership.site_id),
      fetchPositions(membership.site_id),
      fetchServiceTypes(ids),
      fetchStations(ids),
    ]);
    const employeeHours = await fetchEmployeeHours(employees.map((e) => e.id));
    return { employees, positions, serviceTypes, employeeHours, stations };
  }, [membership.site_id, ids.join(",")]);
}

export function employeeName(employees: Employee[], id: string | null): string {
  if (!id) return "Sin asignar";
  return employees.find((e) => e.id === id)?.display_name ?? "Empleado eliminado";
}

export function serviceName(types: ServiceType[], id: string | null): string {
  if (!id) return "Servicio sin catálogo";
  return types.find((t) => t.id === id)?.name ?? "Servicio eliminado";
}

/** Empleados que pueden atender en un negocio (los de ese negocio y los de ambos). */
export function employeesFor(employees: Employee[], businessId: string, includeId?: string | null): Employee[] {
  return employees.filter((e) => (e.active && (e.business_id === null || e.business_id === businessId)) || e.id === includeId);
}
