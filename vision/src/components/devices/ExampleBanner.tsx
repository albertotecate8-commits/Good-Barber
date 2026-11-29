import Link from "next/link";

export function ExampleBanner({ realHref }: { realHref: string }) {
  return (
    <div className="example-banner" role="note">
      <span>Datos de ejemplo: no son de tu negocio.</span>
      <Link href={realHref}>Ver datos reales</Link>
    </div>
  );
}
