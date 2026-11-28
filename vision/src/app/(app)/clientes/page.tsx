"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSite } from "@/lib/site/SiteProvider";
import { useAsync } from "@/lib/hooks/useAsync";
import { countClients, searchClients } from "@/lib/data/queries";
import { ClientSheet } from "@/components/admin/ClientSheet";
import { Badge, Button, EmptyState, ErrorBlock, LoadingBlock, PageHeader, Section, TextInput } from "@/components/ui/primitives";
import { IconChevronRight, IconPlus, IconUser, IconUsers } from "@/components/ui/icons";

export default function ClientesPage() {
  const { membership, canOperate } = useSite();
  const router = useRouter();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setQuery(text), 250);
    return () => clearTimeout(t);
  }, [text]);

  const results = useAsync(() => searchClients(membership.site_id, query, 100), [membership.site_id, query]);
  const total = useAsync(() => countClients(membership.site_id), [membership.site_id]);

  return (
    <>
      <PageHeader
        title="Clientes"
        subtitle={total.data !== undefined ? `${total.data} registrado${total.data === 1 ? "" : "s"} · compartidos por ambos negocios` : " "}
        action={canOperate ? <Button size="sm" icon={<IconPlus size={18} />} onClick={() => setCreating(true)}>Nuevo</Button> : undefined}
      />
      <TextInput type="search" aria-label="Buscar cliente" placeholder="Buscar por nombre, teléfono o correo" value={text} onChange={(e) => setText(e.target.value)} />
      <Section title={query.trim() ? "Resultados" : "Registrados recientemente"}>
        {results.error ? (
          <ErrorBlock message={results.error} onRetry={() => void results.reload()} />
        ) : !results.data ? (
          <LoadingBlock />
        ) : results.data.length === 0 ? (
          <EmptyState icon={<IconUsers />} title={query.trim() ? "Ningún cliente coincide" : "Aún no hay clientes"}>
            {canOperate ? "Registra clientes aquí o al capturar un servicio." : null}
          </EmptyState>
        ) : (
          <div className="list">
            {results.data.map((c) => (
              <Link key={c.id} href={`/clientes/detalle/?id=${c.id}`} className="list-row list-link">
                <span className="list-icon"><IconUser size={18} /></span>
                <div className="list-main">
                  <strong>{c.full_name}</strong>
                  <small className="muted">{[c.phone, c.email].filter(Boolean).join(" · ") || "Sin datos de contacto"}</small>
                  {!c.active && <div className="badges"><Badge tone="neutral">Inactivo</Badge></div>}
                </div>
                <IconChevronRight size={18} />
              </Link>
            ))}
          </div>
        )}
      </Section>
      <ClientSheet
        open={creating}
        client={null}
        onClose={() => setCreating(false)}
        onSaved={(c) => {
          void total.reload();
          if (c) router.push(`/clientes/detalle/?id=${c.id}`);
        }}
      />
    </>
  );
}
