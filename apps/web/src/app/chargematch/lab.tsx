import Link from "next/link";
const base="https://www.chargerlab.com/";
const tests=[
  {id:"iphone-16",phone:"iPhone 16",block:"Apple 140 W · A2452",slug:"apple-140w",v:"14,70",a:"1,59",w:"23,32",date:"01/11/2024",url:"apple-iphone-16-charging-test-chargerlab-compatibility-100/"},
  {id:"iphone-16-pro-max",phone:"iPhone 16 Pro Max",block:"Apple 140 W · A2452",slug:"apple-140w",v:"14,61",a:"2,07",w:"30,19",date:"24/10/2024",url:"apple-iphone-16-pro-max-charging-test-chargerlab-compatibility-100/"},
  {id:"iphone-16",phone:"iPhone 16",block:"HuntKey 100 W",v:"14,70",a:"1,58",w:"23,24",date:"01/11/2024",url:"apple-iphone-16-charging-test-chargerlab-compatibility-100/"},
  {id:"iphone-16-pro-max",phone:"iPhone 16 Pro Max",block:"Anker 120 W",v:"14,61",a:"2,12",w:"31,05",date:"24/10/2024",url:"apple-iphone-16-pro-max-charging-test-chargerlab-compatibility-100/"},
  {id:"iphone-15-pro-max",phone:"iPhone 15 Pro Max",block:"Apple 20 W · A2244",v:"8,59",a:"2,17",w:"18,65",date:"26/06/2024",url:"apple-iphone-15-pro-max-charging-test-v2-0-chargerlab-compatibility-100/"},
  {id:"iphone-15-pro-max",phone:"iPhone 15 Pro Max",block:"Apple 70 W",v:"8,44",a:"2,95",w:"24,93",date:"26/06/2024",url:"apple-iphone-15-pro-max-charging-test-v2-0-chargerlab-compatibility-100/"},
  {id:"iphone-15-pro-max",phone:"iPhone 15 Pro Max",block:"Xiaomi 45 W Pudding",v:"8,73",a:"2,94",w:"25,64",date:"26/06/2024",url:"apple-iphone-15-pro-max-charging-test-v2-0-chargerlab-compatibility-100/"},
  {id:"iphone-15-pro-max",phone:"iPhone 15 Pro Max",block:"UGREEN GaN 65 W · 3 ports",v:"8,77",a:"2,94",w:"25,75",date:"26/06/2024",url:"apple-iphone-15-pro-max-charging-test-v2-0-chargerlab-compatibility-100/"}
];
export function Lab({device,charger}:{device:string;charger:string}){
  const exact=tests.find(t=>t.id===device&&t.slug===charger);
  const match=tests.filter(t=>t.id===device);
  return <div className="cm-lab">
    <h3>Mesures publiées par ChargerLAB</h3>
    {exact?<p>{exact.phone} et {exact.block} · <b>{exact.w} W</b> relevés au testeur. Le câble, le port et l’état de la batterie peuvent différer de votre configuration.</p>:
      <p>Aucune mesure publiée pour cette paire dans notre base. Le résultat de votre branchement reste une simulation.</p>}
    <details open={!!exact}><summary>Consulter les {tests.length} mesures sourcées</summary>
      {[...match,...tests.filter(t=>t.id!==device)].map(t=><article key={t.phone+t.block}>
        <div><b>{t.phone} · {t.block}</b><strong>{t.w} W</strong></div>
        <small>{t.v} V · {t.a} A</small>
        <a target="_blank" rel="noopener noreferrer" href={base+t.url}>ChargerLAB · {t.date} ↗</a>
        {t.slug&&t!==exact&&<Link href={"/chargematch/"+t.id+"/with/"+t.slug+"#mesure"}>Ouvrir cette paire →</Link>}
      </article>)}
      <small>Chaque puissance est celle rapportée pendant l’essai. Les volts et les ampères publiés sont arrondis. Aucun de ces relevés n’entre dans les statistiques des visiteurs.</small>
    </details>
  </div>;
}
