import Image from "next/image";
import Link from "next/link";

export default function Missing() {
  return <main>
    <section className="in-pro-hero">
      <div className="in-stack">
        <p className="in-kicker">Erreur 404</p>
        <h1>Version introuvable</h1>
        <p>Vérifiez la marque, le modèle et la motorisation.</p>
        <Link className="ed-action" href="/autospec">Retour à l’accueil</Link>
      </div>
      <Image src="/signatures/atelier.webp" width={1440} height={960} alt="" unoptimized />
    </section>
  </main>;
}
