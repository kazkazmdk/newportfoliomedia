/** Run from repository root with tsx. Each Worker has its own shared pages.
 * Include reachable product states beyond the subset selected for indexing.
 * Exclude query strings, error states, service endpoints and spelling aliases.
 */
import { readdirSync } from "node:fs";
import { allFixcodePages } from "@penta/fixcode";
import { allAutospecPages, VEHICLES, vehicleUrl } from "@penta/autospec";
import { allWeartherePages, DESTINATIONS, MONTHS } from "@penta/wearthere";
import { allChargematchPages, CHARGERS, DEVICES } from "@penta/chargematch";
import { allTripcostPages, ROUTES } from "@penta/tripcost";

const catalogues = {
  fixcode: allFixcodePages(),
  autospec: allAutospecPages(),
  wearthere: allWeartherePages(),
  chargematch: allChargematchPages(),
  tripcost: allTripcostPages(),
};
const inventory = Object.entries(catalogues).flatMap(([site, rows]) => {
  const pages = new Map<string, { site: string; path: string; family: string; source: string }>();
  function add(path: string, family: string, source = "extension") {
    if (!pages.has(path)) pages.set(path, { site, path, family, source });
  }
  for (const file of readdirSync("apps/web/src/app/" + site, { recursive: true })) {
    const name = file.toString().replaceAll("\\", "/");
    if (name.includes("[") || !/(^|\/)page\.tsx$/.test(name)) continue;
    const path = name.slice(0, -9);
    add("/" + site + (path && "/" + path), path || "home", "static");
  }
  for (const path of ["privacy", "terms", "cookies"]) add("/" + path, path, "shared");
  add("/embed/" + site, "embed", "shared");
  for (const row of rows) add(row.url, row.family, "catalogue");
  if (site === "autospec") {
    for (const car of VEHICLES) {
      add(vehicleUrl(car, "oil"), "oil-type");
      add(vehicleUrl(car, "problems"), "common-problems");
    }
  } else if (site === "wearthere") {
    for (const city of DESTINATIONS) for (const month of MONTHS) {
      add(`/wearthere/${city.slug}/${month}/packing`, "packing-month");
      add(`/wearthere/${city.slug}/${month}/what-to-wear`, "wear-month");
    }
  } else if (site === "chargematch") {
    // Includes discontinued direct links to the mains-powered Mac mini.
    for (const slug of new Set([...DEVICES.map(d => d.slug), "mac-mini-m4"])) {
      add("/chargematch/" + slug, "mains");
      for (const charger of CHARGERS) {
        add(`/chargematch/${slug}/with/${charger.slug}`, slug === "mac-mini-m4" ? "mains" : "can-charger-charge");
      }
    }
  } else if (site === "tripcost") {
    for (const route of ROUTES) add(`/tripcost/${route.from.slug}/to/${route.to.slug}/driving-cost`, "route-driving");
  }
  return [...pages.values()];
});
console.log(JSON.stringify(inventory));
