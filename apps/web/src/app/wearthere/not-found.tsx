import Image from "next/image";
import Link from "next/link";

export default function Missing() {
  return <main>
    <section className="in-pro-hero">
      <div className="in-stack">
        <p className="in-kicker">Erreur 404</p>
        <h1>Une autre escale ?</h1>
        <p>Cette destination ou cette période ne figure pas dans le guide.</p>
        <Link className="ed-action" href="/wearthere">Retour à l’accueil</Link>
      </div>
      <Image src="/signatures/rome-cafe.webp" width={1440} height={960} alt="" unoptimized />
    </section>
  </main>;
}
