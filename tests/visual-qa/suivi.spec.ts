import {test, expect, type Page} from "@playwright/test";
import {resolve} from "node:path";

async function open(page: Page, path: string) {
  await page.setViewportSize({width:390,height:900});
  await page.goto(path);
  const scope=page.locator("#"+path.split("#")[1]);
  await expect(scope).toBeVisible();
  const consent=page.getByRole("button",{name:"Tout refuser"});
  if (await consent.isVisible()) await consent.click();
  return scope;
}

for(const [site,url] of [
  ["fixcode","/fixcode/bosch/dishwasher/e15-error#facture"],
  ["chargematch","/chargematch/iphone-16/with/apple-140w#mesure"],
] as const) {
  test(site+" · enregistrement privé, partage et retrait",async({page})=>{
    const writes:string[]=[];
    // Intercept all writes, even when running against a remote preview.
    await page.route("**/api/observations**",async route=>{
      const req=route.request();
      if(req.method()!=="GET") writes.push(req.method());
      await route.fulfill({json:req.method()==="GET"?{count:0}:{recorded:true}});
    });
    const panel=await open(page,url);
    const button=(name:string)=>panel.getByRole("button",{name,exact:true});
    await button("Voir les relevés partagés").click();
    await expect(panel).toContainText("Moins de trois");
    if(site==="fixcode"){
      await expect(panel).toContainText("50 €");
      await panel.getByLabel("Reste à charge TTC").fill("113,90");
    }else{
      await panel.getByLabel("Tension (V)").fill("14,70");
      await panel.getByLabel("Intensité (A)").fill("1,59");
      await expect(panel).toContainText("23,37");
      await expect(panel).toContainText("23,32");
    }
    await panel.locator("input[type=month]").fill(new Date().toISOString().slice(0,7));
    await button("Enregistrer mon relevé privé").click();
    await expect(button("Contribuer à la base")).toBeDisabled();
    expect(writes).toEqual([]);
    await panel.getByRole("checkbox").check();
    await button("Contribuer à la base").click();
    const remove=button("Retirer ma contribution et supprimer");
    await expect(remove).toBeVisible();
    await page.reload();
    await remove.click();
    await expect(button("Enregistrer mon relevé privé")).toBeVisible();
    expect(writes).toEqual(["POST","DELETE"]);
  });
}

test("AutoSpec · la facture et le kilométrage survivent à la navigation",async({page})=>{
  const book=await open(page,"/autospec/peugeot/208/p21/1-2-puretech/maintenance#carnet");
  await book.getByLabel("Date de facturation").fill("2025-03-05");
  await book.getByLabel("Compteur relevé").fill("12000");
  await book.getByLabel("Montant payé").fill("95,30");
  await book.getByRole("button",{name:"Inscrire au carnet"}).click();
  await page.reload();
  await expect(book).toContainText("95,30");
  const download=page.waitForEvent("download");
  await book.getByRole("button",{name:"Exporter le carnet (.csv)"}).click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);
  await book.getByRole("button",{name:"Supprimer",exact:true}).click();
  await book.getByRole("button",{name:"Confirmer la suppression"}).click();
  await expect(book.locator(".as-history article")).toHaveCount(0);
});

test("WearThere · reporter une paire de Lisbonne à Rome",async({page})=>{
  async function visit(place:string){
    const cabin=await open(page,"/wearthere/"+place+"/what-to-wear#essayage");
    await cabin.locator(".wt-steps button").nth(2).click();
    const closet=cabin.locator(".wt-local");
    await closet.locator("summary").click();
    return closet;
  }
  const dress=await visit("lisbon/october");
  await dress.getByLabel("Catégorie du vêtement").selectOption("sneakers");
  await dress.getByLabel("Nom dans mon dressing").fill("Mes baskets");
  await dress.locator("input[type=file]").setInputFiles(resolve("apps/web/public/photos/wearthere/wear-113.webp"));
  await expect(dress.locator(".wt-local-preview img")).toBeVisible();
  await dress.getByRole("button",{name:"Garder cette pièce dans mon dressing"}).click();
  await expect(dress.locator(".wt-my-piece")).toBeVisible();
  const rome=await visit("rome/july");
  await rome.getByRole("button",{name:"Porter",exact:true}).click();
  await expect(rome).toContainText("Tenue mise à jour");
  await rome.getByRole("button",{name:"Vider mon dressing"}).click();
  await rome.getByRole("button",{name:"Confirmer la suppression du dressing"}).click();
  await expect(rome.locator(".wt-my-piece")).toHaveCount(0);
});

test("TripCost · alerte sur la page, prix appliqué puis retrait",async({page})=>{
  await page.route("**/api/prices?*",route=>route.fulfill({json:{
    fuel:{checked:Date.now(),items:[{kind:"e10",id:"test",price:1.75,date:new Date().toISOString(),address:"Test local"}]},
    rail:null
  }}));
  const box=await open(page,"/tripcost/paris/to/lyon?travellers=3&return=1#prix-releves");
  await box.getByRole("button",{name:"Consulter les prix officiels"}).click();
  await expect(box.locator(".tc-station")).toBeVisible();
  await box.getByLabel("Alerte à ce prix").fill("1,85");
  await box.getByRole("button",{name:"Activer mon alerte"}).click();
  await expect(box.locator(".tc-bell")).toContainText("Seuil atteint");
  await box.getByRole("button",{name:"Utiliser ce prix"}).click();
  await expect(page).toHaveURL(/fuel=/);
  await page.reload();
  await expect(box.locator(".tc-bell")).toContainText("Seuil atteint");
  await box.getByRole("button",{name:"Supprimer mon alerte"}).click();
  await expect(box.locator(".tc-bell")).toHaveCount(0);
});
