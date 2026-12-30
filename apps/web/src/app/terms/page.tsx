import { LegalShell } from "@/components/legal-shell";

export default function InfoPage() {
  return <LegalShell eyebrow="Penta · Démonstration" title="Conditions d’utilisation">
    <section><h2>À quoi servent ces outils ?</h2><p>FixCode, AutoSpec, WearThere, ChargeMatch et TripCost proposent des estimations. Cette démonstration peut évoluer ou être interrompue. Elle ne permet ni achat ni réservation.</p></section>
    <section><h2>Avant toute intervention</h2><p>En cas de danger, arrêtez les vérifications et faites appel à un professionnel. Pour votre véhicule, vérifiez les pièces, pressions et intervalles dans la notice de la version exacte. Utilisez des chargeurs et câbles certifiés dans leurs limites nominales.</p></section>
    <section><h2>Avant le départ</h2><p>Vérifiez les alertes météo, les restrictions de circulation, les horaires, les tarifs et les règles de bagages directement auprès des opérateurs. Les estimations dépendent des hypothèses affichées et de vos saisies.</p></section>
    <section><h2>Vos informations</h2><p>Utilisez uniquement des informations que vous êtes autorisé à fournir. Évitez les données personnelles ou confidentielles. Les formulaires de démonstration ne concluent aucun contrat.</p></section>
  </LegalShell>;
}
