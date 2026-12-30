"use client";

import { budgetParams } from "./budget";
import { PLACES, ROUTES, sanitizeTravellers } from "@penta/tripcost";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cityFr } from "@/lib/cities-fr";
import { useMemo } from "react";

export function useTripSelection() {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const parts = pathname.split("/").filter(Boolean);
  const live = parts[0] === "tripcost" && parts[2] === "to";
  const origins = useMemo(
    () => PLACES.filter((place) => ROUTES.some((route) => route.from.slug === place.slug)).sort((a,b) => cityFr(a.name).localeCompare(cityFr(b.name),"fr")),
    [],
  );

  const requestedFrom = search.get("from");
  const from = live ? parts[1] : requestedFrom ?? "paris";
  const requestedTo = live ? parts[3] : (search.get("to") ?? "lyon");
  const destinations = useMemo(
    () => ROUTES.filter((route) => route.from.slug === from).map((route) => route.to),
    [from],
  );
  const to = search.has("to") || live ? requestedTo : destinations.find(p => p.slug === "lyon")?.slug ?? destinations[0]?.slug ?? "";
  const travellers = sanitizeTravellers(search.get("travellers"));
  const corridor = ROUTES.find((route) => route.from.slug === from && route.to.slug === to);
  const fromName = origins.find((place) => place.slug === from)?.name ?? from.replaceAll("-", " ");
  const toName = destinations.find((place) => place.slug === to)?.name ?? (to ?? "").replaceAll("-", " ");

  function go(next: { from?: string; to?: string; travellers?: number; round?: boolean }) {
    if (!corridor && !next.from && !next.to) return;
    const nextFrom = next.from ?? from;
    const options = ROUTES.filter((route) => route.from.slug === nextFrom);
    const nextTo = options.some((route) => route.to.slug === (next.to ?? to))
      ? (next.to ?? to)
      : options[0]?.to.slug;
    const people = next.travellers ?? travellers;
    if (!nextTo) return;
    if (live || pathname !== "/tripcost") {
      router.push(`/tripcost/${nextFrom}/to/${nextTo}?travellers=${people}`);
      return;
    }
    const values = nextFrom === from && nextTo === to ? budgetParams(search) : new URLSearchParams();
    if (next.round ?? search.get("return")==="1") values.set("return","1");
    else values.delete("return");
    values.set("from",nextFrom);
    values.set("to",nextTo);
    values.set("travellers",String(people));
    router.replace("/tripcost?"+values.toString(), { scroll: false });
  }

  return {
    live,
    budget:budgetParams(search),
    from,
    to,
    fromName: cityFr(fromName),
    toName: cityFr(toName),
    adjusted: search.has("travellers") && search.get("travellers") !== String(travellers),
    travellers,
    origins,
    destinations,
    corridor,
    go,
  };
}
