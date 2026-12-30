"use client";

import { useEffect, useRef, useState } from "react";
import "./motion-guide.css";

const guides = {
  fixcode: {
    tag: "Lave-linge · Vidange",
    title: "Repérer un tuyau pincé",
    steps: [
      ["Courbe ou pli ?", "À gauche, le tuyau garde sa largeur dans le virage. À droite, les anneaux se serrent et le tuyau s’aplatit."],
      ["Trouver l’évacuation", "Cherchez le tuyau qui rejoint la canalisation ou le siphon de l’évier. Celui qui part du robinet sert au remplissage."],
      ["Suivre la courbe", "Suivez des yeux la partie visible du tuyau. Il peut former un U sans gêner la vidange. S’il est caché, laissez la machine en place."],
      ["Si le tuyau est écrasé", "Un pli peut freiner la vidange. Indiquez au réparateur où il se trouve. Gardez le hublot et le filtre fermés."],
      ["Si aucun pli n’est visible", "Si l’évier refoulait aussi, faites vérifier la canalisation par un plombier. Si seul le lave-linge est touché, contactez le SAV."],
    ],
    note: "Illustrations générées par IA. Le raccord de vidange varie selon l’installation. Consultez le schéma de votre modèle.",
  },
  "fixcode-inlet": {
    tag: "Lave-linge · Arrivée d’eau",
    title: "Repérer un tuyau pincé",
    steps: [
      ["Courbe ou pli ?", "À gauche, le tuyau reste rond dans le virage. À droite, le pli forme une pointe qui peut freiner le remplissage."],
      ["Trouver le bon robinet", "Repérez le tuyau vissé au robinet mural. Il est bleu sur l’image, mais sa couleur peut varier chez vous."],
      ["Suivre le tuyau", "Partez du robinet et suivez le tuyau des yeux jusqu’au lave-linge. S’il disparaît derrière la machine, laissez-la en place."],
      ["Si le tuyau est écrasé", "Repérez le pli par rapport au mur ou au meuble. Signalez son emplacement au réparateur sans tirer sur le tuyau ni dévisser le raccord."],
      ["Si aucun pli n’est visible", "Si le débit avait baissé aux autres robinets aussi, faites vérifier l’arrivée d’eau du logement. Sinon, signalez le code au SAV."],
    ],
    note: "Illustrations générées par IA. La forme et la couleur des raccords varient selon le modèle.",
  },
  autospec: {
    tag: "Exemple sur une Peugeot 308",
    title: "Lire un pneu",
    steps: [
      ["La roue avant", "Sur cette 308 à l’arrêt, regardez le bord du pneu, juste au-dessus de la jante."],
      ["Le marquage", "Cherchez la barre oblique entre deux nombres. Ici, on lit 225/40 R18. La dimension de votre pneu peut être différente."],
      ["225 · La largeur", "Le premier nombre donne la largeur nominale du pneu en millimètres, d’un flanc à l’autre."],
      ["40 · La hauteur du flanc", "La hauteur vaut 40 % de la largeur. Sur ce pneu, cela donne 225 × 0,40 = 90 mm."],
      ["R18 · La jante", "R indique une structure radiale et 18 le diamètre de jante en pouces. Vérifiez la monte autorisée pour votre véhicule."],
    ],
    source: ["Peugeot 308 III · Thesupermat", "2022_-_Peugeot_308_III_(C)_-_196.jpg", "CC BY-SA 4.0", "by-sa/4.0"],
    note: "Cette dimension est celle du pneu photographié. Le recadrage et les annotations de cette photographie sont partagés sous la même licence.",
  },
  wearthere: {
    tag: "Japon · Jour de pluie",
    title: "Tokyo sous la pluie",
    steps: [
      ["Avant de partir", "Jetez un œil à la météo du retour. Une averse entre le métro et l’hôtel suffit à tremper le bas du pantalon."],
      ["Le parapluie", "Glissez un modèle pliant et sa housse dans la poche extérieure du sac pour les retrouver dès la sortie du métro."],
      ["Les épaules", "Si le vent se lève, une veste à capuche protège les épaules et vous laisse les mains libres."],
      ["L’ourlet", "Faites quelques pas avec vos chaussures de marche. Si le pantalon frôle le sol, remontez l’ourlet."],
      ["Les chaussures", "Sur les dalles mouillées, privilégiez une semelle adhérente. Gardez une paire de chaussettes sèches dans le sac."],
    ],
    source: ["Light Rain in Tokyo", "Light_Rain_in_Tokyo_(53387212243).jpg", "CC0", "zero"],
    note: "La photographie situe les pièces de la tenue. Elle ne permet pas de vérifier leur imperméabilité.",
  },
  chargematch: {
    tag: "USB-C · Branchement",
    title: "Le bon geste en USB-C",
    steps: [
      ["La fiche", "Regardez les deux bords arrondis. Vous pouvez retourner la fiche USB-C dans les deux sens."],
      ["Le port", "Repérez une ouverture de même forme. Tenez la fiche par la partie rigide, près de son extrémité."],
      ["L’alignement", "Avancez droit, sans forcer. Si la fiche résiste, retirez-la et vérifiez le port."],
      ["La charge", "Une fois la fiche en place, vérifiez que le témoin de charge s’allume sur votre appareil."],
      ["La prise à vérifier", "Tous les ports USB-C ne permettent pas de recharger l’appareil. Vérifiez celui indiqué dans la notice."],
    ],
    source: ["Fiche et port USB-C · Wikideas1", "USB-C_connector_and_receptacle.webp", "CC0", "zero"],
    note: "Les quatre premiers plans sont des illustrations générées par IA. La dernière vue montre une fiche et un port réels.",
  },
  tripcost: {
    tag: "A6 · Tracé schématique",
    title: "De Paris à Lyon",
    steps: [
      ["Départ de Paris", "Suivez le trajet vers le sud-est. La flèche situe les grandes étapes de l’aller en voiture."],
      ["Vers Auxerre", "Après l’Île-de-France, la route entre en Bourgogne et passe à proximité d’Auxerre."],
      ["Près d’Avallon", "Entre Auxerre et Beaune, l’itinéraire passe au nord du Morvan."],
      ["La vallée de la Saône", "Au sud de Beaune, l’A6 passe près de Chalon-sur-Saône puis de Mâcon."],
      ["Arrivée à Lyon", "Le trajet se termine à Lyon. Pour le retour, comptez à nouveau le carburant et les péages."],
    ],
    note: "Carte dessinée à partir de repères approximatifs. Le pourcentage indique la progression de l’animation. Pour conduire, utilisez un GPS à jour.",
  },
} as const;

type GuideProps =
  | { site: "fixcode"; circuit: "inlet" | "drain"; next?: { href: string; label: string } }
  | { site: Exclude<keyof typeof guides, "fixcode" | "fixcode-inlet"> };
const duration = 15;
const stepLength = 3;

export function GuideLink({ children, href="#en-images" }: { children: string; href?: string }) {
  return <a className="mg-link" href={href}><svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M0 0L12 7L0 14Z"/></svg>{children}</a>;
}

export function MotionGuide(props: GuideProps) {
  const { site } = props;
  const clip = props.site === "fixcode" && props.circuit === "inlet" ? "fixcode-inlet" : site;
  const film = guides[clip];
  const player = useRef<HTMLVideoElement>(null);
  const started = useRef(false);
  const pending = useRef<number | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const step = Math.min(film.steps.length - 1, Math.floor(time / stepLength));
  const media = "/media/guides/" + clip;
  const source = "source" in film ? film.source : null;
  const action = playing ? "Pause" : time >= duration ? "Revoir" : "Lire";

  useEffect(() => {
    const v = player.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection;
    const pauseHidden = () => { if (document.hidden) v.pause(); };
    const pauseReduced = () => { if (reduce.matches) v.pause(); };
    const view = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) v.pause();
      else if (entry.intersectionRatio >= 0.6 && !started.current && !document.hidden &&
        !reduce.matches && !connection?.saveData) {
        started.current = true;
        void v.play().catch(() => { /* Manual playback is still available. */ });
      }
    }, { threshold: [0, 0.6] });
    view.observe(v);
    document.addEventListener("visibilitychange", pauseHidden);
    reduce.addEventListener("change", pauseReduced);
    return () => {
      view.disconnect();
      document.removeEventListener("visibilitychange", pauseHidden);
      reduce.removeEventListener("change", pauseReduced);
      v.pause();
    };
  }, []);

  function toggle() {
    const v = player.current;
    if (!v) return;
    started.current = true;
    if (!v.paused) { v.pause(); return; }
    if (v.ended || v.currentTime >= duration) v.currentTime = 0;
    void v.play().catch(error => { if (error.name !== "AbortError") setFailed(true); });
  }

  function seek(seconds: number) {
    const v = player.current;
    started.current = true;
    setTime(seconds);
    if (!v || failed) return;
    v.pause();
    if (v.readyState >= 1) v.currentTime = seconds;
    else {
      pending.current = seconds;
      v.preload = "auto";
      if (v.networkState !== 2) v.load();
    }
  }

  return <section id="en-images" className="mg" aria-labelledby="mg-heading" tabIndex={-1}>
    <div className="mg-layout">
      <div className="mg-intro">
        <p>{film.tag}</p>
        <h2 id="mg-heading">{film.title}</h2>
        {site === "fixcode" && <div className="mg-safety">Machine à l’arrêt, observez sans toucher. <strong>En cas de fuite, restez à distance et appelez un professionnel.</strong></div>}
      </div>
      <div className="mg-player">
        <video ref={player} src={media+".mp4"} poster={media+".webp"} preload="none"
          muted playsInline width="664" height="584" aria-label={film.title + " · Démonstration muette"}
          onClick={toggle} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
          onError={()=>setFailed(true)} onEnded={()=>{setTime(duration);setPlaying(false);}}
          onLoadedMetadata={event=>{
            if (pending.current !== null) {
              event.currentTarget.currentTime = pending.current;
              pending.current = null;
            }
          }}
          onTimeUpdate={event=>{if(pending.current===null)setTime(event.currentTarget.currentTime);}} />
        {failed ? <p className="mg-missing" role="status">Vidéo indisponible. Sélectionnez une étape pour lire les instructions.</p> :
          <div className="mg-controls">
            <button type="button" onClick={toggle} aria-label={action+" la démonstration"}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
                <path d={playing ? "M3 2h3v12H3zm7 0h3v12h-3z" : "M3 1l12 7-12 7z"} />
              </svg>{action}
            </button>
            <input type="range" min="0" max={duration} value={Math.min(duration,time)} step=".1"
              aria-label="Position dans la vidéo" aria-valuetext={Math.floor(time)+" secondes sur 15"}
              onChange={event=>seek(Number(event.target.value))}/>
            <span>0:{String(Math.floor(time)).padStart(2,"0")} / 0:15</span>
          </div>}
      </div>
      <div className="mg-text">
        <div className="mg-steps" role="group" aria-label="Afficher une étape">
          {film.steps.map(([title],i)=><button type="button" key={title} aria-label={`Étape ${i+1} · ${title}`}
            aria-pressed={i===step} onClick={()=>seek(i*stepLength+(site==="tripcost"&&i===0?0.35:2.35))}>
            <span>0{i+1}</span> <b>{title}</b>
          </button>)}
        </div>
        <div className="mg-caption" aria-live={playing?"off":"polite"} aria-atomic="true" key={step}>
          <strong>{film.steps[step][0]}</strong>
          <p>{film.steps[step][1]}</p>
        </div>
        {props.site === "fixcode" && props.next &&
          <a className="mg-resume" href={props.next.href}>{props.next.label}</a>}
        <details><summary>{site==="tripcost"?"Comment lire le tracé":"À propos des images"}</summary>
          <p>{film.note}</p>
          {source && <p><a href={"https://commons.wikimedia.org/wiki/File:"+source[1]} target="_blank" rel="noopener noreferrer">{source[0]}</a>
            {" · "}<a href={source[3]==="zero"?"https://creativecommons.org/publicdomain/zero/1.0/":"https://creativecommons.org/licenses/"+source[3]+"/"} target="_blank" rel="noopener noreferrer">{source[2]}</a></p>}
        </details>
      </div>
    </div>
  </section>;
}
