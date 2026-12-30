import { test, expect } from "@playwright/test";

const guides = [
  "/fixcode/samsung/washer/4c-error",
  "/fixcode/lg/washer/oe-error",
  "/autospec/peugeot/308/p51/1-2-puretech/tyres",
  "/wearthere/tokyo",
  "/chargematch/macbook-air-15-m3/with/apple-70w",
  "/tripcost/paris/to/lyon/driving-cost",
];

for (const path of guides) {
  test(`${path} · vidéo accessible et navigation par étapes`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(path + "#en-images");
    const film = page.locator("#en-images video");
    await expect(film).toBeInViewport();
    await expect(film).toHaveJSProperty("paused", true);
    const steps = page.getByRole("group", { name: "Afficher une étape" }).getByRole("button");
    await expect(steps).toHaveCount(5);
    for (const index of [2, 4, 1]) {
      const step = steps.nth(index);
      await step.press("Enter");
      await expect.poll(() => film.evaluate((v: HTMLVideoElement) =>
        !v.seeking && v.readyState >= 2 && v.paused ? Math.floor(v.currentTime / 3) : -1
      )).toBe(index);
      await expect(step).toHaveAttribute("aria-pressed", "true");
    }
    await page.getByRole("button", { name: "Lire la démonstration" }).click();
    await expect(film).toHaveJSProperty("paused", false);
    await page.getByRole("button", { name: "Pause la démonstration" }).click();
    await expect(film).toHaveJSProperty("paused", true);
    await expect(page.locator("#en-images")).toBeInViewport();
  });
}

test("FixCode · le circuit dépend de la marque, du code et du risque", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [path, clip] of [
    ["/fixcode", "fixcode-inlet"],
    ["/fixcode/samsung/washer/4e-error", "fixcode-inlet"],
    ["/fixcode/lg/washer/ie-error", "fixcode-inlet"],
    ["/fixcode/lg/washer/oe-error", "fixcode"],
    ["/fixcode/samsung/washer/5c-error", "fixcode"],
    ["/fixcode/lg/washer/not-draining", "fixcode"],
    ["/fixcode/samsung/washer/not-draining", "fixcode"],
  ]) {
    await page.goto(path);
    await expect(page.locator("#en-images video")).toHaveAttribute("src", "/media/guides/"+clip+".mp4");
    await expect(page.locator(".mg-safety")).toContainText("restez à distance");
  }
  await page.goto("/fixcode/samsung/washer/oe-error");
  await expect(page.locator(".fc-lead")).toContainText("Trop d’eau dans la cuve");
  await expect(page.locator(".fc-isolate")).toContainText("sol sec");
  await expect(page.locator("#en-images")).toHaveCount(0);
});

test("FixCode · une fuite mène aux précautions puis au relevé", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/fixcode/bosch/dishwasher/e15-error", "/fixcode/bosch/dishwasher/leaking"]) {
    await page.goto(path);
    await expect(page.locator(".fc-lead .fc-stop")).toContainText("sol sec");
    await expect(page.locator(".fc-isolate")).toContainText("perpendiculaire");
    await expect(page.locator("#en-images, .fc-do-first")).toHaveCount(0);
    await page.getByRole("link", { name: /Préparer mon appel/ }).click();
    await expect(page.locator("#releve")).toBeInViewport();
    await expect(page.locator(".fc-lead .fc-stop")).toBeAttached();
  }
});

test("AutoSpec · la lecture suit la monte de chaque essieu et le relevé", async ({page})=>{
  await page.goto("/autospec/bmw/3-series/g20/320d-b47/tyres?tyre=215%2F45R18");
  const tool=page.locator("#en-pratique");
  await expect(tool.locator(".as-numbers b")).toHaveText(["215","45","R18"]);
  await expect(tool.locator(".as-diff")).toContainText("largeur");
  await tool.getByRole("button",{name:"Arrière"}).press("Enter");
  await expect(tool.locator(".as-numbers b")).toHaveText(["255","40","R18"]);
  await expect(tool.locator(".as-wheel text")).toHaveText("102 mm");
  await expect(tool.locator(".as-diff")).toContainText("l’arrière · largeur, rapport hauteur/largeur");
  await tool.getByRole("button",{name:/Jante/}).click();
  await expect(tool.locator(".as-wheel text")).toHaveText("18 pouces");
});

test("ChargeMatch · la puissance partagée reste synchronisée avec le branchement", async ({page})=>{
  await page.goto("/chargematch/macbook-air-13-m3/with/anker-100w-2c");
  const flow=page.locator(".cm-flow");
  await flow.getByRole("button",{name:"100 W",exact:true}).click();
  await expect(flow.locator(".cm-flow-hero b")).toHaveText("70 W");
  await flow.getByRole("button",{name:"Avec C2"}).press("Enter");
  await expect(flow.locator(".cm-flow-hero b")).toHaveText("65 W");
  await expect(page.locator(".cm-verdict .cm-watts")).toHaveText("65 W");
  await expect(flow.locator(".cm-division")).toContainText("C2 · 30 W");
  await page.goto("/chargematch");
  await flow.getByRole("button",{name:"Avec C2"}).click();
  await expect(page.locator(".cable-bars strong")).toHaveText(["60 W","65 W"]);
  await flow.getByRole("button",{name:"60 W",exact:true}).click();
  await expect(page.locator(".cable-bars strong")).toHaveText(["60 W","65 W"]);
  await expect(flow.locator(".cm-flow-hero b")).toHaveText("60 W");
  await flow.getByRole("link",{name:/Inspecter ce branchement/}).click();
  await expect(page.locator(".cm-division")).toContainText("C2 · 30 W");
  await page.goto("/chargematch/iphone-14/with/apple-20w");
  await expect(flow.locator(".cm-flow-hero")).toContainText("Lightning");
  await expect(flow.locator(".cm-test-pills")).toHaveCount(0);
});

test("WearThere · la paire portée actualise aussi le poids du bagage", async ({page})=>{
  await page.goto("/wearthere/tokyo/january/packing");
  const guide=page.locator(".wt-layers");
  await guide.getByRole("button",{name:/En cas de pluie/}).press("Enter");
  await expect(guide.locator("h3")).toContainText("capuche");
  const total=page.locator(".wt-ticket");
  const before=await total.innerText();
  await guide.locator(".wt-transfer button").nth(1).click();
  await expect(guide.locator(".wt-shoe-track i")).toHaveAttribute("data-worn","true");
  await expect(total).not.toHaveText(before,{useInnerText:true});
  await guide.getByRole("button",{name:"Tout ranger"}).click();
  await expect(total).toHaveText(before,{useInnerText:true});
});

test("TripCost · l’horloge et l’A6 suivent le même aller-retour",async ({page})=>{
  await page.goto("/tripcost/lyon/to/paris?return=1&travellers=3");
  const tool=page.locator(".tc-clock");
  const range=tool.getByRole("slider");
  await range.press("Home");
  await tool.locator(".tc-map-toggle").click();
  await expect(tool.locator(".tc-a6")).toContainText("Aller");
  await range.press("End");
  await expect(tool.locator(".tc-a6")).toContainText("0 km restants en voiture · Retour");
  await tool.locator(".tc-map-toggle").click();
  await tool.getByRole("button",{name:/arrivée/}).click();
  await expect(tool.locator(".tc-track small").filter({hasText:"Arrivée"})).toHaveCount(1);
  await page.goto("/tripcost/paris/to/london");
  await expect(tool.locator(".tc-clock-board")).toHaveCount(0);
  await expect(tool).toContainText("traversée");
});
