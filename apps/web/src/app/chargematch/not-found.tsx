import Image from "next/image";
import Link from "next/link";

export default function Missing() {
  return <main>
    <section className="in-pro-hero">
      <div className="in-stack">
        <p className="in-kicker">Erreur 404</p>
        <h1>Référence introuvable</h1>
        <p>Recherchez votre appareil ou choisissez un autre chargeur.</p>
        <Link className="ed-action" href="/chargematch">Retour à l’accueil</Link>
      </div>
      <Image src="/signatures/ports.webp" width={1440} height={960} alt="" unoptimized />
    </section>
  </main>;
}
