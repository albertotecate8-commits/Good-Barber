"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconGrid, IconHome, IconTrend, IconUser } from "../ui/icons";

type Item = { href: string; label: string; icon: ReactNode; active: boolean };

/**
 * Navegación principal: píldora flotante con 4 iconos en el iPhone y columna
 * lateral en escritorio. Servicios y Clientes se abren desde Inicio; los
 * reportes completos, desde Análisis; seguridad y usuarios, desde Perfil.
 */
export function BottomNav() {
  const pathname = usePathname();
  const is = (...ps: string[]) => ps.some((p) => pathname.startsWith(p));
  const items: Item[] = [
    { href: "/inicio/", label: "Inicio", icon: <IconHome />, active: is("/inicio", "/negocio", "/servicios", "/clientes") },
    { href: "/dispositivos/", label: "Dispositivos", icon: <IconGrid />, active: is("/dispositivos") },
    { href: "/analisis/", label: "Análisis", icon: <IconTrend />, active: is("/analisis", "/reportes") },
    { href: "/ajustes/", label: "Perfil", icon: <IconUser />, active: is("/ajustes", "/seguridad") },
  ];
  return (
    <nav className="nav" aria-label="Navegación principal">
      {items.map((it) => (
        <Link key={it.href} href={it.href} className={it.active ? "nav-item active" : "nav-item"} aria-current={it.active ? "page" : undefined}>
          <span className="nav-icon">{it.icon}</span>
          <span className="nav-label">{it.label}</span>
        </Link>
      ))}
    </nav>
  );
}
