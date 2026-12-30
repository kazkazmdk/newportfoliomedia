import {validateSize} from "./fit-measures";
// Fixed garment vocabulary, shared by the suitcase and the inference endpoint.
export const clothes = {
  tee:"white crew-neck cotton T-shirt",shirt:"pale blue Oxford shirt",linen:"ivory linen shirt",
  knit:"burgundy merino sweater",hoodie:"grey cotton hoodie",overshirt:"olive cotton overshirt",
  raincoat:"olive hooded waterproof jacket","wool-coat":"long dark navy wool coat",
  trousers:"stone chinos",jeans:"dark blue straight jeans",shorts:"sand knee-length shorts",
  boots:"brown leather ankle boots",sneakers:"white leather sneakers",sandals:"tan flat sandals",
  skirt:"rust midi skirt",dress:"black midi dress",basket:"straw basket bag",silk:"red silk neck scarf",
  sunhat:"wide brimmed straw hat",
};
export type Garment = keyof typeof clothes;
export function isGarment(value:unknown):value is Garment {
  return typeof value==="string" && Object.hasOwn(clothes,value);
}

export const moments = ["Matin","Journée","Pluie","Soir"];
export function outfitAt(low:number, high:number, index:number, available:string[], rome=false) {
  const has=(id:Garment)=>available.includes(id);
  const wet=index===2, dinner=index===3;
  const temp=index===1 ? high : low;
  const top:Garment=rome||has("linen")?"linen":dinner || (has("shirt") && index===0)?"shirt":"tee";
  const legs:Garment=(dinner&&!rome&&!has("dress"))||has("trousers")?"trousers":(rome||has("skirt"))&&!wet?"skirt":high>=26 && index===1?"shorts":"jeans";
  const shoes:Garment=(rome||has("sandals"))&&!wet?"sandals":has("boots")?"boots":"sneakers";
  const items:Garment[]=dinner && (rome||has("dress"))?["dress","silk"]:[top,legs];
  if(temp<15) items.push(has("hoodie")?"hoodie":"knit");
  if(wet) items.push("raincoat");
  else if(temp<8) items.push("wool-coat");
  else if(temp>=15 && temp<20) items.push("overshirt");
  if(index===1 && high>=26)items.push("sunhat");
  if(rome && index===0)items.push("basket");
  items.push(shoes);
  const pose=wet?4:temp<8?3:temp<15?2:temp<20?5:temp<26?1:0;
  return {items,pose,temp};
}

// Only approved clothing names are accepted. Never forward a user prompt, filename or URL.
export function fittingPrompt(ids:unknown[],refs:string[]) {
  if(ids.length<2 || ids.length>7 || !ids.every(isGarment) || new Set(ids).size!==ids.length)return null;
  if(!ids.includes("dress") && (!ids.some(i=>["tee","shirt","linen"].includes(i)) ||
      !ids.some(i=>["trousers","jeans","shorts","skirt"].includes(i))))return null;
  if(refs.length>3 || refs.some(r=>!isGarment(r)||!ids.includes(r)))return null;
  const details=refs.map((id,i)=>"Use image "+(i+1)+" as the clothing reference for the "+clothes[id as Garment]+". Copy its exact color, pattern, material and cut instead of the default.").join(" ");
  return "Make a realistic full length travel fashion photograph. Edit only the clothing of the single fully dressed adult in image 0. Keep their face, hair, body shape, pose, skin tone, setting, crop and natural light unchanged. Dress them fully in "+ids.map(id=>clothes[id]).join(", ")+". "+details+" Keep all clothes opaque and modest. No other people, text, inset pictures, labels or collage.";
}

// Only four whole numbers can reach the instruction. Never interpolate a form field.
export function measuredPrompt(ids:unknown[],refs:string[],values:unknown) {
  if(typeof values!=="string"||!/^\d{2,3}(,\d{2,3}){3}$/.test(values))return null;
  const size=validateSize(values.split(",").map(Number));
  const prompt=fittingPrompt(ids,refs);
  if(!size||!prompt)return null;
  return prompt+" For garment drape use these confirmed body measurements in cm: stature "+size.height+
    ", chest circumference "+size.chest+", waist circumference "+size.waist+", hip circumference "+size.hips+
    ". Fit the garments to the existing body in image 0, without reshaping it or altering the person's identity. Preserve the original background, head, hands and visible skin. Do not depict a size chart or numbers.";
}
