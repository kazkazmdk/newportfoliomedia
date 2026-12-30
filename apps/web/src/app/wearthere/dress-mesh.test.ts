import {describe,it,expect} from "vitest";
import {dressMesh,standard,initialStyle,dyes,type Shape} from "./dress-mesh";
import {clothColor,depthFromFront,inferGuides,markerWidth,ranges} from "./dress-photo";
import {clothes} from "./fitting-looks";

function portrait(dim=false,profile=false) {
  const img=new Uint8ClampedArray(480*320*4).fill(230);
  for(let y=21;y<=459;y++){
    const half=y<86?18:profile?31:y<152?57:y<220?47:y<284?55:33;
    for(let x=160-half;x<=160+half;x++)img.fill(dim?216:70,(y*320+x)*4,(y*320+x)*4+3);
  }
  return img;
}
describe("WearThere · cabine 3D",()=>{
  it("reconnaît un contour sur fond uniforme et laisse les autres axes indépendants",()=>{
    for(const dim of [true,false]){
      const f=inferGuides(portrait(dim),false);
      expect(f.detected).toBe(true);
      expect(f.feet-f.top).toBeGreaterThan(425);
      expect(f.values.waist).toBeLessThan(f.values.shoulders);
      expect(f.values.waistSide).toBe(standard.waistSide);
      const s=inferGuides(portrait(dim,true),true);
      expect(s.detected).toBe(true);
      expect(s.values.shoulders).toBe(standard.shoulders);
      expect(s.values.waistSide).toBeGreaterThan(21);
    }
  });
  it("ignore les marges ajoutées de chaque côté d’une photo verticale",()=>{
    const pixels=portrait();
    for(let y=0;y<480;y++)for(let x=0;x<320;x++)if(x<78||x>=242)pixels.fill(35,4*(320*y+x),4*(320*y+x+1));
    expect(inferGuides(pixels,false,78).detected).toBe(true);
  });
  it("préfère des repères manuels à un faux contour",()=>{
    const blank=new Uint8ClampedArray(480*320*4).fill(128);
    expect(inferGuides(blank,false).detected).toBe(false);
    expect(inferGuides(blank,true).values).toEqual(standard);
    expect(markerWidth("waist",0,250,460)).toBe(ranges.waist[1]);
    expect(markerWidth("hips",50,50,400)).toBe(ranges.hips[0]);
    expect(depthFromFront({...standard,waist:36}).waistSide).toBeGreaterThan(standard.waistSide);
  });
  it("échantillonne la teinte centrale du vêtement",()=>{
    const img=new Uint8ClampedArray(48*48*4);
    for(let i=14;i<34;i++)for(let j=14;j<34;j++)img.set([15,64,217,255],4*(48*i+j));
    expect(clothColor(img)).toBe("#0f40d9");
    expect(Object.keys(dyes).sort()).toEqual(Object.keys(clothes).sort());
  });
  it("produit des triangles valides aux bornes des six réglages",()=>{
    const looks=["linen skirt basket sandals","dress silk sandals","tee shorts sunhat sneakers",
      "shirt jeans knit wool-coat boots","tee trousers raincoat hoodie sneakers","shirt jeans overshirt boots"];
    for(const bound of [0,1]){
      const shape=Object.fromEntries(Object.entries(ranges).map(([field,r])=>[field,r[bound]])) as Shape;
      for(const outfit of looks){
        const {vertices,indices}=dressMesh(outfit.split(" "),shape,initialStyle);
        expect(vertices.length%10).toBe(0);
        expect(vertices.every(Number.isFinite)).toBe(true);
        expect(indices.length%3).toBe(0);
        expect(indices.length).toBeGreaterThan(9000);
        expect(indices.every(i=>i<vertices.length/10)).toBe(true);
      }
    }
  });
  it("adapte en volume les vêtements aux épaules et au profil",()=>{
    const make=(shape:Shape)=>dressMesh(["dress","sandals"],shape,initialStyle).vertices;
    const base=make(standard);
    const wide=make({...standard,shoulders:50});
    const deep=make({...standard,chestSide:31});
    const cloth=(j:number)=>base[j-j%10+9]===1;
    expect(base.some((value,j)=>j%10===0 && cloth(j) && Math.abs(value-wide[j])>1)).toBe(true);
    expect(base.some((value,j)=>j%10===2 && cloth(j) && Math.abs(value-deep[j])>1)).toBe(true);
  });
});
