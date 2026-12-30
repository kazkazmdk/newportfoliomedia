import {powerChain,type DeviceProfile,type ChargerProfile,type CableProfile} from "@penta/chargematch";

type Setup={device:DeviceProfile;cable:CableProfile};
export function twoPorts(charger:ChargerProfile,first:Setup,second:Setup,preferred:string) {
  function simulate({device,cable}:Setup,id:string,used:string[]){
    const watts=powerChain({device,cable,charger,selectedPort:id,usedPorts:used}).watts;
    return {id,watts,ok:device.connector==="USB-C"&&watts>0&&watts>=device.min_watts};
  }
  const slots=charger.ports.filter(p=>!/^a/i.test(p.id)).map(p=>p.id);
  const individual=(setup:Setup)=>slots.map(id=>simulate(setup,id,[id]))
    .filter(x=>x.ok).sort((a,b)=>b.watts-a.watts)[0];
  const tested=charger.allocations.filter(a=>a.ports.length===2&&a.ports.every(id=>slots.includes(id)))
    .flatMap(a=>a.ports.map((id,i)=>{
      const one=simulate(first,id,a.ports);
      const two=simulate(second,a.ports[1-i],a.ports);
      return {one,two,ok:one.ok&&two.ok,total:one.watts+two.watts};
    })).sort((a,b)=>Number(b.ok)-Number(a.ok)||b.total-a.total||Number(b.one.id===preferred)-Number(a.one.id===preferred));
  const best=tested.find(x=>x.ok);
  const swapped=best?tested.find(x=>x.one.id===best.two.id&&x.two.id===best.one.id):undefined;
  return {best,swapped,tested,alone:[individual(first),individual(second)],slots:slots.length};
}
