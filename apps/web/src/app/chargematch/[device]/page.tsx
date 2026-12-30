import {searchCopy} from "@/app/chargematch/search";
import { PowerDemo } from "../components/power-demo";
import { hardwareName } from "../labels";
import { MainsOnly } from "../mains";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CHARGERS, getDevice, DEVICES, powerChain } from "@penta/chargematch";
import { pageMeta } from "@/lib/seo";
import { PowerSource } from "@/components/edition/reference";
import { Hardware } from "../hardware";
import { options, baseline } from "../cables";
import { Icon } from "@/components/edition";

export function generateStaticParams() {
  return DEVICES.map((d) => ({ device: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ device: string }> }) {
  const { device } = await params;
  const d = getDevice(device);
  if (!d && device!=="mac-mini-m4") return {};
  return pageMeta({
    ...searchCopy(`/chargematch/${device}`),
    canonical: `/chargematch/${device}`,
    noindex: !d,
  });
}

export default async function DeviceHub({ params, searchParams }: { searchParams: Promise<{cable?:string}>; params: Promise<{ device: string }> }) {
  const { device } = await params;
  const d = getDevice(device);
  if (device === "mac-mini-m4") return <MainsOnly/>;
  if (!d) notFound();
  const requested = (await searchParams).cable;
  const cable = options.find(c=>c.slug===requested) ?? baseline;
  const technical = d.connector !== "USB-C";
  const choices = technical ? [] : CHARGERS.map(c=>{
    const ports=c.ports.filter(p=>!/^a/i.test(p.id)).map(p=>({
      port:p.id, watts:powerChain({device:d,charger:c,cable,usedPorts:[p.id],selectedPort:p.id}).watts
    })).sort((a,b)=>b.watts-a.watts);
    return {charger:c,port:ports[0]?.port ?? c.ports[0].id,watts:ports[0]?.watts ?? 0};
  }).sort((a,b)=>b.watts-a.watts || a.charger.total_watts-b.charger.total_watts);
  const target=choices[0];
  const demo = target ?? {charger:CHARGERS.find(c=>c.slug==="apple-20w")!};
  const enough=target && target.watts>=d.min_watts;
  const peers=choices.filter(c=>c.watts===target?.watts).length;
  const accessory = d.connector==="Watch" ? "Galet magnétique" : d.connector;
  const description=d.connector==="Watch" ? "Regardez les deux extrémités. Le galet doit convenir à votre montre, et la fiche doit correspondre au port du chargeur." :
    technical ? "La petite fiche plate va dans votre iPhone. À l’autre bout, choisissez USB-C ou USB-A selon le port de votre bloc." :
    !enough ? "Aucun bloc de cette liste ne fournit le minimum attendu avec ce câble. Vérifiez le câble avant de remplacer le chargeur." :
    d.slug==="iphone-16" ? "Pour la charge rapide par câble, Apple indique 20 W ou plus. Un chargeur de Mac doté d’une prise USB-C peut aussi convenir." :
    target.watts<d.max_watts ? `Avec ce câble, le meilleur résultat du comparatif est de ${target.watts} W. Le chiffre de ${d.max_watts} W concerne l’appareil seul.` :
    /book|laptop|framework|xps|thinkpad|yoga|surface-pro|spectre/.test(device)
      ? `Si l’ordinateur perd de la batterie en travaillant, branchez-le seul sur une prise qui délivre au moins ${d.min_watts} W. Le chiffre imprimé sur le bloc peut couvrir plusieurs prises.`
    : /steam-deck|ally|legion-go/.test(device)
      ? "Testez d’abord la console branchée directement au bloc. Un écran ou un dock alimenté par le même câble garde une partie de la puissance."
    : /buds|airpods|headphones|wh-1000|bose|beats/.test(device)
      ? "Vérifiez où se trouve la prise de charge, sur le casque ou sur le boîtier. Une puissance plus élevée sur le bloc ne suffit pas à réduire le temps de charge."
    : `Sur l’étiquette du bloc, repérez la ligne de la prise utilisée. Pour ce modèle, le calcul s’arrête à ${d.max_watts} W même si le bloc peut fournir davantage.`;
  return <main>
    <div className="cm-unit">
      <figure className="cm-family">
        <Hardware slug={device} connector={d.connector}/>
      </figure>
      <div className="in-stack">
        <p className="in-kicker">{technical ? "Quel accessoire prévoir ?" : device==="iphone-16"?"Charge rapide · USB-C":"Repère de charge · USB-C"}</p>
        <h1>{hardwareName(d.name)}</h1>
        <strong className={technical?"in-big":"cm-watts"}>{technical ? accessory : d.max_watts+" W"}</strong>
        <p>{description}</p>
        {technical ? <Link className="ed-action" href={`/chargematch/${d.slug}/with/apple-20w`}>Vérifier avec un bloc USB-C</Link> : <a className="ed-action" href="#chargeurs">Choisir mon chargeur</a>}
      </div>
    </div>
    <PowerDemo device={d} charger={demo.charger} port={target?.port ?? demo.charger.ports[0].id} cable={cable}/>
    <div className="in-section in-stack" id="chargeurs">
      <PowerSource device={d.slug}/>
      <Link className="ed-text" href={"/chargematch/kit?devices="+d.slug+"&cable="+cable.slug+"#selection"}>Composer mon kit avec cet appareil →</Link>
      {!technical && <><h2>Quel bloc choisir ?</h2>
      {enough && <aside className="cm-choice">
        <p className="in-kicker">{peers===1 ? "Un seul modèle en tête" : peers+" blocs à égalité"}</p>
        <h3>{hardwareName(target.charger.name)} · {target.port.toUpperCase()}</h3>
        <p>{peers>1?"Parmi les ex æquo, ce bloc a la plus petite puissance nominale. ":""}Il fournit jusqu’à {target.watts} W dans cette simulation. Si vous obtenez déjà cette valeur, gardez votre chargeur.</p>
        <Link className="ed-text" href={`/chargematch/${d.slug}/with/${target.charger.slug}?cable=${cable.slug}&port=${target.port}`}>Vérifier ce branchement <Icon name="right"/></Link>
      </aside>}
      <p>Chaque ligne indique la meilleure prise USB-C du bloc, les autres prises libres. {cable.slug==="simulation-100w" ? "Simulation avec un câble de 100 W." : cable.tag==="UNKNOWN" ? "Pour ce câble sans marquage, le calcul suppose 60 W." : `Calcul avec un câble de ${cable.max_watts} W.`}</p>
      <div className="in-list">{choices.map(({charger:c,watts,port}) => (
        <Link className="in-row" key={c.id} href={`/chargematch/${d.slug}/with/${c.slug}?cable=${cable.slug}&port=${port}`}>
          <span>{hardwareName(c.name)}</span><b>{/^a/i.test(port) ? "USB-A" : watts < d.min_watts ? "Insuffisant" : port.toUpperCase()+" · "+watts+" W"} <Icon name="right" /></b>
        </Link>))}</div></>}
      {technical && <div className="in-list">
        <h2>Quelle prise a votre chargeur ?</h2>
        <p>Recherchez le modèle inscrit sur le bloc. Une prise USB-A est rectangulaire, une prise USB-C est ovale. Vérifiez aussi l’autre extrémité du câble.</p>
        {CHARGERS.map(c=><Link className="in-row" key={c.id} href={`/chargematch/${d.slug}/with/${c.slug}`}>
          <span>{hardwareName(c.name)}</span><b>{[...new Set(c.ports.map(p=>/^a/i.test(p.id)?"USB-A":"USB-C"))].join(" et ")} <Icon name="right"/></b>
        </Link>)}
        <Link className="in-row" href="/chargematch">Choisir un autre appareil <Icon name="right"/></Link>
      </div>}
      <details><summary>Comment lire ces valeurs ?</summary>
        <p>La charge dépend de la puissance disponible sur le port, du câble, du protocole et de l’état de la batterie. Les valeurs sont calculées à partir des profils enregistrés.</p>
        <p>{technical ? "Le câble ou le galet doit aussi correspondre à la prise du chargeur." : "Pour charger deux appareils, vérifiez la répartition des watts entre les ports. Un chargeur marqué 65 W peut réserver une partie de sa puissance au second port."}</p></details>
    </div>
  </main>;
}
