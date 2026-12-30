import {test,expect,type Page} from "@playwright/test";

async function open(page:Page,path:string,id:string){
  await page.setViewportSize({width:390,height:844});
  await page.goto(path+"#"+id);
  const panel=page.locator("#"+id);
  await expect(panel).toBeVisible();
  const consent=page.getByRole("button",{name:"Tout refuser"});
  if(await consent.isVisible())await consent.click();
  return panel;
}
test("FixCode · choisir le traitement des frais avant toute comparaison",async({page})=>{
  const panel=await open(page,"/fixcode/bosch/dishwasher/e15-error","devis");
  for(const [i,n] of ["215,30","49","320"].entries())await panel.locator("input").nth(i).fill(n);
  await expect(panel.getByText("Télécharger mon comparatif")).toHaveCount(0);
  await panel.locator("select").selectOption("yes");
  await expect(panel).toContainText("153,70");
  await panel.locator("select").selectOption("no");
  await expect(panel).toContainText("104,70");
  expect(page.url()).not.toContain("215");
});
test("AutoSpec · calculer une date et télécharger le calendrier",async({page})=>{
  const panel=await open(page,"/autospec/peugeot/208/p21/1-2-puretech/maintenance","agenda");
  const recent=new Date(Date.now()-90*86400000).toISOString().slice(0,10);
  await panel.locator('[type="date"]').fill(recent);
  await panel.getByLabel("Km sur la facture").fill("24000");
  await panel.getByLabel("Km aujourd’hui").fill("22000");
  await expect(panel).toContainText("Vérifiez la date");
  await panel.getByLabel("Km aujourd’hui").fill("31000");
  const file=page.waitForEvent("download");
  await panel.getByRole("button",{name:/Ajouter à mon agenda/}).click();
  expect((await file).suggestedFilename()).toMatch(/\.ics$/);
});
test("WearThere · réduire le poids et retrouver ses quantités",async({page})=>{
  const panel=await open(page,"/wearthere/lisbon/october/packing?qty=tee.3&tare=1&misc=1.4&target=5","alleger");
  const summary=page.locator(".wt-ticket");
  const before=await summary.innerText();
  await panel.getByRole("button",{name:/Alléger de/}).click();
  await expect(summary).not.toHaveText(before,{useInnerText:true});
  await expect(panel).toContainText("0,11 kg de marge");
  await panel.getByRole("button",{name:"Annuler les changements"}).click();
  await expect(summary).toHaveText(before,{useInnerText:true});
});
test("ChargeMatch · comparer deux prises et deux câbles distincts",async({page})=>{
  const panel=await open(page,"/chargematch/iphone-16/with/anker-100w-2c?other=macbook-air-13-m3&wire2=simulation-100w","duo");
  await expect(panel).toContainText("C2 · 20 W");
  await expect(panel).toContainText("C1 · 65 W");
  await panel.getByLabel("Câble du deuxième appareil").selectOption("apple-usbc-60w");
  await expect(panel).toContainText("C1 · 60 W");
});
test("TripCost · le budget porte sur les deux sens et l’heure sur l’aller",async({page})=>{
  const panel=await open(page,"/tripcost/paris/to/lyon?travellers=3&return=1&fuel=1.69&cap=61.5&arrive=15%3A30&startAt=07%3A00&margin=30","mon-budget");
  await expect(panel.locator(".tc-takeoff")).toContainText("08 h 50");
  await panel.getByLabel(/Départ possible/).fill("15:15");
  await expect(panel.locator(".tc-takeoff")).toContainText("Aucun trajet");
});
