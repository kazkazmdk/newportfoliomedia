import Image from "next/image";
import Link from "next/link";

export default function Missing() {
  return <main>
    <section className="in-pro-hero">
      <div className="in-stack">
        <p className="in-kicker">Erreur 404</p>
        <h1>Trajet introuvable</h1>
        <p>Choisissez un autre départ ou une autre arrivée.</p>
        <Link className="ed-action" href="/tripcost">Retour à l’accueil</Link>
      </div>
      <Image src="/signatures/corridor.webp" width={1440} height={960} alt="" unoptimized />
    </section>
  </main>;
}
