import {describe,expect,it} from "vitest";
import {searchCopy as charge} from "../app/chargematch/search";
import {searchCopy as fix} from "../app/fixcode/search";
import {searchCopy as auto} from "../app/autospec/search";
import {searchCopy as wear} from "../app/wearthere/search";
import {searchCopy as trip} from "../app/tripcost/search";

describe("Titres publics par usage",()=>{
  it("fait primer les consignes de sécurité",()=>{
    expect(fix("/fixcode/bosch/dishwasher/e15-error").title).toContain("Mise en sécurité");
    expect(charge("/chargematch/mac-mini-m4/with/apple-20w").title).toContain("secteur");
    expect(auto("/autospec/tesla/model-3/highland/rwd/oil").title).toContain("Pas de vidange");
  });
  it("distingue la ville, le mois, la version et l’étape du parcours",()=>{
    expect(wear("/wearthere/london/january/packing").title).toContain("Londres · janvier");
    expect(wear("/wearthere/london/january/what-to-wear").title).toContain("3D");
    expect(auto("/autospec/peugeot/208/p21/1-2-puretech/tyres").title).toContain("PureTech");
    expect(trip("/tripcost/paris/to/lyon/driving-cost").title).not.toEqual(trip("/tripcost/paris/to/lyon").title);
  });
});
