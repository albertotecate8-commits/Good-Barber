"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { IconChart, IconHome, IconReceipt, IconSettings, IconUsers } from "../ui/icons";

type Item = { href: string; label: string; icon: ReactNode; active: boolean };

/**
 * Navegación principal (barra inferior en el iPhone, columna lateral en
 * escritorio). Los negocios se abren desde Inicio; Seguridad, desde Ajustes.
 */
export function BottomNav() {
  const pathname = usePathname();
  const is = (p: string) => pathname.startsWith(p);
  const items: Item[] = [
    { href: "/inicio/", label: "Inicio", icon: <IconHome />, active: is("/inicio") || is("/negocio") },
    { href: "/servicios/", label: "Servicios", icon: <IconReceipt />, active: is("/servicios") },
    { href: "/clientes/", label: "Clientes", icon: <IconUsers />, active: is("/clientes") },
    { href: "/reportes/", label: "Reportes", icon: <IconChart />, active: is("/reportes") },
    { href: "/ajustes/", label: "Ajustes", icon: <IconSettings />, active: is("/ajustes") || is("/seguridad") },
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
