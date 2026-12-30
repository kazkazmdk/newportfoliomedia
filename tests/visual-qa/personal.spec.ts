import {test,expect,type Page} from "@playwright/test";
async function open(page:Page,url:string){
  await page.setViewportSize({width:390,height:844});
  await page.goto(url);
  await page.locator("main h1").first().waitFor();
  const consent=page.getByRole("button",{name:"Tout refuser"});
  if(await consent.isVisible())await consent.click();
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);
}
async function keep(page:Page,label:string){
  await page.getByRole("button",{name:label,exact:true}).click();
  const shelf=page.locator(".ed-shelf");
  await expect(shelf).toBeVisible();
  await page.reload();
  await shelf.locator("> summary").click();
  await expect(shelf.locator("li")).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  return shelf;
}

test("FixCode · garder le relevé hors de l’adresse et le supprimer",async({page})=>{
  await open(page,"/fixcode/diagnose?brand=bosch&appliance=dishwasher&code=E15");
  await page.locator("#releve textarea").fill("Observation 471");
  const saved=await keep(page,"Garder ce relevé");
  await saved.locator("li summary").click();
  await expect(saved).toContainText("Observation 471");
  await expect(saved.locator("li a")).not.toHaveAttribute("href",/471/);
  await saved.locator("li button").click();
  await page.reload();
  await expect(saved).toHaveCount(0);
});

test("AutoSpec · reprendre le compteur et les contrôles",async({page})=>{
  await open(page,"/autospec/garage?make=peugeot&model=208&gen=p21&var=1-2-puretech&km=30000");
  await page.locator("#controles input[type=number]").first().fill("17000");
  await page.getByLabel("Pneus inspectés").check();
  await page.getByLabel("À surveiller",{exact:true}).check();
  await (await keep(page,"Garder mon véhicule")).locator("li a").click();
  await expect(page.getByLabel("À surveiller",{exact:true})).toBeChecked();
  await expect(page.locator("#controles input[type=number]").first()).toHaveValue("17000");
});

test("AutoSpec · lire et comparer les dimensions sur une photo locale",async({page})=>{
  await open(page,"/autospec/peugeot/208/p21/1-2-puretech/tyres");
  const panel=page.locator("#mon-pneu");
  await panel.locator("summary").click();
  const posts:string[]=[];
  page.on("request",r=>{if(r.method()==="POST")posts.push(r.url());});
  const png=await page.evaluate(()=>{const canvas=document.createElement("canvas");canvas.getContext("2d")!.fillText("195/55 R16",10,48);return canvas.toDataURL().split(",")[1];});
  await panel.getByLabel("Importer la photo du pneu").setInputFiles({name:"flanc.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  await panel.getByLabel("Marquage lu").fill("195/55 R16");
  await expect(panel).toContainText("Dimensions identiques");
  await panel.getByLabel("Essieu").selectOption("arrière");
  await panel.getByLabel("Marquage lu").fill("235/55 R18");
  await expect(panel).toContainText("Marquage différent");
  await panel.getByRole("button",{name:"Effacer la photo du pneu"}).click();
  await expect(panel.locator("img")).toHaveCount(0);
  expect(posts).toEqual([]);
});

test("ChargeMatch · le kit conserve sa priorité et les appareils choisis",async({page})=>{
  await open(page,"/chargematch/kit?devices=iphone-16,steam-deck");
  await page.getByRole("button",{name:"Rapidité",exact:true}).click();
  await (await keep(page,"Garder mon kit")).locator("li a").click();
  await expect(page.getByRole("button",{name:"Rapidité",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(page.locator(".cm-filter input:checked")).toHaveCount(2);
});

test("ChargeMatch · retrouver le port, le câble et le partage",async({page})=>{
  await open(page,"/chargematch/macbook-air-13-m3/with/anker-100w-2c");
  const ports=page.locator("#branchement .cm-port");
  await ports.nth(1).click();
  await ports.nth(2).click();
  await page.locator("#branchement select[aria-label='Câble']").selectOption("simulation-100w");
  await (await keep(page,"Garder ce branchement")).locator("li a").click();
  await expect(ports.nth(1)).toHaveAttribute("aria-pressed","true");
  await expect(ports.nth(2)).toHaveAttribute("aria-pressed","true");
  await expect(page.locator("#branchement select[aria-label='Câble']")).toHaveValue("simulation-100w");
});

test("TripCost · plafond en euros, trois voyageurs et aller-retour",async({page})=>{
  await open(page,"/tripcost/paris/to/lyon?travellers=3&return=1&fuel=1.69");
  const box=page.locator("#mon-budget");
  await box.getByLabel("Mon plafond en euros").fill("61,50");
  await expect(box).toContainText("Dépassement");
  const before=await box.locator(".tc-margins").innerText();
  await (await keep(page,"Garder mon trajet")).locator("li a").click();
  await expect(box.getByLabel("Mon plafond en euros")).toHaveValue("61.5");
  expect(await box.locator(".tc-margins").innerText()).toBe(before);
  await page.goto("/tripcost/london/to/paris/driving-cost?cap=1000");
  await expect(box.locator(".tc-margins")).toContainText("Traversée à compléter");
});

test("WearThere · restaurer les pièces sans enregistrer le corps",async({page})=>{
  await open(page,"/wearthere/rome/july/what-to-wear#essayage");
  const fit=page.locator("#essayage");
  await fit.getByRole("button",{name:"Composer une tenue sans photo"}).click();
  await fit.locator(".wt-moments button").last().click();
  const pieces=await fit.locator(".wt-summary").innerText();
  const saved=await keep(page,"Garder cette tenue");
  const address=await saved.locator("li a").getAttribute("href");
  expect(address).not.toMatch(/height|chest|hips|waist|photo|data:|blob:/);
  await saved.locator("li a").click();
  await expect(fit.locator(".wt-summary")).toHaveText(pieces);
  await expect(fit.locator(".wt-moments button").last()).toHaveAttribute("aria-pressed","true");
});
