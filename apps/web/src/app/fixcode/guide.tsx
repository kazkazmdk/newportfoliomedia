import { Photo } from "@/components/edition/photo";
import { Reference } from "@/components/edition/reference";
import { Tile } from "@/components/edition/tile";
import type { ErrorProfile, SymptomProfile } from "@penta/fixcode";
import Link from "next/link";
import { fr } from "./french";

type Profile = ErrorProfile | SymptomProfile;
// OE refers to drainage on LG washers and overflow on Samsung washers.
const washerCircuits: Partial<Record<string, "drain" | "inlet">> = {
  "lg:OE": "drain", "lg:IE": "inlet",
  "samsung:4C": "inlet", "samsung:4E": "inlet",
  "samsung:5C": "drain", "samsung:5E": "drain", "samsung:E2": "drain",
  "lg:not-draining": "drain", "samsung:not-draining": "drain",
  "lg:not-filling": "inlet", "samsung:not-filling": "inlet",
};

export function washerCircuit(profile: Profile) {
  if (profile.appliance_slug !== "washer") return;
  const key = "code" in profile ? profile.code : profile.symptom_slug;
  return washerCircuits[profile.brand_slug + ":" + key];
}

export function isBoschLeak(profile: Profile) {
  return profile.brand_slug === "bosch" && profile.appliance_slug === "dishwasher" &&
    ("code" in profile ? profile.code === "E15" : profile.symptom_slug === "leaking");
}

export function LeakPrecautions() {
  return <div className="fc-stop">
    <strong>Restez à distance. Ne touchez pas au lave-vaisselle.</strong>
    <p>Fermez l’arrivée d’eau uniquement si la vanne est accessible sans risque depuis un sol sec. En cas de doute, ne manipulez rien. Appelez le service Bosch.</p>
  </div>;
}

export function ShutoffDiagram({ precaution = false }: { precaution?: boolean }) {
  return <figure className="fc-isolate">
    <div className="fc-isolate-art" aria-hidden="true"/>
    <figcaption><strong>Exemple de vanne quart de tour</strong>
      En position fermée, le levier est perpendiculaire au tuyau. Ne forcez jamais sur la poignée.
      {precaution && " Ne fermez l’arrivée d’eau que si la vanne est accessible sans risque depuis un sol sec. En cas de doute, restez à distance et appelez un professionnel."}
    </figcaption>
  </figure>;
}

const photos:Record<string,number> = {dishwasher:0,dryer:1,fridge:2,oven:3};
export function GuidePhoto({ water = false,appliance,subject="",brand="" }: { brand?:string;water?: boolean;appliance?:string;subject?:string }) {
  if(brand==="lg" && appliance==="fridge" && !/door|seal/i.test(subject))return <div className="fc-photo"><Photo id="fix-511" fit="cover" caption="Distributeur en façade · Exemple de réfrigérateur à double porte"/></div>;
  if(brand==="lg" && !subject && (!appliance||appliance==="washer"))return <div className="fc-photo"><Photo id="fixfr-22" fit="contain" caption="LG F1047TD · Chargement frontal"/></div>;
  if(brand==="samsung" && (!appliance || (appliance==="fridge" && !/door|seal/i.test(subject))))return <div className="fc-photo"><Photo id="fix-57" fit="contain" caption="Réfrigérateur Samsung · Exemple de gamme"/></div>;
  if(appliance==="dryer" && /d80|vent|exhaust|airflow/i.test(subject))return <div className="fc-photo"><Photo id="fix-34" caption="Exemple de conduit obstrué · Ne démontez rien"/></div>;
  if(appliance==="washer" && /vibrat|imbalance|unbalanc|spinn|noise/i.test(subject))return <div className="fc-photo"><Photo id="fix-11" caption="Intérieur d’un tambour Bosch · Exemple"/></div>;
  if(appliance==="dishwasher" && !subject)return <div className="fc-photo"><Photo id="fix-4" caption="Panier inférieur · Modèle illustratif"/></div>;
  if ((appliance==="dishwasher" && /leak|water in.*base|flood|e15/i.test(subject)) ||
      (appliance==="washer" && /overflow|overfilling|too much water/i.test(subject))) return <ShutoffDiagram precaution/>;
  if (appliance==="washer" && !water) {
    const cell = /door|lock|latch/i.test(subject) ? 1 : /vibrat|imbalance|unbalanc|spinn|noise/i.test(subject) ? 2 :
      /hose|siphon|low water level|11e/i.test(subject) ? 3 : /drain|pump|empty|filter/i.test(subject) ? 0 : null;
    if(cell!==null) {
      const title=["Trappe du filtre de vidange","Fermeture du hublot","Tambour et répartition du linge","Tuyau de vidange"][cell];
      return <div className="fc-photo"><Tile sheet="waterdetail" cell={cell} alt={title}/>
        <span className="fc-caption">Repère illustré · {title}</span></div>;
    }
  }
  const detail = appliance==="dishwasher" && /drain|filter|pump|empty/i.test(subject) ? 0 :
    appliance==="fridge" && /door|seal/i.test(subject) ? 2 : appliance==="dryer" && /filter|lint|heat|air|dry/i.test(subject) ? 3 : null;
  if (detail!==null){
    const alt={0:"Filtre au fond de la cuve",2:"Joint de porte du réfrigérateur",3:"Filtre à peluches"}[detail];
    return <div className="fc-photo"><Tile sheet="interventions" cell={detail} alt={alt}/><span className="fc-caption">Repère illustré · {alt}</span></div>;
  }
  if (appliance && Object.hasOwn(photos,appliance)) return <div className="fc-photo">
    <Tile sheet="appliance" cell={photos[appliance]} alt={fr(appliance)+" · illustration"}/>
  </div>;
  return <div aria-hidden="true" className={water ? "fc-photo fc-water" : "fc-photo"} />;
}
const samsungNotes:Record<string,string>={
  "UC":"Le dernier caractère est un C. Samsung indique une variation de tension. Ub et UE concernent la répartition du linge. Vérifiez le code sur une photo avant de choisir la fiche.",
  "8E":"Samsung distingue 8E, une erreur de courant, de 8C, une alerte du capteur de mouvement. Notez le dernier caractère sans relancer le cycle.",
  "AE":"Samsung signale une perte de communication. La référence du modèle et la photo du code aideront le service après-vente.",
  "E2":"Samsung associe E2 à la vidange. Signalez tout pli visible sur le tuyau d’évacuation, sans déplacer la machine.",
  "E7":"Ce code concerne le capteur de niveau. Il ne permet pas à lui seul de savoir si le capteur doit être remplacé.",
  "0E":"Le tableau Samsung UK répertorie OE, avec la lettre O, pour un trop-plein. Si vous lisez le chiffre zéro, vérifiez la notice de votre modèle avant de conclure.",
  "UE":"Une serviette gorgée d’eau peut déséquilibrer le tambour. Vérifiez si l’écran indique Ub ou UE. Le code UC concerne l’alimentation électrique.",
  "4C":"Si l’eau arrive mal, vérifiez l’ouverture du robinet puis l’état visible du tuyau. Le code seul ne permet pas de choisir une pièce.",
  "5C":"L’appareil signale un problème de vidange. Vérifiez dans la notice où se trouvent le filtre et le tuyau avant tout entretien.",
  "11E":"Un niveau d’eau trop bas peut être lié au tuyau de vidange ou à une fuite. Comparez la position du tuyau au schéma de votre notice.",
  "12E":"Une touche peut être bloquée. Notez laquelle et contactez le support si le défaut persiste.",
  "4C2":"Vérifiez sur la notice le raccordement à l’eau froide. Faites contrôler l’installation si vous avez un doute.",
  "LC":"Samsung UK signale un niveau d’eau bas. Une fuite est possible. Si vous voyez de l’eau, arrêtez l’appareil et contactez le service après-vente.",
  "DC":"Vérifiez si un vêtement gêne la fermeture du hublot. Ne forcez pas le verrou.",
  "1C":"Le code vise le capteur de niveau d’eau. Faites contrôler ce circuit si l’alerte revient.",
  "3C":"L’alerte concerne le moteur. Seul un contrôle technique permettra de localiser la panne.",
  "OE":"L’appareil signale un trop-plein. Si le remplissage continue, fermez l’arrivée d’eau uniquement si vous pouvez le faire sans risque.",
  "HE":"La température de l’eau est en cause. Un professionnel pourra contrôler le circuit de chauffe.",
  "8C":"Ce code concerne le capteur de mouvement. Notez les vibrations observées sans retenir la machine.",
  "SUD":"La machine a détecté trop de mousse. Comparez la dose de lessive avec les indications du fabricant."
};
function Manual({profile}:{profile:Profile}){
  if(profile.brand_slug==="lg" && profile.appliance_slug==="washer" && ("code" in profile ? profile.code==="OE" : profile.symptom_slug==="not-draining"))
    return <Reference source="lg" title="OE sur un lave-linge LG à hublot" body="LG associe ce code à un problème de vidange. Un tuyau plié ou un filtre obstrué peuvent suffire. Si la cuve est pleine, laissez le filtre fermé." link="Consulter le guide LG (anglais)"/>;
  if(profile.brand_slug==="lg" && "code" in profile && profile.appliance_slug==="fridge" && profile.code==="Er IF") return <>
    <h3>Un I ou un 1 sur l’afficheur ?</h3>
    <p>Photographiez les deux groupes de caractères. Précisez si le distributeur de glaçons fonctionnait et si le froid est maintenu dans chaque compartiment. Demandez à LG de confirmer la signification du code pour votre référence avant d’envisager une pièce.</p>
    <Reference source="refrigeration" title="En cas de coupure de courant" body="Gardez les portes fermées. Après quatre heures sans courant, jetez les aliments périssables du réfrigérateur." link="Guide par aliment de FoodSafety.gov (anglais)"/>
  </>;
  if(profile.appliance_slug==="fridge")
    return <Reference source="refrigeration" title="En cas de coupure de courant" body="Gardez la porte fermée. Après quatre heures sans courant, jetez les denrées périssables du réfrigérateur, dont les viandes, poissons et restes. Ne goûtez jamais un aliment pour juger de sa sécurité." link="Guide par aliment de FoodSafety.gov (anglais)"/>;
  if(!("code" in profile))return profile.brand_slug==="bosch" && profile.appliance_slug==="dishwasher" && profile.symptom_slug==="leaking" ?
    <Reference source="bosch2" title="Si l’écran affiche E15" body="De l’eau a été détectée dans le socle. Fermez l’arrivée d’eau si cela ne présente aucun risque et contactez le service Bosch." link="Bosch États-Unis · E15 (anglais)"/> : null;
  if(profile.brand_slug==="bosch" && profile.appliance_slug==="dishwasher" && profile.code==="E15")
    return <Reference source="bosch2" title="Sécurité antifuite activée" body="Bosch indique que de l’eau a été détectée dans le socle. Fermez l’arrivée d’eau si cela ne présente aucun risque et contactez le service après-vente." link="Bosch États-Unis · E15 (anglais)"/>;
  if (profile.brand_slug!=="samsung"||profile.appliance_slug!=="washer")return null;
  const code=profile.code.toUpperCase();
  const family:Record<string,string>={"UB":"UE","4E":"4C","5E":"5C",DC1:"DC","1E":"1C","3E":"3C",LE:"LC",HC:"HE"};
  const note=samsungNotes[family[code]??code];
  return note ? <Reference source={["4C","4E"].includes(code)?"samsung4":"samsung"} title={"Samsung · "+profile.code} body={note} link="Samsung Royaume-Uni (anglais)"/> : null;
}
const modelTip:Record<string,string> = {
  washer:"Sur un modèle à hublot, l’étiquette se trouve souvent sur le cadre de la porte. Si le hublot est verrouillé ou la cuve pleine, utilisez la facture.",
  dishwasher:"La référence est souvent gravée sur le chant de la porte. En cas de fuite, consultez la facture sans toucher à l’appareil.",
  fridge:"Cherchez d’abord la référence sur la facture pour garder la porte fermée. L’étiquette se trouve souvent à côté du bac à légumes.",
  oven:"Attendez que le four soit froid. L’étiquette est souvent visible sur le cadre, porte ouverte. Laissez le four dans son logement.",
  dryer:"La plaque est souvent sur le pourtour du hublot. Si elle est inaccessible, cherchez la référence sur la facture sans déplacer le sèche-linge.",
};
export function GuideInfo({ profile }: { profile: Profile }) {
  return <div className="in-stack">
    <h2>Vérifier la référence</h2>
    <Manual profile={profile}/>
    {profile.appliance_slug==="washer" && /inlet|water supply|not filling|does not fill/i.test(profile.meaning) &&
      <div className="fc-valve">
        <figure><Photo id="fixfr-26" fit="contain" caption="Électrovanne de lave-linge"/></figure>
        <div className="in-stack">
          <h3>Robinet ouvert, cuve vide ?</h3>
          <p>Le robinet alimente le tuyau. Dans la machine, une autre pièce laisse entrer l’eau au moment du remplissage. C’est l’électrovanne.</p>
          <p>Le même défaut peut venir du tuyau. Laissez la machine fermée et faites confirmer la cause avant de commander une pièce.</p>
        </div>
      </div>}
    <p>{modelTip[profile.appliance_slug]} Vérifiez ensuite la notice du modèle vendu dans votre pays.</p>
    <details>
      <summary>Détail du catalogue en anglais ({profile.provenance.length})</summary>
      <p lang="en">{profile.meaning}</p>
      {"safety_notes" in profile && profile.safety_notes.map(note => <p key={note} lang="en">{note}</p>)}
      {profile.provenance.map(row => <div key={row.source_id} className="in-row">
        {row.source_url ? <a className="ed-text" href={row.source_url}>{row.source_name || "Ouvrir la source"}</a> : row.source_name}
        <small>{row.verified_at ? "Référence du catalogue" : "Référence générale"} · {row.retrieved_at.slice(0,10)}</small>
      </div>)}
    </details>
    <Link className="ed-text" href={`/fixcode/${profile.brand_slug}/${profile.appliance_slug}`}>Autres codes · {fr(profile.appliance_slug)}</Link>
  </div>;
}
