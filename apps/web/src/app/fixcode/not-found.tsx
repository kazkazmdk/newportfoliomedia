import Image from "next/image";
import Link from "next/link";

export default function Missing() {
  return <main>
    <section className="in-pro-hero">
      <div className="in-stack">
        <p className="in-kicker">Erreur 404</p>
        <h1>Code introuvable</h1>
        <p>Relevez le code et la marque sur la plaque de votre appareil.</p>
        <Link className="ed-action" href="/fixcode">Retour à l’accueil</Link>
      </div>
      <Image src="/signatures/fix-tools.webp" width={1440} height={960} alt="" unoptimized />
    </section>
  </main>;
}
