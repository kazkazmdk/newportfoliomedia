"use client";

import { budgetParams } from "@/app/tripcost/components/budget";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, type ReactNode } from "react";
import { SavedList } from "./saved";
import { CookieSettingsButton } from "../cookie-consent";
import "./edition.css";
import "./inside.css";

const products = {
  fixcode: "FixCode",
  autospec: "AutoSpec",
  wearthere: "WearThere",
  chargematch: "ChargeMatch",
  tripcost: "TripCost",
} as const;
type Product = keyof typeof products;

const navigation: Record<Product, [string, string][]> = {
  fixcode: [["Codes d’erreur", "/fixcode#code-index"], ["Marques", "/fixcode#appliance-index"], ["Diagnostic guidé", "/fixcode/diagnose"]],
  autospec: [["Changer de véhicule", "/autospec"], ["Mon garage", "/autospec/garage"]],
  wearthere: [["Destinations", "/wearthere#destinations"], ["Préparer un voyage", "/wearthere/trip"]],
  chargematch: [["Comparer les câbles", "/chargematch"], ["Mon kit", "/chargematch/kit"]],
  tripcost: [["Comparer un trajet", "/tripcost"], ["Mes frais de route", "/tripcost/paris/to/lyon/driving-cost"]],
};

function GarageLink({target,label}:{target:string;label:string}) {
  const size = useSearchParams().get("tyre");
  return <Link href={target+(size ? "&tyre="+encodeURIComponent(size) : "")}>{label}</Link>;
}

function RouteLink({base,label,driving}:{base:string;label:string;driving:boolean}) {
  const params = useSearchParams();
  const budget = budgetParams(params);
  if (params.has("travellers")) budget.set("travellers",params.get("travellers")!);
  return <Link href={base+(driving ? "/driving-cost" : "")+"?"+budget.toString()}>{label}</Link>;
}

export function ProductFrame({ site, children }: { site: Product; children: ReactNode }) {
  const path = usePathname();
  const home = path === "/" + site;
  return (
    <div lang="fr" className={`edition edition-${site}${home ? "" : " inside"}`}>
      <SavedList site={site}/>
      {!home && (
        <header className="in-head">
          <Wordmark site={site} />
          <nav aria-label="Navigation principale">
            {navigation[site].map(([label, target]) => {
              const parts = path.split("/");
              let href = target;
              if (site === "fixcode" && target.endsWith("/diagnose") && parts.length === 5) {
                href += "?" + new URLSearchParams({ brand: parts[2], appliance: parts[3], code: parts[4] });
              }
              if (site === "autospec" && target.endsWith("/garage") && parts.length >= 6) {
                href += "?" + new URLSearchParams({ make: parts[2], model: parts[3], gen: parts[4], var: parts[5] });
                return <Suspense key={target} fallback={<span>{label}</span>}><GarageLink target={href} label={label}/></Suspense>;
              }
              if (site === "tripcost" && parts[3] === "to") {
                return <Suspense key={target} fallback={<span>{label}</span>}>
                  <RouteLink base={parts.slice(0,5).join("/")} label={label} driving={target.endsWith("driving-cost")}/>
                </Suspense>;
              }
              return <Link key={target} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
            })}
          </nav>
        </header>
      )}
      {children}
      <footer className="ed-footer">
        <Link href="/">{products[site]} · Penta</Link>
        <nav aria-label="Ressources">
          <Link href={`/${site}/business`}>Professionnels</Link>
          <Link href={`/${site}/developers`}>Développeurs</Link>
          <Link href={`/${site}/docs`}>Documentation</Link>
          <Link href={`/${site}/widgets`}>Widgets</Link>
          <Link href={`/${site}/data#sources`}>Sources</Link>
          <Link href={`/${site}/data#photos`}>Crédits photo</Link>
          {!home && <Link href={`/${site}/contact-sales`}>Contact</Link>}
          <Link href="/privacy">Confidentialité</Link>
          <Link href="/terms">Conditions</Link>
          <Link href="/cookies">Cookies</Link>
          <CookieSettingsButton label="Gérer les cookies" />
        </nav>
      </footer>
    </div>
  );
}

export function Wordmark({ site }: { site: Product }) {
  return (
    <Link href={`/${site}`} className="ed-brand">
      <Image src={`/signatures/${site}-logo.webp`} alt={products[site]} unoptimized width={420} height={90} />
    </Link>
  );
}

const icons = {
  edit: 0xf0cb6, left: 0xf004d, right: 0xf0054, down: 0xf0140,
  prev: 0xf0141, next: 0xf0142, upRight: 0xf005c, close: 0xf0156,
  garage: 0xf12d3, bag: 0xf11d5, devices: 0xf0fb0, computer: 0xf0322,
  plug: 0xf1425, port: 0xf11f0, bookmark: 0xf00c3, minus: 0xf0374, plus: 0xf0415,
  help: 0xf087e, check: 0xf012c, target: 0xf04fe, point: 0xf0042,
};
export function Icon({ name }: { name: keyof typeof icons }) {
  return <span aria-hidden="true" className="ed-icon">{String.fromCodePoint(icons[name])}</span>;
}

export function Sheet({ title, close, children }: {
  title: string; close: () => void; children: ReactNode;
}) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} className="ed-sheet" onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div>
        <header><h2 id={id}>{title}</h2><button type="button" onClick={close} aria-label="Fermer"><Icon name="close" /></button></header>
        {children}
      </div>
    </dialog>
  );
}
