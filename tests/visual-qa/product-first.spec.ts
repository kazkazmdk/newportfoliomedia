import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const SHOT_DIR = path.join(process.cwd(), "docs/reference-visual-rebuild");

const ROUTES = [
  { name: "tripcost-home", path: "/tripcost", main: ".voyage" },
  { name: "tripcost-result", path: "/tripcost/paris/to/lyon?travellers=2", main: ".tc-verdicts" },
  { name: "chargematch-home", path: "/chargematch", main: ".cable-test" },
  { name: "chargematch-result", path: "/chargematch/iphone-16/with/apple-20w", main: ".cm-verdict" },
  { name: "chargematch-multiport", path: "/chargematch/macbook-air-13-m3/with/anker-100w-2c", main: ".cm-verdict" },
  { name: "wearthere-home", path: "/wearthere", main: ".look" },
  { name: "wearthere-tokyo", path: "/wearthere/tokyo", main: ".wt-journal" },
  { name: "autospec-home", path: "/autospec", main: ".inspection" },
  { name: "autospec-vehicle", path: "/autospec/bmw/3-series/g20/320d-b47", main: ".as-car" },
  { name: "fixcode-home", path: "/fixcode", main: ".repair" },
  { name: "fixcode-error", path: "/fixcode/samsung/washer/4c-error", main: ".fc-code-giant" },
];

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, file: "mobile-after" },
  { name: "desktop-1440x1000", width: 1440, height: 1000, file: "desktop-1440x1000-after" },
  { name: "desktop-1440x1600", width: 1440, height: 1600, file: "desktop-1440x1600-after" },
];

async function noPageError(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return () => expect(errors, errors.join("\n")).toEqual([]);
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return { scroll: doc.scrollWidth, client: doc.clientWidth };
  });
  expect(overflow.scroll, `horizontal overflow ${overflow.scroll} > ${overflow.client}`).toBeLessThanOrEqual(
    overflow.client + 1,
  );
}

async function settleVisual(page: Page) {
  const notice = page.getByRole("region", { name: /Cookie notice|Choix des cookies/ });
  if (await notice.isVisible().catch(() => false)) {
    await page.getByRole("button", { name: /Reject optional|Tout refuser/ }).click().catch(() => undefined);
  }
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images].map((img) => {
        const hero = img.closest(".wt-journal, .as-car, .tc-landscape, .cm-unit, .in-pro-hero");
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise<void>((resolve, reject) => {
          const ok = () => resolve();
          const fail = () => (hero ? reject(new Error(`hero image failed ${img.currentSrc || img.src}`)) : resolve());
          img.addEventListener("load", ok, { once: true });
          img.addEventListener("error", fail, { once: true });
          window.setTimeout(() => {
            if (img.complete && img.naturalWidth > 0) resolve();
            else if (hero) reject(new Error(`hero image timeout ${img.currentSrc || img.src}`));
            else resolve();
          }, 8000);
        });
      }),
    );
  });
}

async function setRange(locator: Locator, value: number) {
  await locator.evaluate((el, v) => {
    const input = el as HTMLInputElement;
    const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    proto?.set?.call(input, String(v));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

async function fullyInViewport(locator: Locator, height: number, label: string) {
  await expect(locator, label).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, `${label} box`).toBeTruthy();
  if (!box) return;
  expect(box.y + box.height, `${label} below fold y=${box.y} h=${box.height}`).toBeLessThanOrEqual(height + 2);
}

test.describe("product-first visual QA", () => {
  for (const route of ROUTES) {
    test(`${route.name} loads without runtime errors`, async ({ page }) => {
      const done = await noPageError(page);
      const res = await page.goto(route.path, { waitUntil: "domcontentloaded" });
      expect(res?.ok(), `${route.path} status`).toBeTruthy();
      await expect(page.locator(route.main).first()).toBeVisible();
      done();
    });
  }

  for (const vp of VIEWPORTS) {
    test(`${vp.name} matrix screenshots and overflow`, async ({ page }) => {
      mkdirSync(SHOT_DIR, { recursive: true });
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ROUTES) {
        const done = await noPageError(page);
        await page.goto(route.path, { waitUntil: "domcontentloaded" });
        await expect(page.locator(route.main).first()).toBeVisible();
        await settleVisual(page);
        await noHorizontalOverflow(page);
        await page.screenshot({
          path: path.join(SHOT_DIR, `${route.name}-${vp.file}.png`),
          fullPage: false,
        });
        done();
      }
    });
  }

  test("390x844 real first-fold claims", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/tripcost", { waitUntil: "domcontentloaded" });
    await fullyInViewport(page.getByRole("button", { name: "Voir les coûts" }), 844, "TripCost costs");

    await page.goto("/tripcost/paris/to/lyon?travellers=2", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { name: /paris.*lyon/i, level: 1 })).toBeVisible();
    await expect(page.locator(".tc-poster").getByText(/465 km/)).toBeVisible();
    await expect(page.getByLabel("Nombre de voyageurs")).toHaveValue("2");
    const verdicts = page.locator(".tc-verdicts");
    await expect(verdicts).toBeVisible();
    await fullyInViewport(verdicts.locator('[data-verdict="fastest"]'), 844, "Fastest");
    await fullyInViewport(verdicts.locator('[data-verdict="cheapest"]'), 844, "Cheapest cash");
    await fullyInViewport(verdicts.locator('[data-verdict="true-cost"]'), 844, "True cost");
    await fullyInViewport(verdicts.locator('[data-verdict="best"]'), 844, "Best for N");
    await expect(verdicts.getByText(/pour 2 voyageurs/i)).toBeVisible();
    await expect(page.getByText(/pour 4 voyageurs/i)).toHaveCount(0);

    await page.goto("/chargematch", { waitUntil: "domcontentloaded" });
    await fullyInViewport(page.getByLabel("Appareil", { exact: true }), 844, "ChargeMatch device");
    await fullyInViewport(page.getByLabel("Chargeur", { exact: true }), 844, "ChargeMatch charger");
    await fullyInViewport(page.locator(".cable-bars"), 844, "ChargeMatch expected W");
    await fullyInViewport(page.getByRole("button", { name: "Tester le câble 100 W" }), 844, "ChargeMatch simulation");

    await page.goto("/wearthere", { waitUntil: "domcontentloaded" });
    await fullyInViewport(page.getByRole("heading", { name: "Rome" }), 844, "Destination city");
    await fullyInViewport(page.locator(".look-progress"), 844, "Packing progress");
    await fullyInViewport(page.getByRole("button", { name: "Ouvrir ma valise" }), 844, "Open suitcase");

    await page.goto("/autospec", { waitUntil: "domcontentloaded" });
    await fullyInViewport(page.getByRole("button", { name: /^Peugeot 208/ }), 844, "AutoSpec vehicle");
    await fullyInViewport(page.getByRole("button", { name: "Confirmer la dimension" }), 844, "AutoSpec tyre size");

    await page.goto("/fixcode", { waitUntil: "domcontentloaded" });
    await fullyInViewport(page.getByRole("button", { name: "Oui, il est ouvert" }), 844, "FixCode first question");
    await page.getByRole("button", { name: "Oui, il est ouvert" }).click();
    await fullyInViewport(page.getByRole("button", { name: "Non, il est libre" }), 844, "FixCode hose check");

    await page.goto("/fixcode/samsung/washer/4c-error", { waitUntil: "domcontentloaded" });
    await fullyInViewport(page.getByText(/première vérification/i).locator("visible=true").first(), 844, "First reversible check");
    await fullyInViewport(page.getByRole("link", { name: /commencer le diagnostic/i }), 844, "Start guided check");
  });

  test("mobile home controls open their panel and Escape closes it", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const panels = [
      ["/tripcost", "Mes trajets", "Mes trajets"],
      ["/chargematch", "Mes appareils", "Mes appareils"],
      ["/wearthere", "Mes voyages", "Préparer un voyage"],
      ["/autospec", "Peugeot 208", "Changer de véhicule"],
      ["/fixcode", "Samsung", "Identifier mon appareil"],
    ];
    for (const [url, trigger, title] of panels) {
      await page.goto(url, { waitUntil: "load" });
      await page.getByRole("button", { name: new RegExp("^" + trigger) }).click();
      const panel = page.getByRole("dialog", { name: title });
      await expect(panel).toBeVisible();
      await noHorizontalOverflow(page);
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
    }
  });
});

test.describe("product integrity interactions", () => {
  test("FixCode hose check leads to the sound question and the right guide", async ({ page }) => {
    await page.goto("/fixcode");
    await page.getByRole("button", { name: "Oui, il est ouvert" }).click();
    await page.getByRole("button", { name: "Non, il est libre" }).click();
    await expect(page.getByRole("heading", { name: "Au démarrage" })).toBeVisible();
    await page.getByRole("button", { name: "Oui, un bruit" }).click();
    await expect(page.getByRole("dialog").getByRole("link")).toHaveAttribute("href", "/fixcode/samsung/washer/4c-error");
  });

  test("TripCost travellers 2 then 5 stay in URL and verdict", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tripcost", { waitUntil: "domcontentloaded" });
    await settleVisual(page);
    await page.getByRole("button", { name: "Ajouter un voyageur" }).click();
    await expect(page).toHaveURL(/travellers=3/);
    await page.getByLabel("Type de trajet").selectOption("2");
    await expect(page.locator('[data-mode="train"]')).toContainText("408 €");
    await page.getByRole("button", { name: "Retirer un voyageur" }).click();
    await expect(page).toHaveURL(/travellers=2/);
    await page.getByRole("button", { name: "Voir les coûts" }).click();
    await page.getByRole("link", { name: "Détail de l’aller-retour" }).click();
    await expect(page).toHaveURL(/paris\/to\/lyon/);
    await expect(page).toHaveURL(/travellers=2/);
    await expect(page.locator('[data-verdict="best"]')).toContainText(/pour 2 voyageurs/i);
    await expect(page.getByText(/pour 4 voyageurs/i)).toHaveCount(0);

    await setRange(page.getByLabel("Nombre de voyageurs"), 5);
    await expect(page).toHaveURL(/travellers=5/);
    await expect(page.locator('[data-verdict="best"]')).toContainText(/pour 5 voyageurs/i);
    await expect(page.locator('[data-verdict="best"]')).not.toContainText(/pour 2 voyageurs/i);
  });

  test("WearThere edits are shared between the three looks and the suitcase", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/wearthere");
    await settleVisual(page);
    const count = page.locator(".look-progress");
    await expect(count).toContainText("2 sur 3");
    await page.getByRole("checkbox", { name: "Chemise en lin" }).uncheck();
    await expect(count).toContainText("1 sur 3");
    await page.getByRole("button", { name: "Tenue suivante" }).click();
    await expect(page.getByRole("checkbox", { name: "Chemise en lin" })).not.toBeChecked();
    await expect(count).toContainText("0 sur 3");
    await page.getByRole("button", { name: "Ouvrir ma valise" }).click();
    await expect(page.getByRole("dialog", { name: "Rome · 1 sur 6" })).toBeVisible();
  });

  test("ChargeMatch recalculates both wattages and flags incompatible connectors", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/chargematch");
    const expected = page.locator(".cable-bars strong");
    await expect(expected).toHaveText(["60 W", "70 W"]);
    await page.getByLabel("Chargeur", { exact: true }).selectOption("anker-65w");
    await expect(expected).toHaveText(["60 W", "65 W"]);
    await page.getByLabel("Appareil", { exact: true }).selectOption("apple-watch");
    await expect(expected).toHaveCount(0);
    await expect(page.locator(".cable-copy")).toContainText("galet");
  });

  test("ChargeMatch multiport allocation changes when a second port is plugged", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto("/chargematch/macbook-air-13-m3/with/anker-100w-2c", { waitUntil: "domcontentloaded" });
    await settleVisual(page);
    const value = page.locator(".cm-verdict .cm-watts");
    await expect(value).toHaveText("60 W");
    await page.getByRole("combobox", { name: "Câble", exact: true }).selectOption("apple-usbc-240w");
    await expect(value).toHaveText("70 W");
    await page.getByRole("button", { name: "C2 · Libre" }).click();
    await expect(value).toHaveText("65 W");
    await expect(page.getByRole("button", { name: "C2 · Occupé" })).toHaveAttribute("aria-pressed", "true");
  });

  test("AutoSpec 320d search hits a real vehicle and VIN is not a primary CTA", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/autospec", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: /^Peugeot 208/ }).click();
    const search = page.getByLabel("Marque, modèle ou moteur");
    await search.fill("320d");
    const hit = page.getByRole("dialog").getByRole("link", { name: /320d/i }).first();
    await expect(hit).toBeVisible();
    await expect(page.getByRole("button", { name: /try decode/i })).toHaveCount(0);
    await expect(hit).toHaveAttribute("href", "/autospec/bmw/3-series/g20/320d-b47");
  });

  test("AutoSpec public page shows interval, not remaining km from a fake odometer", async ({ page }) => {
    await page.goto("/autospec/bmw/3-series/g20/320d-b47", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/intervalles d’entretien/i)).toBeVisible();
    await expect(page.getByText(/tous les \d/i).first()).toBeVisible();
    await expect(page.getByText(/87432/)).toHaveCount(0);
    await expect(page.getByText(/km restants/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /ajouter à mon garage/i })).toBeVisible();
  });

  test("AutoSpec garage without mileage asks for it and keeps recalls unknown", async ({ page }) => {
    await page.goto("/autospec/garage?make=bmw&model=3-series&gen=g20&var=320d-b47", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/indiquez le kilométrage/i).first()).toBeVisible();
    await expect(page.getByLabel("Kilométrage actuel")).toBeVisible();
    await expect(page.locator("[data-ownership-score]")).toHaveCount(0);
    await expect(page.getByText(/VIN.*indispensable/i).first()).toBeVisible();
    await expect(page.getByText(/aucun rappel en cours/i)).toHaveCount(0);
    await expect(page.getByText(/87432/)).toHaveCount(0);
  });

  test("AutoSpec garage at 30000 km shows échéance atteinte, not 15000 remaining", async ({ page }) => {
    await page.goto("/autospec/garage?make=bmw&model=3-series&gen=g20&var=320d-b47&km=30000", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/échéance atteinte/i).first()).toBeVisible();
    await expect(page.getByText(/15.000 km restants/i)).toHaveCount(0);
    await expect(page.getByText(/Sans historique saisi.*révisions précédentes.*échéance en mois/i).first()).toBeVisible();
    await expect(page.getByText(/VIN.*indispensable/i).first()).toBeVisible();
  });

  test("AutoSpec garage score excludes unknown recalls", async ({ page }) => {
    await page.goto("/autospec/garage?make=bmw&model=3-series&gen=g20&var=320d-b47&km=40000", { waitUntil: "domcontentloaded" });
    await settleVisual(page);
    await page.getByLabel("Kilométrage à la dernière vidange").fill("35000");
    await page.getByLabel("Garniture restante").fill("80");
    await page.getByLabel("État de la batterie 12 V").selectOption("GOOD");
    await page.getByText("Pneus inspectés", { exact: true }).click();
    await page.getByRole("radio", { name: /^bon$/i }).check();
    const score = page.locator("[data-ownership-score]");
    await expect(score).toBeVisible();
    await expect(score).toContainText(/hors rappels/i);
    await expect(page.getByText(/aucun rappel en cours/i)).toHaveCount(0);
  });

  test("FixCode Start check lands on diagnose with the first question", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fixcode/samsung/washer/4c-error", { waitUntil: "domcontentloaded" });
    const question = (await page.locator(".fc-do-first .in-big").innerText()).trim();
    await page.getByRole("link", { name: /commencer le diagnostic/i }).click();
    await expect(page).toHaveURL(/\/fixcode\/diagnose/);
    await expect(page.getByText(question, { exact: false }).first()).toBeVisible();
  });

  test("WearThere updates the weight when an item is removed", async ({ page }) => {
    await page.goto("/wearthere/rome/july/packing");
    await settleVisual(page);
    const total = page.locator(".wt-ticket");
    await expect(total).toContainText("7 sur 7");
    const start = await total.innerText();
    await page.getByRole("checkbox", { name: /T-shirt/ }).uncheck();
    await expect(total).toContainText("6 sur 7");
    const weight = (text: string) => Number(text.match(/([0-9,]+) kg/)?.[1].replace(",", "."));
    expect(weight(await total.innerText())).toBeLessThan(weight(start));
    await page.getByRole("button", { name: "Tout remettre dans la valise" }).click();
    await expect(total).toHaveText(start, { useInnerText: true });
  });

  test("TripCost responds to changed tolls and optional wear", async ({ page }) => {
    await page.goto("/tripcost/paris/to/lyon/driving-cost");
    await settleVisual(page);
    const price = page.locator(".tc-price");
    await expect(price).toHaveText("108 €");
    await page.getByLabel("Péages (€)").fill("0");
    await expect(price).toHaveText("72 €");
    await page.getByLabel("Inclure l’usure").check();
    await expect(price).toHaveText("109 €");
  });

  test("optional cookies are off until an explicit choice and settings reopen", async ({ page }) => {
    await page.goto("/fixcode", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("region", { name: /Cookie notice|Choix des cookies/ })).toBeVisible();
    await page.getByRole("button", { name: "Personnaliser" }).click();
    await expect(page.getByRole("checkbox", { name: /mesure d’audience/i })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: /préférences/i })).not.toBeChecked();
    await page.getByRole("button", { name: "Enregistrer mes choix" }).click();
    await expect.poll(() => page.evaluate(() => document.cookie)).toContain("penta_consent=");

    await page.locator(".ed-footer").getByRole("button", { name: "Gérer les cookies" }).click();
    await expect(page.getByRole("dialog", { name: "Gérer les cookies" })).toBeVisible();
  });

  test("all product footers expose product, legal, and privacy controls", async ({ page }) => {
    for (const route of ["/fixcode", "/autospec", "/wearthere", "/chargematch", "/tripcost"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const notice = page.getByRole("region", { name: /Cookie notice|Choix des cookies/ });
      if (await notice.isVisible()) {
        await page.getByRole("button", { name: /Reject optional|Tout refuser/ }).click();
      }
      const footer = page.locator("footer");
      await expect(footer.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/privacy");
      await expect(footer.getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/cookies");
      await expect(footer.getByRole("link", { name: "Conditions" })).toHaveAttribute("href", "/terms");
      await expect(footer.getByRole("button", { name: "Gérer les cookies" })).toBeVisible();
    }
  });
});

test.describe("Photographies et crédits", () => {
  const examples = [
    { url: "/fixcode/lg/washer", id: "fixfr-22" },
    { url: "/autospec", id: "auto-79" },
    { url: "/wearthere/rome/july/packing", id: "wear-140" },
    { url: "/chargematch/kit", id: "charge-253" },
    { url: "/tripcost/london/to/paris", id: "trip-18" },
  ];
  for (const { url, id } of examples) {
    test(url + " · agrandissement et attribution", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(url, { waitUntil: "domcontentloaded" });
      const heading = page.locator("h1").first();
      await heading.scrollIntoViewIfNeeded();
      await expect.poll(() => heading.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })).toBe(true);
      const photograph = page.locator(".ph-frame").filter({ has: page.locator('[data-photo="' + id + '"]') }).first();
      await photograph.click();
      const dialog = page.locator("dialog.ph-view[open]");
      await expect(dialog.getByRole("link", { name: "Wikimedia Commons" })).toHaveAttribute(
        "href", /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/,
      );
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(photograph).toBeFocused();
      await page.getByRole("link", { name: "Crédits photo", exact: true }).click();
      await expect(page.locator("#photo-" + id)).toHaveCount(1);
      await expect.poll(() => page.locator("#photos img").evaluateAll((images) =>
        images.length > 0 && images.every((el) => el instanceof HTMLImageElement && el.alt && el.naturalWidth > 0),
      )).toBe(true);
      await noHorizontalOverflow(page);
    });
  }
});
