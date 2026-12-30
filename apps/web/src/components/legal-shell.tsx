import Link from "next/link";

export function LegalShell({
  eyebrow,
  title,
  updated = "17 septembre 2026",
  children,
}: {
  eyebrow: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="legal-page">
      <header className="legal-header">
        <Link href="/" className="legal-brand">Penta</Link>
        <nav aria-label="Informations légales">
          <Link href="/privacy">Confidentialité</Link>
          <Link href="/cookies">Cookies</Link>
          <Link href="/terms">Conditions</Link>
        </nav>
      </header>
      <main className="legal-main">
        <p className="legal-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="legal-updated">Dernière mise à jour le {updated}</p>
        <div className="legal-content">{children}</div>
      </main>
      <footer className="legal-footer">
        <p>© 2026 Penta · Outils d’aide à la décision</p>
        <nav aria-label="Produits">
          <Link href="/fixcode">FixCode</Link>
          <Link href="/autospec">AutoSpec</Link>
          <Link href="/wearthere">WearThere</Link>
          <Link href="/chargematch">ChargeMatch</Link>
          <Link href="/tripcost">TripCost</Link>
        </nav>
      </footer>
    </div>
  );
}
