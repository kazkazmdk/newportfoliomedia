"use client";
import { SaveCase } from "@/components/edition/saved";


import { Fitting, TryLink } from "./fitting";
import { pieces, art } from "./piece-art";
import { Layers } from "./layers";
import { MotionGuide } from "@/components/edition/motion-guide";
import { Icon } from "@/components/edition";
import { Photo } from "@/components/edition/photo";
import { SaveNote } from "@/components/edition/save-note";
import { Tile } from "@/components/edition/tile";
import {cityName,periodName} from "./travel-names";
import { WARDROBE_SEED, AIRLINES, DESTINATIONS, MONTHS, airlineFit, capsuleFor, climateForStay, destinationSurfaces, fetchForecast, resolveWearPeriod, type Destination, type StyleId } from "@penta/wearthere";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { DESTINATION_MEDIA, destinationSeasonMedia } from "@/lib/media-catalog";
import { romeLooks, romeSelection } from "./rome-pieces";
import { Reference } from "@/components/edition/reference";
import {lighten,grams,weight} from "./lighten";
import { bagLoad } from "./bag-load";
import { cityAdvice } from "./city-advice";
import { Feedback } from "@/components/feedback";
import { NextAction } from "@/components/next-action";

const styles = {classic:"Classique",minimal:"Minimaliste",business:"Professionnel",streetwear:"Urbain",outdoor:"Plein air",luxury:"Habillé",casual:"Décontracté"};
type Visit = { start:string; end:string; style:StyleId };
type Options = Record<string,string | string[] | undefined>;
export function Journal({dest,period,visit,packing=false,options={}}: {dest:Destination;period?:string;visit?:Visit;packing?:boolean;options?:Options}) {
  const hub = !period && !visit;
  const [extras,setExtras]=useState<string[]>(()=>typeof options.add==="string"?WARDROBE_SEED.filter(p=>String(options.add).split(",").includes(p.id)).map(p=>p.id):[]);
  const [pickedMonth,chooseMonth] = useState(1);
  const available = [...MONTHS.map(slug => ({slug})),...destinationSurfaces(dest).filter(p => p.kind === "season")];
  const resolved = period ? resolveWearPeriod(dest,period) : null;
  const month = visit ? Number(visit.start.slice(5,7)) : resolved?.representativeMonth ?? pickedMonth;
  const [style,setStyle] = useState<StyleId>(visit?.style ?? (typeof options.style === "string" && Object.hasOwn(styles,options.style) ? options.style as StyleId : "classic"));
  const [onFoot,setOnFoot]=useState(typeof options.worn==="string"?options.worn:"");
  const [removed,setRemoved] = useState<string[]>(typeof options.omit === "string" ? options.omit.split(",").filter(id => Object.hasOwn(pieces,id)) : []);
  const [personal,setPersonal]=useState(options.bag!=="large");
  const [dimensions,setDimensions]=useState<string[]>(()=>{
    const parts=typeof options.cm==="string"?options.cm.split("x"):[];
    return parts.length===3&&parts.every(n=>Number(n)>0&&Number(n)<=250)?parts:["","",""];
  });
  const [emptyKg,setEmptyKg]=useState(typeof options.tare==="string"&&Number(options.tare)>0&&Number(options.tare)<=30?options.tare:"");
  const [other,setOther]=useState(typeof options.misc==="string"&&/^\d{1,2}(\.\d{1,3})?$/.test(options.misc)&&+options.misc<=30?options.misc:"");
  const [target,setTarget]=useState(typeof options.target==="string"&&/^\d{1,2}(\.\d{1,3})?$/.test(options.target)&&+options.target>0&&+options.target<=50?options.target:"");
  const [undo,setUndo]=useState<{worn:string;before:Record<string,number>;after:Record<string,number>;pair:string}|null>(null);
  const [air,setAir] = useState(AIRLINES.find(a => a.id === options.air)?.id ?? AIRLINES[0].id);
  const [draftStart,setStart] = useState(visit?.start);
  const start = draftStart ?? `2027-${String(month).padStart(2,"0")}-12`;
  const [forecast,setForecast] = useState("");
  const [quantities,setQuantities] = useState<Record<string,number>>(()=>{
    const initial:Record<string,number>={};
    if (typeof options.qty === "string") for(const pair of options.qty.split(",")){
      const [id,n]=pair.split(".");
      if(Object.hasOwn(pieces,id) && Number.isInteger(Number(n)) && +n>0 && +n<=30) initial[id]=+n;
    }
    return initial;
  });
  const spansMonths = visit && visit.start.slice(0,7)!==visit.end.slice(0,7);
  useEffect(() => {
    if (!visit) return;
    let cancelled = false;
    const days = Math.ceil((Date.parse(visit.start)-Date.now())/86400000);
    if (days < 0 || days > 14) return;
    fetchForecast(dest.lat,dest.lon,visit.start,visit.end).then(data => {
      const daily = data?.daily;
      if (!cancelled && daily?.temperature_2m_min?.length && daily.temperature_2m_max?.length) {
        setForecast(`Prévisions sur vos dates · ${Math.min(...daily.temperature_2m_min)} à ${Math.max(...daily.temperature_2m_max)} °C`);
      } else if(!cancelled) setForecast("Prévisions indisponibles · climat habituel affiché");
    });
    return () => {cancelled = true;};
  },[dest,visit]);

  const capsule = capsuleFor(dest,month,style,undefined,visit ? climateForStay(dest,visit.start,visit.end) : resolved?.climate);
  const w = capsule.weather;
  const favourites = visit ? romeSelection(dest.slug,month,options.rome) : [];
  const linen = favourites.some(item => item.id === "linen");
  const baseItems = [
    ...favourites.map(item => ({...item,water_resistance:0})),
    ...capsule.pieces.filter(item => !(linen && item.id === "shirt")),
  ];
  const wardrobe=[...baseItems,...WARDROBE_SEED.filter(piece=>extras.includes(piece.id) && !baseItems.some(item=>item.id===piece.id))];
  function packFitting(ids:string[]){
    setExtras(prev=>Array.from(new Set([...prev,...ids.filter(id=>!baseItems.some(p=>p.id===id))])));
    setRemoved(prev=>prev.filter(id=>!ids.includes(id)));
  }
  const selected = wardrobe.filter(piece => !removed.includes(piece.id));
  const outfits = favourites.length ? romeLooks(selected.map(item=>item.id)) : null;
  const days = visit ? 1 + (Date.parse(visit.end)-Date.parse(visit.start))/86400000 : 1;
  const cycle = Math.min(days,7);
  const shirts = capsule.pieces.some(p => p.id === "shirt");
  function count(id:string) {
    if (Object.hasOwn(quantities,id)) return quantities[id];
    if (id === "shirt") return Math.max(1,Math.floor(cycle/2));
    if (id === "tee" && linen) return Math.max(1,cycle-1-Number(favourites.some(item=>item.id==="dress")));
    if (id === "tee") return shirts ? Math.ceil(cycle/2) : cycle;
    if (["trousers","jeans","shorts"].includes(id)) return Math.ceil(cycle/4);
    return 1;
  }
  const total = selected.reduce((n,x) => n+count(x.id),0);
  const {kg,litres,packed,worn}=bagLoad(selected,count,onFoot);
  const inSuitcase=selected.filter(item=>item.id!==worn?.id || count(item.id)>1);
  const footwear=selected.filter(p=>["boots","sneakers","sandals"].includes(p.id));
  const airline = AIRLINES.find(a => a.id === air)!;
  const validBag=dimensions.every(v=>Number(v)>=1&&Number(v)<=250);
  const invalidMeasure=dimensions.some(v=>v!==""&&(Number(v)<1||Number(v)>250));
  const invalidWeight=[emptyKg,other].some(value=>Number(value)<0||Number(value)>30||!Number.isFinite(Number(value)));
  const invalidTarget=!!target&&!(+target>0&&+target<=50);
  const gross=(grams(kg)+(invalidWeight?0:grams(+emptyKg)+grams(+other)))/1000;
  const fit = airlineFit(litres,gross,airline,personal,validBag ? [Number(dimensions[0]),Number(dimensions[1]),Number(dimensions[2])] : undefined);
  const limit=invalidTarget?null:target?Math.min(+target,fit.weightLimit??Infinity):fit.weightLimit;
  const excess=limit==null?0:grams(gross)-grams(limit);
  const plan=lighten(selected,count,worn?.id??"",excess);
  function applyPlan(){
    const next={...quantities};
    for(const [id,n] of Object.entries(plan.drop))next[id]=count(id)-n;
    const pair=plan.wear||onFoot;
    setUndo({before:quantities,worn:onFoot,after:next,pair});
    setQuantities(next);
    setOnFoot(pair);
  }
  const slug = period ?? MONTHS[month-1];
  const path = `/wearthere/${dest.slug}/${slug}/`;
  const query = new URLSearchParams({style,air,omit:removed.join(",")});
  if(extras.length)query.set("add",extras.join(","));
  if(worn)query.set("worn",worn.id);
  if(favourites.length)query.set("rome",favourites.map(item=>item.id).join(","));
  if(!personal)query.set("bag","large");
  if(validBag)query.set("cm",dimensions.join("x"));
  if(other&&!invalidWeight)query.set("misc",String(+other));
  if(target&&!invalidTarget)query.set("target",String(+target));
  if(emptyKg&&!invalidWeight)query.set("tare",emptyKg);
  if (Object.keys(quantities).length) query.set("qty",Object.entries(quantities).map(([k,v])=>k+"."+v).join(","));
  if (visit) {
    query.set("city",dest.slug);
    query.set("start",visit.start);
    query.set("end",visit.end);
    if (options.guide !== "1") query.set("guide","1");
  }
  const seasonal = destinationSeasonMedia(dest.slug,month);
  const specific = DESTINATION_MEDIA[dest.slug];
  const photo = specific && /illustrative/i.test(seasonal.credit) ? specific : seasonal;
  const title = cityName(dest);
  const rain = w.rain_days >= 8;
  const label = visit ? `${visit.start.split("-").reverse().join("/")} – ${visit.end.split("-").reverse().join("/")}` : periodName(slug);
  const local:Record<string,string> = {
    london:rain?"Pour traverser le Millennium Bridge sous la pluie, une capuche ajustée vous laisse les mains libres, même quand le vent se lève.":"Le long de la Tamise, gardez une surchemise à portée de main. Elle suffit souvent pour le retour en bateau par temps doux.",
    lisbon:"Pour les pavés en pente de l’Alfama, prenez des semelles qui accrochent, surtout après la pluie.",
    rome:w.tmax_c>=26 ? "Au Vatican, prévoyez de couvrir épaules et genoux. Une chemise sur un pantalon léger convient aussi pour dîner en terrasse." : "Sur les pavés du Trastevere, choisissez des chaussures à semelle souple. Gardez une maille pour le retour le long du Tibre.",
    reykjavik:w.tmin_c<6 ? "Sur le vieux port, glissez des gants dans les poches du manteau avant de sortir. Le vent passe aussi par le col, même avec une grosse maille." : "Pour une sortie en mer depuis le port, gardez une couche coupe-vent dans votre sac, même s’il fait doux en ville.",
    singapore:"Gardez une couche fine dans votre sac pour passer de la chaleur humide aux salles climatisées.",
    kyoto:"Pour visiter les temples où l’on se déchausse, choisissez des chaussures faciles à retirer. Gardez une paire de chaussettes propres dans votre sac.",
    "oslo-bergen":"Sur les quais de Bryggen, une veste à capuche laisse les mains libres sous la pluie.",
    paris:w.tmin_c<10 ? "Entre le métro chauffé et les quais de Seine, un manteau qui s’ouvre facilement est plus pratique que deux pulls superposés." : "Du canal Saint-Martin aux Buttes-Chaumont, gardez la paire de chaussures que vous portez déjà toute une journée.",
    sydney:"Sur le ferry, le vent se lève vite. Glissez une couche légère dans le sac de journée.",
    marrakech:"Pour les heures au soleil, choisissez une chemise ample et un chapeau à bord large.",
    tokyo:rain ? "Si vous changez de ligne à Shinjuku un jour de pluie, prévoyez un étui pour le parapluie mouillé. Les mains restent libres pour les correspondances." : "Pour les restaurants à tatamis, choisissez une paire facile à retirer. Glissez des chaussettes de rechange dans le sac de journée.",
    barcelona:"Pour passer de la Barceloneta aux ruelles du Born, gardez des chaussures de marche en plus de la paire de plage.",
    venice:"Les ponts se succèdent entre la gare et le Rialto. Une semelle qui accroche et un sac que vous pouvez porter font la différence.",
    florence:"Une matinée aux Offices se passe souvent debout. Emportez des chaussures déjà assouplies et une couche fine pour les salles fraîches.",
    amsterdam:"À vélo le long des canaux, préférez une veste qui ferme aux poignets. Vérifiez que le bas du vêtement reste loin de la chaîne.",
    seoul:"Pour monter vers Bukchon, choisissez une semelle qui tient sur les pentes. Gardez une paire facile à enlever pour les intérieurs.",
    dubai:"Entre la chaleur de la rue et les galeries climatisées, une chemise légère à manches longues peut servir toute la journée.",
    madrid:"Le soir sur les terrasses de La Latina, une couche légère se range facilement dans un sac de journée.",
    copenhagen:"Sur les pistes cyclables, une veste courte à capuche laisse les jambes libres et protège les épaules du vent.",
    naples:"Sur les dalles du centre ancien, gardez une semelle qui accroche. Réservez les chaussures fines pour les trajets courts.",
    vienna:"Si la journée se termine à l’opéra, une chemise bien pliée et une paire sobre évitent d’emporter une deuxième tenue complète.",
    lyon:"Pour les escaliers de la Croix-Rousse, gardez des chaussures qui ont déjà fait leurs preuves.",
    berlin:w.tmin_c<8 ? "À l’arrêt du tram, les minutes dehors comptent davantage que la marche. Fermez le col et gardez les mains au chaud." : "Pour une soirée au bord de la Spree, nouez une surchemise à la taille à l’aller. Vous la remettrez à vélo au retour.",
    athens:"Pour les marches en pierre de l’Acropole, préférez des semelles qui accrochent.",
    bangkok:"Pour les visites des temples, prévoyez de quoi couvrir les épaules et les genoux."
  };
  const hot=w.tmax_c>=26;
  const cold=w.tmin_c<8;
  const outlook = cold && rain ? "Une couche chaude sous la pluie." : cold ? "Le matin se joue au col et aux poignets." : hot && rain ? "Une veste fine pour les averses." : hot ? "Cherchez l’ombre, portez ample." : rain ? "La capuche plutôt que le deuxième pull." : "Une maille à remettre le soir.";
  const fallback = w.tmax_c-w.tmin_c>=10
    ? `Entre les matins autour de ${w.tmin_c} °C et les après-midi à ${w.tmax_c} °C, prévoyez une couche que vous pourrez rouler dans votre sac.`
    : rain ? "Si vous ne prenez qu’une paire de chaussures, choisissez-la résistante à la pluie. Glissez des chaussettes sèches dans votre sac."
    : cold ? "Choisissez une veste assez ample pour fermer le col par-dessus un pull." : hot ? "Une chemise ample et claire protège les bras lors des longues marches au soleil." : "Essayez votre veste avec et sans pull avant le départ. Vous pourrez alterner au fil de la journée.";
  const optional=hot && w.tmin_c>=17 ? selected.find(p=>["knit","hoodie"].includes(p.id)) : null;
  const idea=optional && selected.some(p=>p.id==="overshirt")
    ? `Si vos soirées restent autour de ${w.tmin_c} °C, la surchemise peut suffire. En laissant le ${pieces[optional.id][0].toLocaleLowerCase("fr-FR")} chez vous, vous gagnez ${Math.round(optional.weight_kg*1000)} g.`
    : null;
  const inBag = packing || (!!visit && options.guide !== "1");
  const walk=style==="outdoor" && !rain;
  const cityArt: Record<string,number> = {marrakech:0,berlin:1,bangkok:2,lyon:3};
  const scene = cityArt[dest.slug];
  const clothes = w.tmin_c < 6 ? 1 : rain ? 2 : w.tmax_c >= 26 ? 0 : 3;
  const showArt = scene !== undefined && (scene === 2 ? rain : w.tmax_c >= (scene === 1 ? 16 : 21));
  const weekend = dest.slug==="london" && [9,10,11,12,1,2,3].includes(month) ? 0 :
    dest.slug==="reykjavik" && [11,12,1,2,3].includes(month) ? 1 :
    dest.slug==="lisbon" && [5,6,7,8,9,10].includes(month) ? 2 : dest.slug==="singapore" ? 3 : null;
  const placeArt = dest.slug === "bergen" && rain ? 0 : dest.slug === "kyoto" && [3,4].includes(month) ? 1 :
    dest.slug === "sydney" && [6,7,8].includes(month) ? 2 : dest.slug === "paris" && [12,1,2].includes(month) ? 3 : null;
  const keep=new URLSearchParams(query);
  keep.delete("guide");
  const suitcase=(visit?"/wearthere/trip":path+"packing")+"?"+keep+"#valise";
  const nextPath = (visit ? "/wearthere/trip" : path+(inBag ? "what-to-wear" : "packing"))+"?"+query.toString();
  const season = resolved?.surface.kind === "season" ? resolved.surface.months : null;
  const seasonNames = season?.map(n=>periodName(MONTHS[n-1])).join(", ");
  const dayLabel = (days:number) => days===0 ? "moins d’un jour" : days+" jour"+(days>1?"s":"");
  const heading = hub ? title+" · Les douze mois" : title+" · "+label+(inBag ? " · Ma valise" : " · Tenues");
  const rainiest = dest.climate.reduce((best,row)=>row.rain_days>best.rain_days?row:best);
  const warmest = dest.climate.reduce((best,row)=>row.tmax_c>best.tmax_c?row:best);
  const coldest = dest.climate.reduce((best,row)=>row.tmin_c<best.tmin_c?row:best);
  const min = coldest.tmin_c;
  const range = Math.max(1,warmest.tmax_c-min);
  const firstLayer = cold ? "Un pull sous le manteau" : hot ? "Une chemise ample et légère" : "Une veste à enlever à midi";
  const tip = cold && rain ? "Portez un pull sous une veste imperméable assez large pour fermer sans tirer aux épaules."
    : cold ? "Essayez le manteau par-dessus le pull. Les manches doivent encore couvrir les poignets quand vous tendez les bras."
    : hot && rain ? "Gardez une veste de pluie légère en haut du sac et un haut sec dans une pochette."
    : hot ? "Une chemise ample couvre les bras au soleil. Glissez-la dans le sac si vous partez en t-shirt."
    : rain ? "Une capuche réglable laisse les mains libres. Vérifiez que vous voyez bien de chaque côté une fois la capuche serrée."
    : "Une maille fine passe sous la veste le matin et tient dans le sac à midi.";
  const monthPath = "/wearthere/"+dest.slug+"/"+MONTHS[month-1]+"/";
  return <main className={inBag ? "wt-packing" : ""} data-page-title={heading}>
    <section className="wt-journal">
      <figure>
        {weekend!==null ? <>
          <Tile sheet="weekends" cell={weekend} alt={["Trench et parapluie à Londres","Doudoune et bonnet à Reykjavík","Chemise en lin à Lisbonne","Blouse légère à Singapour"][weekend]}/>
          <figcaption>{title} · Illustration générée</figcaption>
        </> : placeArt!==null ? <>
          <Tile sheet="escales" cell={placeArt} alt={"Tenue de saison à "+title}/>
          <figcaption>{title} · Illustration générée</figcaption>
        </> : specific ? <>
          <Image src={inBag ? photo.detail : photo.hero} alt="" width={1480} height={1080} unoptimized loading="eager" />
          <figcaption>{photo.credit}</figcaption>
        </> : <>
          <Tile sheet={showArt ? "city" : "cloth"} cell={showArt ? scene : clothes} alt={showArt ? "Tenue de voyage à "+title : "Sélection de vêtements de saison"}/>
          <figcaption>{showArt ? title : ["Chaleur","Froid","Pluie","Temps doux"][clothes]} · Illustration générée</figcaption>
        </>}
      </figure>
      <div className="in-stack">
        <p className="in-kicker">{hub ? "Au fil des mois" : inBag ? "Ma valise" : "Carnet de voyage"} · {label}</p>
        <h1>{title}</h1>
        <p className="in-big">{inBag ? `${total} pièce${total > 1 ? "s" : ""}${visit ? " pour "+days+" jour"+(days>1?"s":"") : " à emporter"}.` : hub ? firstLayer : outlook}</p>
        <p>{inBag
          ? worn ? "Gardez la paire choisie aux pieds. Elle reste dans vos tenues et son poids est déduit du sac."
            : rain ? "Rangez l’imperméable au-dessus de la pile. Isolez les chaussures dans une housse si elles sont encore humides au retour."
            : cold ? "Portez la couche la plus épaisse pendant le trajet. Gardez une maille à portée de main pour l’arrivée."
            : hot ? "Prévoyez un haut sec pour la fin de journée. Rangez-le à part du linge porté pendant le trajet."
            : "Placez la tenue du premier soir sur le dessus. Pour alléger le sac, indiquez quelle paire vous porterez en route."
          : local[dest.slug] ?? cityAdvice(dest.slug, w.tmin_c, w.tmax_c, rain) ?? fallback}</p>
        <div className="wt-weather"><b>{w.tmin_c} à {w.tmax_c} °C</b><span>{w.rain_days === 0 ? "Moins d’un jour" : `${w.rain_days} jour${w.rain_days === 1 ? "" : "s"}`} de pluie par mois{spansMonths && " au maximum"}</span></div>
        <small>{forecast || (season ? "Moyennes des mois regroupés · "+seasonNames : spansMonths ? "Températures habituelles des mois du séjour" : "Climat habituel · "+periodName(MONTHS[month-1]))}</small>
        <TryLink/>
        <div className="in-actions">
          {hub ? <>
            <a className="ed-action" href="#mois">Comparer les douze mois</a>
            <Link className="ed-text" href={"/wearthere/trip?city="+dest.slug+"&start="+start+"&end="+start.slice(0,8)+"16#dates"}>Saisir mes dates</Link>
          </> : <>
            <a className="ed-action" href="#valise">{inBag ? "Vérifier ma liste" : "Voir les tenues"}</a>
            <a className="ed-text" href="#alleger">Alléger ma valise</a>
            <a className="ed-text" href="#dates">Modifier le voyage</a>
          </>}
        </div>
      </div>
    </section>
    {hub && <section id="mois" className="wt-almanac in-section">
      <div className="in-stack">
        <p className="in-kicker">{title} · Températures et pluie</p>
        <h2>Quand partez-vous ?</h2>
        <p>En {periodName(MONTHS[coldest.month-1])}, les minimales tournent autour de {min} °C. En {periodName(MONTHS[warmest.month-1])}, les maximales atteignent {warmest.tmax_c} °C en moyenne.</p>
        <p>En {periodName(MONTHS[rainiest.month-1])}, comptez {dayLabel(rainiest.rain_days)} de pluie en moyenne. Ces repères décrivent le climat habituel. Vérifiez la météo avant de partir.</p>
        <SaveCase site="wearthere" label="Garder ce départ" name={title+" · "+label}
          detail="Préparer ma liste de voyage" url={suitcase}/>
        <p className="wt-selected" aria-live="polite">{periodName(slug)} · {tip}</p>
        <div className="in-actions">
          <Link className="ed-action" href={monthPath+"what-to-wear"}>Tenues · {periodName(slug)}</Link>
          <Link className="ed-text" href={monthPath+"packing"}>Préparer ma valise</Link>
        </div>
      </div>
      <div className="wt-year" role="group" aria-label="Choisir le mois de départ">
        <div><span>Mois</span><span>Min. et max.</span><span>Pluie</span></div>
        {dest.climate.map(row=><button type="button" key={row.month} aria-pressed={month===row.month} onClick={()=>chooseMonth(row.month)}>
          <span>{periodName(MONTHS[row.month-1])}</span>
          <span>{row.tmin_c} à {row.tmax_c} °C<i aria-hidden="true" style={{marginLeft:100*(row.tmin_c-min)/range+"%",width:100*(row.tmax_c-row.tmin_c)/range+"%"}}/></span>
          <span>{row.rain_days || "< 1"} j</span>
        </button>)}
      </div>
      <div className="wt-month-links">
        <Link className="ed-text" href={monthPath+"what-to-wear"}>{periodName(slug)} · Voir les tenues</Link>
        <Link className="ed-text" href={monthPath+"packing"}>Faire ma valise</Link>
      </div>
    </section>}
    <Fitting key={label+"-"+style+"-"+String(options.look??"")} savedLook={options.look} savePath={suitcase.split("#")[0]} city={title} period={label} low={w.tmin_c} high={w.tmax_c}
      start={visit?.start} end={visit?.end} available={baseItems.map(p=>p.id)}
      onPack={packFitting} bagURL={hub?monthPath+"packing?"+query.toString()+"#valise":"#valise"}/>
    <Layers key={label} title={title} period={label} low={w.tmin_c} high={w.tmax_c} rain={w.rain_days}
      choices={inBag?footwear:undefined} worn={worn?.id} wear={setOnFoot} kg={kg} litres={litres} item={art}
      link={hub ? monthPath+"what-to-wear" : inBag ? "#valise" : nextPath}
      action={hub?"Voir les tenues du mois":inBag?"Vérifier ma liste":"Ouvrir ma valise"}/>
    {dest.slug==="tokyo" && hub && <MotionGuide site="wearthere"/>}
    <nav className="in-nav" aria-label="Période de voyage">{!hub && <Link href={"/wearthere/"+dest.slug+"#mois"}>Comparer les mois</Link>}{available.map(p =>
      <Link key={p.slug} href={`/wearthere/${dest.slug}/${p.slug}/${inBag ? "packing" : "what-to-wear"}${style==="classic"?"":"?style="+style}`} aria-current={p.slug === slug ? "page" : undefined}>{periodName(p.slug)}</Link>)}
    </nav>
    {!hub && <>
    <section id="valise" className="in-section in-split">
      <div className="in-stack">
        <h2>{inBag ? "Ma liste de voyage" : "À porter sur place"}</h2>
        {!visit && <p>{season ? "La liste tient compte de la moyenne de la période." : "Pour un séjour en "+periodName(MONTHS[month-1])+", commencez par cette sélection."} <a className="ed-text" href="#dates">Ajoutez vos dates</a> pour ajuster les quantités.</p>}
        {visit && <p>{days} jour{days > 1 ? "s" : ""} sur place · {days > 7 ? "Prévoyez une lessive tous les sept jours." : "Quantités prévues pour le séjour."} {spansMonths && "Les couches tiennent compte de tous les mois du séjour."}</p>}
        {favourites.length>0 && <div className="wt-outfit" data-rome-selection>
          <h3>Vos choix à Rome</h3>
          <p>{favourites.filter(item=>!removed.includes(item.id)).map(item=>count(item.id)>1 ? count(item.id)+" × "+item.name : item.name).join(" · ") || "Vous avez décoché toutes les pièces des trois tenues."}</p>
          <p>{shirts && linen && !removed.includes("linen") && "La chemise en lin remplace la chemise Oxford. "}Vous pouvez ajuster les quantités ci-dessous.</p>
          <small>Poids et volumes estimés. Pesez votre sac rempli avant le départ.</small>
        </div>}
        {!inBag && <div className="wt-outfit">
          <h3>Pour la journée</h3>
          <p>{(outfits ? outfits.day.map(id=>pieces[id][0]) : selected.filter(x=>["tee","shorts","sneakers","boots","linen","skirt","basket","sunhat"].includes(x.id) || (["jeans","trousers"].includes(x.id) && !selected.some(y=>y.id==="shorts")) || (x.id==="raincoat" && rain) || (x.id==="wool-coat" && w.tmin_c<8)).map(x=>pieces[x.id]?.[0])).join(" · ") || "Sélectionnez des pièces ci-dessous."}</p>
          <h3>En soirée</h3>
          <p>{(outfits ? outfits.evening.map(id=>pieces[id][0]) : selected.filter(x=>["shirt","jeans","trousers","boots","sneakers","linen","dress","silk","sandals"].includes(x.id) || (x.id==="tee" && !selected.some(y=>["shirt","linen","dress"].includes(y.id))) || (["knit","hoodie"].includes(x.id) && w.tmin_c<18)).map(x=>pieces[x.id]?.[0])).join(" · ") || "Sélectionnez des pièces ci-dessous."}</p>
        </div>}
        {dest.slug==="rome" && <Reference source="rome" title="Vous visitez la chapelle Sixtine ?"
          body="Pour la visite, choisissez un pantalon ou une jupe qui couvre les genoux. Les musées du Vatican refusent les shorts au-dessus du genou, les minijupes et les hauts décolletés. Retirez votre chapeau en entrant." link="Consignes des musées du Vatican"/>}
        <label>Mon style<select value={style} onChange={e => setStyle(e.target.value as StyleId)}>{Object.entries(styles).map(([id,name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        <div>{wardrobe.map(item => {
          const label=pieces[item.id]?.[0] ?? item.name;
          const active=!removed.includes(item.id);
          const quantity=count(item.id);
          const change=(step:number)=>setQuantities(prev=>({...prev,[item.id]:quantity+step}));
          return <div key={item.id} className="wt-line" data-off={!active}>
            <label className="wt-piece">
              {art(item.id)}<span><strong>{label}</strong>
                <small>{Math.round(quantity*item.weight_kg*1000)} g · {(quantity*item.volume_l).toLocaleString("fr-FR")} L</small></span>
              <input type="checkbox" checked={active} onChange={e => {if(onFoot===item.id) setOnFoot("");setRemoved(e.target.checked ? removed.filter(id => id !== item.id) : [...removed,item.id]);}}/>
            </label>
            <div className="wt-adjust"><button disabled={!active || quantity<=1} aria-label={"Retirer une unité · "+label} onClick={()=>change(-1)}>−</button>
              <b>{active ? quantity : 0}</b><button aria-label={"Ajouter une unité · "+label} disabled={!active || quantity>=30} onClick={()=>change(1)}>+</button></div>
          </div>;
        })}</div>
        <button className="ed-text" onClick={() => {setRemoved([]);setQuantities({});setOnFoot("");}}>Tout remettre dans la valise</button>
      </div>
      <aside className="in-panel in-stack">
        <h2>Ma valise</h2>
        <div data-nosnippet="" className="wt-ticket" aria-live="polite">{!worn && <>{selected.length} sur {wardrobe.length} catégories · </>}{packed} pièce{packed!==1 ? "s" : ""}{worn?" dans le sac":""}<br/>{kg.toLocaleString("fr-FR",{maximumFractionDigits:2})} kg · {litres.toLocaleString("fr-FR",{maximumFractionDigits:1})} L</div>
        {!!footwear.length && <div className="wt-worn">
          <label>Aux pieds le jour du départ
            <select value={worn?.id??""} onChange={event=>setOnFoot(event.target.value)}>
              <option value="">Toutes les paires dans le sac</option>
              {footwear.map(p=><option key={p.id} value={p.id}>{pieces[p.id][0]}</option>)}
            </select>
          </label>
          <p aria-live="polite">{worn ? <>Une paire portée libère <strong>{Math.round(worn.weight_kg*1000)} g et {worn.volume_l.toLocaleString("fr-FR")} L</strong> dans votre sac. Elle reste dans vos tenues.</> :
            "Choisissez la paire que vous porterez pour retirer son poids et son volume du bagage."}</p>
        </div>}
        {idea && <p className="wt-advice">{idea}</p>}
        {rain && w.tmin_c>=18 && <p>Pour les averses par temps chaud, choisissez une paire légère à semelle adhérente. Laissez-la sécher ouverte le soir et emportez des chaussettes de rechange.</p>}
        <div className="wt-looks">{inSuitcase.map(item => <span key={item.id} title={pieces[item.id]?.[0]}>{art(item.id)}</span>)}</div>
        {rain && !selected.some(p => p.water_resistance >= 4) && <p>Pensez à remettre une protection contre la pluie.</p>}
        <label>Compagnie aérienne<select value={air} onChange={e => setAir(e.target.value)}>{AIRLINES.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <div className="wt-bag" id="bagage">
          <div className="wt-bag-choices">
            <button type="button" aria-pressed={personal} onClick={()=>setPersonal(true)}>Sous le siège</button>
            <button type="button" aria-pressed={!personal} onClick={()=>setPersonal(false)}>Grand bagage</button>
          </div>
          <div className="wt-size">
            <svg viewBox="0 0 90 85" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x={personal?13:24} y={personal?24:19} width={personal?64:42} height={personal?48:57} rx={personal?15:6}/>
              <path d={personal?"M34 24v-8h22v8M17 51H73M28 52v9M37 24l-4 18M53 24l4 18":"M37 19V5h16v14M31 76v6M59 76v6M36 29v34M45 29v34M54 29v34"}/>
            </svg>
            <div><small>{personal?"Inclus sous le siège":air==="ryanair"?"Option Priority à vérifier":"Selon réservation"}</small>
              <strong>{fit.limit.join(" × ")} cm</strong><span>{fit.weightLimit===null?"Poids à vérifier sur le billet":fit.weightLimit+" kg maximum"}</span>
            </div>
          </div>
          <fieldset><legend>Mesures du sac rempli (cm)</legend>
            <div>{["Longueur","Largeur","Épaisseur"].map((label,i)=><label key={label}>{label}<input type="number" step=".1" min="1" max="250" inputMode="decimal" value={dimensions[i]} placeholder={String(fit.limit[i])} onChange={event=>setDimensions(dimensions.map((v,j)=>j===i?event.target.value:v))}/></label>)}</div>
          </fieldset>
          <div className="in-stack wt-light" id="alleger" data-nosnippet="">
          <h3>Que retirer du sac ?</h3>
          <label>Poids du sac vide (kg)<input type="number" min="0" max="30" step=".1" placeholder="À peser" value={emptyKg} onChange={e=>setEmptyKg(e.target.value)}/></label>
          <label>Trousse de toilette, appareils et autres objets (kg)<input type="number" step=".01" min="0" max="30" inputMode="decimal" placeholder="À peser" value={other} onChange={event=>setOther(event.target.value)}/></label>
          <label>Mon objectif, sac compris (kg)<input type="number" min=".01" max="50" step=".01" inputMode="decimal" placeholder={fit.weightLimit==null?"Limite de votre billet":String(fit.weightLimit)} value={target} onChange={event=>setTarget(event.target.value)}/></label>
          <div className="wt-gauge">
            <span>{other&&!invalidWeight?(emptyKg?"Sac, vêtements et accessoires":"Vêtements et accessoires"):emptyKg&&!invalidWeight?"Sac et vêtements":"Vêtements seuls"} · {gross.toLocaleString("fr-FR",{maximumFractionDigits:2})} kg</span>
            {limit!==null && <meter value={Math.min(gross,limit)} min={0} max={limit} aria-label="Poids du bagage"/>}
            <p className="wt-fit" data-over={!fit.ok||invalidWeight||invalidMeasure} role="status">{invalidMeasure?"Chaque dimension doit être comprise entre 1 et 250 cm.":invalidWeight?"Vérifiez le poids du sac et des autres objets (0 à 30 kg chacun).":!selected.length?"Cochez les pièces à emporter.":!validBag && dimensions.some(Boolean) && fit.ok?"Indiquez les trois dimensions du sac rempli.":fit.message}</p>
          </div>
          {!invalidWeight&&<div className="wt-proposal in-stack" aria-live="polite">
            {invalidTarget?<p>Indiquez un objectif supérieur à zéro, jusqu’à 50 kg.</p>:limit===null?<p>Recopiez le poids autorisé sur votre billet pour obtenir une proposition.</p>:<>
              <p>Plafond retenu · {weight(grams(limit))}{target&&+target>limit?" (limite de la compagnie)":""}</p>
              <strong>{excess>0?weight(excess)+" à retirer":excess===0?"Plafond atteint":weight(-excess)+" de marge"}</strong>
              {plan.wear&&<div>{art(plan.wear)}<b>Porter · {pieces[plan.wear][0]}{worn?" à la place de "+pieces[worn.id][0].toLowerCase():""}</b></div>}
              {Object.entries(plan.drop).map(([id,n])=><div key={id}>{art(id)}<b>Retirer · {n} × {pieces[id][0]}</b></div>)}
              {!!plan.gain&&<>
                <p>Après ces changements · {weight(grams(gross)-plan.gain)}. Vous gardez au moins un exemplaire de chaque pièce sélectionnée.</p>
                <button className="ed-action" onClick={applyPlan}>Alléger de {weight(plan.gain)}</button>
              </>}
              {plan.remaining>0&&<p>Il restera {weight(plan.remaining)} à retirer. Revoyez les accessoires ou décochez une pièce de votre choix dans la liste.</p>}
            </>}
            {undo&&undo.after===quantities&&undo.pair===onFoot&&<button className="ed-text" onClick={()=>{setQuantities(undo.before);setOnFoot(undo.worn);setUndo(null);}}>Annuler les changements</button>}
            {(!emptyKg||!other)&&<small>Calcul partiel. Les champs de poids vides comptent pour zéro.</small>}
          </div>}
          <small>Poids estimé. Pesez le sac rempli et vérifiez aussi ses trois dimensions.</small>
          </div>
          <a className="ed-text" href={airline.source} target="_blank" rel="noopener noreferrer">Règles {airline.name} (anglais) <Icon name="upRight"/></a>
          <small>Consultées le 26 décembre 2026</small>
        </div>
        {!!total&&!invalidMeasure&&!invalidWeight&&!invalidTarget&&<SaveCase site="wearthere" label="Garder ma valise" name={title+" · "+label}
          detail={packed+" pièce"+(packed===1?"":"s")+" · "+gross.toLocaleString("fr-FR",{maximumFractionDigits:2})+" kg · "+airline.name}
          lines={inSuitcase.map(item=>(count(item.id)-Number(item.id===worn?.id))+" × "+(pieces[item.id]?.[0]??item.name))}
          url={suitcase}/>}
        {!!total && <SaveNote label="Télécharger ma liste" title={"WearThere · "+title+" · "+label} lines={[
          "Poids et volumes estimés · pesez votre sac rempli avant le départ.",
          ...(!invalidWeight?["Total des éléments renseignés · "+weight(grams(gross))+(limit!==null?" · objectif "+weight(grams(limit)):"")]:[]),
          ...(worn ? ["Aux pieds · 1 × "+pieces[worn.id][0],"Dans le sac"] : []),
          ...inSuitcase.map(item=>"□ "+(count(item.id)-Number(item.id===worn?.id))+" × "+(pieces[item.id]?.[0] ?? item.name)),
          "",kg.toLocaleString("fr-FR")+" kg · "+litres.toLocaleString("fr-FR")+" L · vêtements seuls",
          airline.name+" · "+(personal?"Sous le siège":"Grand bagage")+" · "+fit.limit.join(" × ")+" cm",
          ...(validBag?["Dimensions saisies · "+dimensions.join(" × ")+" cm"]:[]),
          ...(emptyKg&&!invalidWeight?["Sac et vêtements · "+gross.toLocaleString("fr-FR")+" kg"]:[]),
          invalidWeight||invalidMeasure?"Mesures à corriger avant de vérifier le bagage.":fit.message,airline.source
        ]}/>}
        {slug && <Link className="ed-action" href={nextPath}>{inBag ? "Voir le guide des tenues" : "Voir la liste de voyage"}</Link>}
      </aside>
    </section>
    {dest.slug==="tokyo" && !hub && rain && !inBag && <MotionGuide site="wearthere"/>}
    <section className="wt-edit in-section">
      <figure><Photo id={inBag ? personal?"wear-140":"wear-99" : walk ? "wear-448" : rain && w.tmin_c>=8 ? "wear-434" : w.tmin_c<8 ? "wear-108" : w.tmax_c>=26 ? "wear-125" : "wear-113"}
        fit={!inBag && !walk && w.tmin_c<8?"contain":"cover"}/></figure>
      <div className="in-stack">
        <p className="in-kicker">{title} · {inBag ? airline.name : "Dans le vestiaire"}</p>
        <h2>{inBag ? personal?"Votre sac passe-t-il sous le siège ?":"Roues et poignée comprises" :
          walk ? "La bonne paire pour la descente" : w.tmin_c<8 ? "Gardez une couche chaude à portée de main" : rain ? "Le parapluie, à portée de main" : w.tmax_c>=26 ? "De l’ombre pour la promenade" : "Des chaussures déjà portées"}</h2>
        <p>{inBag ? "Mesurez votre bagage une fois rempli. Pour cette option, chaque côté doit respecter le gabarit de "+fit.limit.join(" × ")+" cm. Le modèle photographié sert d’exemple." :
          walk ? "Essayez vos chaussures avec les chaussettes du voyage. En descendant un escalier, vérifiez que les orteils ne butent pas à l’avant. Pour un sentier, choisissez la semelle en fonction du terrain." :
          w.tmin_c<8 ? "Avec des minimales autour de "+w.tmin_c+" °C, un trench seul risque de ne pas suffire. Prévoyez une couche isolante et un manteau adapté." :
          rain ? "Rangez-le dans une poche extérieure. Dans le métro, glissez la toile mouillée dans une housse étanche. À l’arrivée, ouvrez-le pour le faire sécher." :
          w.tmax_c>=26 ? "Avec des maximales autour de "+w.tmax_c+" °C, un bord large protège le visage. Glissez de petits vêtements dans la calotte pour garder sa forme." :
          "Gardez votre paire la plus confortable pour les longues promenades. Portez la plus lourde pendant le trajet."}</p>
        {inBag && <a className="ed-text" href="#bagage">Revenir aux mesures</a>}
      </div>
    </section>
    <section id="dates" className="in-section in-split">
      <div className="in-stack"><h2>Combien de jours sur place ?</h2><p>Les quantités suivent la durée du séjour. Au-delà d’une semaine, la liste prévoit une lessive. Changer de voyage efface vos ajustements.</p>
        <p>Les températures et la pluie sont des moyennes saisonnières. Pour un départ sous 14 jours, les prévisions disponibles complètent votre fiche.</p>

      </div>
      <form className="in-stack" action="/wearthere/trip">
        <input type="hidden" name="style" value={style}/>
        <label>Destination<select name="city" defaultValue={dest.slug}>{[...DESTINATIONS].sort((a,b) => cityName(a).localeCompare(cityName(b),"fr")).map(d => <option key={d.id} value={d.slug}>{cityName(d)}</option>)}</select></label>
        <label>Départ<input type="date" name="start" value={start} onChange={e => setStart(e.target.value)} required/></label>
        <label>Retour<input type="date" name="end" min={start} defaultValue={visit?.end ?? start.slice(0,8)+"16"} required/></label>
        <button className="ed-action">Préparer ma valise</button>
      </form>
    </section>
    </>}
    <div className="in-section in-split"><Feedback site="wearthere" entityId={dest.id}/>{packing && <NextAction site="wearthere" entityId={dest.id}/>}</div>
  </main>;
}
