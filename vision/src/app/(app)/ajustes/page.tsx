"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSite } from "@/lib/site/SiteProvider";
import { ROLE_LABELS } from "@/lib/domain/types";
import { APP_VERSION } from "@/lib/config";
import { env } from "@/lib/env";
import { Badge, Card, PageHeader, Section } from "@/components/ui/primitives";
import { IconBriefcase, IconCamera, IconChair, IconChevronRight, IconClock, IconCpu, IconShield, IconStore, IconTag, IconUser, IconUsers } from "@/components/ui/icons";

function Item({ href, icon, title, desc }: { href: string; icon: ReactNode; title: string; desc: string }) {
  return (
    <Link href={href} className="list-row list-link">
      <span className="list-icon">{icon}</span>
      <div className="list-main">
        <strong>{title}</strong>
        <small className="muted">{desc}</small>
      </div>
      <IconChevronRight size={18} />
    </Link>
  );
}

export default function AjustesPage() {
  const auth = useAuth();
  const { membership, role } = useSite();
  const email = auth.status === "signed_in" ? auth.session.user.email : "";
  let host = "";
  try {
    host = new URL(env.supabaseUrl).host;
  } catch {
    host = "—";
  }
  return (
    <>
      <PageHeader title="Perfil" subtitle={`${email ?? ""} · ${membership.site_name}`} />
      <Section title="Negocio">
        <div className="list">
          <Item href="/ajustes/negocios/" icon={<IconStore size={18} />} title="Negocios" desc="Good Barber y Glamour Studio: nombres y colores" />
          <Item href="/ajustes/empleados/" icon={<IconBriefcase size={18} />} title="Empleados" desc="Personal, puestos, comisiones y horarios" />
          <Item href="/ajustes/servicios/" icon={<IconTag size={18} />} title="Servicios y precios" desc="Catálogo de cada negocio" />
          <Item href="/ajustes/horarios/" icon={<IconClock size={18} />} title="Horarios" desc="Horario comercial por negocio" />
        </div>
      </Section>
      <Section title="Acceso y seguridad">
        <div className="list">
          <Item href="/ajustes/usuarios/" icon={<IconUsers size={18} />} title="Usuarios y permisos" desc="Cuentas, roles y contraseñas" />
          <Item href="/seguridad/" icon={<IconShield size={18} />} title="Eventos de seguridad" desc="Alertas registradas y su revisión" />
          <Item href="/ajustes/cuenta/" icon={<IconUser size={18} />} title="Mi cuenta" desc={email ?? ""} />
        </div>
      </Section>
      <Section title="Cámaras y zonas" description="Configuración lista para la Fase 2 (visión por cámaras).">
        <div className="list">
          <Item href="/ajustes/camaras/" icon={<IconCamera size={18} />} title="Cámaras" desc="Inventario de las Tapo y líneas de conteo" />
          <Item href="/ajustes/estaciones/" icon={<IconChair size={18} />} title="Estaciones y zonas" desc="Sillas, mesas y su zona en la imagen" />
          <Item href="/ajustes/red/" icon={<IconCpu size={18} />} title="Diagnóstico de red" desc="Comprobar Izzi y CGNAT desde el local" />
        </div>
      </Section>
      <Section title="Sistema">
        <Card>
          <dl className="kv">
            <div><dt>Tu rol</dt><dd><Badge tone="accent">{ROLE_LABELS[role]}</Badge></dd></div>
            <div><dt>Zona horaria</dt><dd>{membership.timezone}</dd></div>
            <div><dt>Base de datos</dt><dd className="break">{host} · esquema {env.supabaseSchema}</dd></div>
            <div><dt>Versión</dt><dd>{APP_VERSION}</dd></div>
          </dl>
        </Card>
      </Section>
    </>
  );
}
