import {expect, test, type Page} from "@playwright/test";

const endpoint="**/api/wearthere/try-on";
async function open(page:Page,url:string){
  await page.goto(url);
  const fitting=page.locator("#essayage");
  await fitting.waitFor();
  const consent=page.getByRole("button",{name:"Tout refuser"});
  if(await consent.isVisible())await consent.click();
  return fitting;
}
async function fixture(page:Page){
  const sample=await page.evaluate(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=800; canvas.height=1200;
    const c=canvas.getContext("2d")!;
    c.fillStyle="#aaa"; c.fillRect(0,0,800,1200);
    return canvas.toDataURL("image/jpeg").split(",")[1];
  });
  return {name:"photo-originale.jpg",mimeType:"image/jpeg",buffer:Buffer.from(sample,"base64")};
}

async function complete(fit:ReturnType<Page["locator"]>){
  await fit.getByLabel("Stature en cm").fill("169");
  await fit.getByRole("button",{name:"Saisir mes tours"}).click();
  await expect(fit.getByLabel("Tour de taille en cm")).toHaveValue("");
  await fit.getByLabel("Tour de poitrine en cm").fill("91");
  await fit.getByLabel("Tour de taille en cm").fill("74");
  await fit.getByLabel("Tour de hanches en cm").fill("98");
  await fit.getByRole("button",{name:"Valider mes mesures"}).click();
}
test("WearThere · envoi sur accord, comparateur, reprise et effacement",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const fit=await open(page,"/wearthere/tokyo/january/packing#essayage");

  const file=await fixture(page);
  const sent: string[]=[];
  await page.route(endpoint,async route=>{
    const req=route.request();
    expect(req.headers()["x-wearthere-consent"]).toBe("adult-fit-v2");
    sent.push(req.postDataBuffer()!.toString("latin1"));
    await route.fulfill({contentType:"image/jpeg",body:file.buffer});
  });
  await fit.getByLabel("Importer ma photo").setInputFiles(file);
  await fit.getByAltText("Votre photo avant essayage").waitFor();
  await complete(fit);
  await fit.locator(".wt-wardrobe summary").click();
  await fit.getByLabel("Photo · Manteau en laine").setInputFiles(file);
  await expect(fit.locator(".wt-rail img")).toHaveCount(1);
  await fit.locator(".wt-wardrobe summary").click();
  const run=fit.getByRole("button",{name:"Essayer cette tenue"});
  await expect(run).toBeDisabled();
  expect(sent).toHaveLength(0);
  await fit.locator(".wt-consent input").check();
  await run.click();
  const slider=fit.getByRole("slider");
  await expect(slider).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toContain('name="wool-coat"');
  expect(sent[0]).not.toContain("photo-originale.jpg");
  expect(sent[0]).toContain("169,91,74,98");
  expect(sent[0]).not.toContain('name="profile"');
  await slider.press("Home");
  await expect(fit.locator(".wt-badge")).toHaveText("Original");
  await fit.getByRole("button",{name:"Soir"}).click();
  await expect(run).toBeDisabled();
  await fit.getByRole("button",{name:"Matin"}).click();
  await expect(slider).toHaveValue("100");
  expect(sent).toHaveLength(1);
  await fit.getByRole("button",{name:"Effacer mes photos"}).click();
  await expect(fit.locator("img")).toHaveCount(0);
  await expect(slider).toHaveCount(0);
  await expect(page).not.toHaveURL(/photo-originale|blob:|data:/);
});

test("WearThere · les vêtements de pluie alimentent le poids de la valise une seule fois",async({page})=>{
  await page.setViewportSize({width:320,height:680});
  const fit=await open(page,"/wearthere/tokyo/january/packing");
  const before=await page.locator(".wt-ticket").innerText();
  await page.locator(".wt-try-link").click();
  await fit.getByRole("button",{name:"Composer une tenue"}).click();
  await fit.getByRole("button",{name:"Pluie"}).click();
  await fit.locator(".wt-pack").click();
  const after=await page.locator(".wt-ticket").innerText();
  expect(after).not.toBe(before);
  await fit.locator(".wt-pack").click();
  await expect(page.locator(".wt-ticket")).toHaveText(after,{useInnerText:true});
  await expect(page.locator("#valise .wt-line").filter({hasText:"Veste imperméable"})).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("WearThere · un essai refusé laisse la valise et les autres dates accessibles",async({page})=>{
  const fit=await open(page,"/wearthere");
  await page.route(endpoint,route=>route.fulfill({status:429,json:{code:"daily"}}));
  await page.getByRole("button",{name:"Tenue précédente"}).click();
  await page.locator(".wt-try-link").click();
  await fit.getByRole("button",{name:"Composer une tenue"}).click();
  await expect(fit.locator(".wt-summary")).toContainText("Robe noire");
  await fit.getByRole("button",{name:"Ajouter mes photos pour essayer"}).click();

  await fit.getByLabel("Prendre une photo").setInputFiles(await fixture(page));
  await complete(fit);
  await fit.locator(".wt-consent input").check();
  await fit.getByRole("button",{name:"Essayer cette tenue"}).click();
  await expect(fit.getByRole("alert")).toContainText("16 essais");
  await fit.locator(".wt-pack").click();
  await fit.locator("input[type=date]").fill("2027-07-14");
  await fit.getByRole("button",{name:"Pluie",exact:true}).click();
  await fit.locator(".wt-pack").click();
  await expect(fit.locator(".wt-plan button:not(.ed-text)")).toHaveCount(2);
  await fit.locator(".wt-plan a").click();
  await expect(page.locator("#valise")).toContainText("Robe noire");
  await expect(page.locator("#valise")).toContainText("Veste imperméable");
});

test("WearThere · substitutions par date et export sans image",async({page})=>{
  const fit=await open(page,"/wearthere/trip?city=tokyo&start=2027-01-05&end=2027-01-10");
  await fit.getByRole("button",{name:"Composer une tenue"}).click();
  await fit.locator(".wt-wardrobe summary").click();
  await fit.getByLabel("Remplacer · Jean").selectOption("trousers");
  await fit.getByLabel("Je possède déjà · Pantalon chino").check();
  await expect(fit.locator(".wt-summary")).toContainText("Pantalon chino");
  await expect(fit.locator(".wt-wardrobe p").last()).not.toContainText("Pantalon chino");
  await fit.locator(".wt-pack").click();
  await fit.locator("input[type=date]").fill("2027-01-07");
  await expect(fit.locator(".wt-summary")).toContainText("Jean");
  await fit.locator(".wt-plan button").first().click();
  await expect(fit.locator(".wt-summary")).toContainText("Pantalon chino");
  const download=page.waitForEvent("download");
  await fit.getByRole("button",{name:"Télécharger mes tenues"}).click();
  expect((await download).suggestedFilename()).toMatch(/\.txt$/);
});

test("WearThere · le lien d’essayage reste tactile sous l’étiquette inclinée",async({page})=>{
  for(const width of [320,390,740,820,1440]){
    await page.setViewportSize({width,height:844});
    const fit=await open(page,"/wearthere");
    await page.locator(".wt-try-link").click({timeout:4000});
    await expect(fit).toBeInViewport();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  }
});

async function body(page:Page,profile=false){
  const photo=await page.evaluate(side=>{
    const canvas=document.createElement("canvas");
    canvas.width=320;canvas.height=480;
    const c=canvas.getContext("2d")!;
    c.fillStyle="#eee";c.fillRect(0,0,320,480);
    c.fillStyle=side?"#402b55":"#662c32";
    c.fillRect(140,12,40,78);
    c.fillRect(side?133:116,90,side?54:88,191);
    c.fillRect(125,281,70,181);
    return canvas.toDataURL("image/jpeg").split(",")[1];
  },profile);
  return {name:profile?"profil-perso.jpg":"face-perso.jpg",mimeType:"image/jpeg",buffer:Buffer.from(photo,"base64")};
}

test("WearThere · deux photos, calcul, correction et envoi de la seule vue de face",async({page})=>{
  const fit=await open(page,"/wearthere#essayage");
  const calls:string[]=[];
  const front=await body(page),profile=await body(page,true);
  await page.route(endpoint,route=>{
    calls.push(route.request().postDataBuffer()!.toString("latin1"));
    return route.fulfill({contentType:"image/jpeg",body:front.buffer});
  });
  await expect(fit.locator("canvas,.wt-orbit,.wt-portrait,img")).toHaveCount(0);
  await fit.getByLabel("Stature en cm").fill("165");
  await fit.getByLabel("Importer ma photo").setInputFiles(front);
  await fit.getByLabel("Importer mon profil").setInputFiles(profile);
  const waist=fit.getByLabel("Tour de taille en cm");
  await expect(waist).toHaveValue(/^\d{2,3}$/);
  const original=+(await waist.inputValue());
  await fit.getByRole("slider",{name:"Taille · droite"}).press("Shift+ArrowRight");
  await expect.poll(async()=>+(await waist.inputValue())).toBeGreaterThan(original);
  await fit.getByRole("button",{name:"Rétablir les repères"}).click();
  await expect(waist).toHaveValue(String(original));
  await fit.getByLabel("Stature en cm").fill("178");
  expect(+(await waist.inputValue())).toBeGreaterThan(original);
  await waist.fill("83");
  await fit.getByRole("button",{name:"Valider mes mesures"}).click();
  await expect(fit.locator(".wt-recap")).toContainText("83 cm");
  expect(calls).toHaveLength(0);
  await fit.locator(".wt-consent input").check();
  await fit.getByRole("button",{name:"Essayer cette tenue"}).click();
  await expect(fit.locator(".wt-compare")).toBeVisible();
  expect(calls).toHaveLength(1);
  expect(calls[0]).toContain(",83,");
  expect(calls[0].match(/filename=/g)).toHaveLength(1);
  expect(calls[0]).toContain('name="person"; filename="portrait.jpg"');
  const download=page.waitForEvent("download");
  await fit.getByRole("button",{name:"Enregistrer l’image"}).click();
  expect((await download).suggestedFilename()).toMatch(/jpeg$/);
  await fit.locator(".wt-recap").click();
  await waist.fill("82");
  await fit.getByRole("button",{name:"Valider mes mesures"}).click();
  await expect(fit.locator(".wt-compare")).toHaveCount(0);
  await expect(fit.locator(".wt-consent input")).not.toBeChecked();
  await fit.getByRole("button",{name:"Effacer mes photos"}).click();
  await expect(fit.getByLabel("Stature en cm")).toHaveValue("");
  await expect(fit.locator("img")).toHaveCount(0);
});

test("WearThere · contour incertain et changement de personne",async({page})=>{
  const fit=await open(page,"/wearthere/rome/july/packing#essayage");
  await fit.getByLabel("Stature en cm").fill("170");
  await fit.getByLabel("Importer ma photo").setInputFiles(await body(page));
  await fit.getByLabel("Importer mon profil").setInputFiles(await fixture(page));
  await expect(fit.locator(".wt-check")).toContainText("Contour incertain");
  await expect(fit.locator(".wt-values input").first()).toHaveValue("");
  await expect(fit.getByRole("button",{name:"Valider mes mesures"})).toBeDisabled();
  await fit.getByRole("button",{name:"Reprendre les photos"}).click();
  await fit.getByLabel("Importer ma photo").setInputFiles(await body(page));
  await expect(fit.getByLabel("Stature en cm")).toHaveValue("");
  await expect(fit.getByRole("button",{name:"Retirer le profil"})).toHaveCount(0);
});

test("WearThere · une autre tenue et ses propres pièces à 320 px",async({page})=>{
  await page.setViewportSize({width:320,height:680});
  const fit=await open(page,"/wearthere/tokyo/january/packing#essayage");
  await fit.getByRole("button",{name:"Composer une tenue"}).click();
  await fit.locator(".wt-wardrobe summary").click();
  await fit.getByRole("button",{name:"Robe",exact:true}).click();
  await expect(fit.locator(".wt-summary")).toContainText("Robe noire");
  await fit.getByRole("button",{name:"Haut et bas"}).click();
  await fit.getByLabel("Remplacer · Jean").selectOption("skirt");
  await fit.getByLabel("Remplacer · T-shirt").selectOption("linen");
  await expect(fit.locator(".wt-summary")).toContainText("Chemise en lin · Jupe midi");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(fit.locator(".wt-consent input")).toHaveCount(0);
});

test("WearThere · retardateur local et fermeture du flux vidéo",async({page})=>{
  await page.addInitScript(()=>{
    const canvas=document.createElement("canvas");
    canvas.width=640;canvas.height=960;
    const c=canvas.getContext("2d")!;
    const stream=canvas.captureStream(20);
    const id=setInterval(()=>{
      c.fillStyle="#eee";c.fillRect(0,0,640,960);
      c.fillStyle="#5c132a";c.fillRect(270,60,100,860);
      if(!stream.active)clearInterval(id);
    },50);
    Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async (opts:MediaStreamConstraints)=>{
      if(opts.audio!==false)throw Error("audio");
      document.documentElement.dataset.video="running";
      return stream;
    }}});
    Object.defineProperty(window,"cameraActive",{get:()=>stream.active});
  });
  const fit=await open(page,"/wearthere#essayage");
  await expect(page.locator("html")).not.toHaveAttribute("data-video","running");
  await fit.getByRole("button",{name:"Retardateur de 10 s · face"}).click();
  await fit.getByRole("button",{name:"Déclencher dans 10 s"}).click();
  await expect(fit.getByAltText("Votre photo avant essayage")).toBeVisible({timeout:18000});
  await expect(fit.getByRole("dialog")).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>Reflect.get(window,"cameraActive"))).toBe(false);
});

test("WearThere · refuse de déduire une profondeur de la même photo",async({page})=>{
  const fit=await open(page,"/wearthere#essayage");
  const same=await body(page);
  await fit.getByLabel("Stature en cm").fill("167");
  await fit.getByLabel("Importer ma photo").setInputFiles(same);
  await fit.getByLabel("Importer mon profil").setInputFiles(same);
  await expect(fit.getByRole("alert")).toContainText("deux fois la même photo");
  await fit.getByRole("button",{name:"Saisir mes tours"}).click();
  await expect(fit.getByLabel("Tour de taille en cm")).toHaveValue("");
});

test("WearThere · ma silhouette, ma tenue et le vent restent locaux en 3D",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const fit=await open(page,"/wearthere#essayage");
  const posts:string[]=[];
  page.on("request",r=>{if(r.method()==="POST")posts.push(r.url());});
  await fit.getByLabel("Stature en cm").fill("168");
  await fit.getByLabel("Importer ma photo").setInputFiles(await body(page));
  await fit.getByAltText("Votre photo avant essayage").waitFor();
  await fit.getByLabel("Importer mon profil").setInputFiles(await body(page,true));
  await fit.getByRole("button",{name:"Valider mes mesures"}).click();
  await fit.getByRole("button",{name:"Voir en 3D"}).click();
  const orbit=fit.locator(".wt-orbit"),canvas=orbit.locator("canvas");
  await expect(orbit).toHaveAttribute("data-face","personal");
  await expect(fit.locator(".wt-consent input")).toHaveCount(0);
  await canvas.press("Home");
  await expect(canvas).toHaveAccessibleName(/silhouette en 3D, Face/);
  await canvas.press("ArrowRight");
  await expect(orbit.locator(".wt-degree")).toHaveText("15°");
  await orbit.getByRole("button",{name:"Profil",exact:true}).click();
  await expect(orbit.locator(".wt-degree")).toHaveText("90°");
  await orbit.getByRole("button",{name:"Détails"}).click();
  await expect(orbit.getByRole("button",{name:"En entier"})).toHaveAttribute("aria-pressed","true");
  await orbit.getByRole("button",{name:"Tester le vent"}).click();
  await expect(orbit).toHaveAttribute("data-wind","true");
  await fit.getByRole("button",{name:"Soir",exact:true}).click();
  await expect(fit.locator(".wt-summary")).toContainText("Robe");
  await expect(orbit.locator(".wt-degree")).toHaveText("90°");
  await expect(orbit).toBeInViewport();
  await orbit.getByRole("button",{name:"Couper le vent"}).click();
  await fit.locator(".wt-volume summary").click();
  await fit.getByRole("button",{name:"Inverser le sens du profil"}).click();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await fit.getByRole("button",{name:"Effacer mes photos"}).click();
  await expect(canvas).toHaveCount(0);
  await expect(fit.getByLabel("Stature en cm")).toHaveValue("");
  expect(posts).toEqual([]);
});

test("WearThere · aucune silhouette de démonstration si le profil manque",async({page})=>{
  const fit=await open(page,"/wearthere#essayage");
  await fit.getByLabel("Importer ma photo").setInputFiles(await body(page));
  await fit.getByAltText("Votre photo avant essayage").waitFor();
  await complete(fit);
  await expect(fit.getByRole("button",{name:"Ajouter une photo de profil pour la 3D"})).toBeVisible();
  await expect(fit.getByRole("button",{name:"Voir en 3D"})).toHaveCount(0);
  await expect(fit.locator(".wt-orbit")).toHaveCount(0);
});
