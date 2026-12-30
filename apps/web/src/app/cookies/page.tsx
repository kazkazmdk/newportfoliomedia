import { LegalShell } from "@/components/legal-shell";
import { CookieSettingsButton } from "@/components/cookie-consent";

export default function InfoPage() {
  return <LegalShell eyebrow="Penta · Démonstration" title="Vos choix de cookies">
    <section><h2>Par défaut</h2><p>Les cookies facultatifs sont désactivés. Vous pouvez utiliser les cinq outils après un refus.</p></section>
    <section><h2>Cookie nécessaire</h2><p>Le cookie penta_consent mémorise vos choix et la version de la politique pendant 180 jours.</p></section>
    <section><h2>Préférences et mesure d’audience</h2><p>Les préférences autorisent la personnalisation entre deux visites. La mesure d’audience nécessite un service configuré. Aucun outil publicitaire ou de profilage intersites ne se charge à la validation de vos choix.</p></section>
    <section><h2>Vos sélections</h2><p>Les boutons d’enregistrement gardent votre sélection dans ce navigateur à votre demande. Retrouvez-la en haut du site pour la rouvrir ou la supprimer. Le carnet, les relevés privés, les alertes et les codes de retrait utilisent le stockage local. Les pièces que vous gardez dans le dressing utilisent IndexedDB. Supprimez les contributions partagées avant de vider votre navigateur pour ne pas perdre le code de retrait. Aucun compte n’est nécessaire.</p></section>
    <section><h2>Modifier votre choix</h2><p>Vous pouvez rouvrir les réglages depuis le bas de chaque site.</p></section>
    <CookieSettingsButton label="Gérer les cookies" className="legal-cookie-button"/>
  </LegalShell>;
}
