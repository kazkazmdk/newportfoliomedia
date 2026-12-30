import {describe,expect,it} from "vitest";
import {outfitAt} from "./fitting-looks";
import {readLook} from "./kept-look";
describe("Tenue conservée",()=>{
  it("retrouve les choix de la cabine indépendamment des photos",()=>{
    for(const temp of [-4,10,19,32])for(const index of [0,1,2,3]){
      const {items}=outfitAt(temp,temp+4,index,["dress","boots"],false);
      expect(readLook([index,"",...items].join(","))?.items).toEqual(items);
    }
    expect(readLook("3,2027-07-14,dress,silk,sandals","2027-07-13","2027-07-17")?.day).toBe("2027-07-14");
  });
  it("ignore les saisies étrangères à la tenue et les dates hors séjour",()=>{
    for(const bad of ["3,2027-07-18,dress,sandals","0,,tee,tee,jeans,boots","3,,chest=82,dress,sandals",
      "3,,dress,jeans,boots","0,,shirt,boots","5,,dress,sandals","1,,dress,sandals,https://example.test/"]){
      expect(readLook(bad,"2027-07-13","2027-07-17")).toBeUndefined();
    }
  });
});
