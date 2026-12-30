import {describe,it,expect} from "vitest";
import {CHARGERS,DEVICES} from "@penta/chargematch";
import {budgetParams} from "../app/tripcost/components/budget";
import {clockMinutes,leaveBy,localShift,schedule} from "../app/tripcost/components/deadline";
import {maintenanceDate,eventFile} from "../app/autospec/calendar";
import {twoPorts} from "../app/chargematch/two-ports";
import {baseline,testCable} from "../app/chargematch/cables";
import {lighten} from "../app/wearthere/lighten";
import {compareQuote} from "../app/fixcode/quote";

describe("Décisions à partir des données du visiteur",()=>{
  it("compare les frais TTC sans facturer deux fois la visite",()=>{
    expect(compareQuote("170,15","50","205","yes")?.gap).toBe(8485);
    expect(compareQuote("170,15","50","205","no")?.gap).toBe(3485);
    expect(compareQuote("170,15","50","205","")).toBeNull();
    expect(compareQuote("100","","0","yes")).toBeNull();
    expect(compareQuote("-10","5","15","no")).toBeNull();
  });
  it("calcule le passage au mois suivant et les années bissextiles",()=>{
    expect(maintenanceDate("2024-02-29","2025-01-02",10,10,12,10000)?.date).toBe("2025-02-28");
    expect(maintenanceDate("2025-01-31","2025-02-01",10,15,1,100)?.calendar).toBe("2025-02-28");
    expect(maintenanceDate("2024-02-31","2025-01-01",0,10,3,2000)).toBeNull();
    expect(maintenanceDate("2024-01-01","2024-01-04",10,5,12,800)).toBeNull();
  });
  it("prend la première limite, sans extrapoler sur trois jours",()=>{
    const s=maintenanceDate("2025-01-01","2025-01-31",1000,2000,12,3000)!;
    expect(s.date).toBe("2025-04-01");
    expect(s.reminder).toBe("2025-03-18");
    expect(maintenanceDate("2025-01-01","2025-01-04",1000,2000,12,3000)?.projection).toBe(false);
    expect(maintenanceDate("2025-01-01","2025-01-04",1000,4000,12,3000)?.reached).toBe(true);
  });
  it("génère un événement local sur la bonne journée",()=>{
    const out=eventFile("2025-03-18","Révision Électrique".repeat(12),"test, note\nchamp",new Date("2025-01-31T12:05:00Z"),"x");
    expect(out).toContain("DTSTART;VALUE=DATE:20250318\r\n");
    expect(out.split("\r\n").every(row=>new TextEncoder().encode(row).length<=75)).toBe(true);
    expect(out).toContain("DESCRIPTION:test\\, note champ");
  });
  it("retire les doublons en conservant une pièce et la paire portée",()=>{
    const list=[{id:"boots",weight_kg:.9},{id:"sneakers",weight_kg:.7},{id:"tee",weight_kg:.18}];
    const plan=lighten(list,id=>id==="tee"?2:1,"sneakers",500);
    expect(plan).toEqual({wear:"boots",gain:380,drop:{tee:1},remaining:120});
    expect(lighten(list,()=>1,"",0).gain).toBe(0);
  });
  it("essaie les deux câbles, sans inventer de port supplémentaire",()=>{
    const first={device:DEVICES.find(x=>x.slug==="iphone-16")!,cable:baseline};
    const second={device:DEVICES.find(x=>x.slug==="macbook-air-13-m3")!,cable:testCable};
    const a=twoPorts(CHARGERS.find(x=>x.slug==="anker-100w-2c")!,first,second,"c1");
    expect(a.best?.one.id).toBe("c2");
    expect(a.best?.two.id).toBe("c1");
    expect(a.swapped?.two.id).toBe("c2");
    const b=twoPorts(CHARGERS.find(x=>x.slug==="apple-70w")!,first,second,"c1");
    expect(b.best).toBeUndefined();
    expect(b.alone.every(x=>!!x)).toBe(true);
  });
  it("passe à la veille et tient compte du décalage entre les villes",()=>{
    expect(leaveBy(120,180,localShift("UK","FR"),15).label).toBe("21 h 45 la veille");
    expect(leaveBy(720,180,localShift("FR","UK"),15).label).toBe("09 h 45");
    expect(clockMinutes("24:00")).toBeNull();
    expect(budgetParams(new URLSearchParams("arrive=12:45&startAt=99:00&margin=-1")).toString()).toBe("arrive=12%3A45");
  });
  it("écarte les coûts incomplets, les départs trop tôt et les dépassements au centime",()=>{
    const rows=[{total:9,minutes:60,missing:true},{total:15,minutes:200,missing:false},
      {total:20.01,minutes:60,missing:false},{total:20,minutes:90,missing:false}];
    expect(schedule(rows,2,1000,720,615,0,15).choice?.quote).toBe(rows[3]);
    expect(schedule(rows,2,1000,720,616,0,15).choice).toBeUndefined();
  });
});
