"use client";

import { getVehicle, vehicleUrl } from "@penta/autospec";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

export function AutospecHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const parts = pathname.split("/").filter(Boolean);
  const onVehicle = parts[0] === "autospec" && parts.length >= 5;
  const query = useSearchParams();
  const current = parts[1] === "garage"
    ? getVehicle(query.get("make") ?? "bmw", query.get("model") ?? "3-series", query.get("gen") ?? "g20", query.get("var") ?? "320d-b47")
    : getVehicle(parts[1], parts[2], parts[3], parts[4]);
  const garage = current
    ? "/autospec/garage?" + new URLSearchParams({ make: current.make_slug, model: current.model_slug, gen: current.generation_slug, var: current.variant_slug })
    : "/autospec/garage";

  return (
    <header className="as-bay">
      <Link href="/autospec" className="as-bay-mark">
        AutoSpec
      </Link>
      <div className="as-bay-vehicle" data-live={onVehicle ? "true" : "false"}>
        <span>Active vehicle</span>
        <strong>{current ? `${current.make} ${current.model} ${current.variant}` : "Identify the vehicle"}</strong>
        <small>{current ? `${current.generation} · ${current.engine_code}` : "No identity selected"}</small>
      </div>
      <nav className={`as-bay-systems ${open ? "is-open" : ""}`} aria-label="AutoSpec systems">
        <Link href={current ? `${vehicleUrl(current)}` : "/autospec"} onClick={() => setOpen(false)}>Specs</Link>
        <Link href={current ? `${vehicleUrl(current)}#systems` : "/autospec"} onClick={() => setOpen(false)}>Systems</Link>
        <Link href={current ? `${vehicleUrl(current)}/maintenance` : "/autospec/garage"} onClick={() => setOpen(false)}>Maintenance</Link>
        <Link href="/autospec" onClick={() => setOpen(false)}>Compare</Link>
      </nav>
      <Link href={garage} className="as-bay-garage">Garage</Link>
      <button type="button" className="as-bay-menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Menu
      </button>
    </header>
  );
}
