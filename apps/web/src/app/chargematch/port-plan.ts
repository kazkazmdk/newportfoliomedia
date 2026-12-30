import {powerChain, type DeviceProfile, type ChargerProfile, type CableProfile} from "@penta/chargematch";

type Plug = {device:DeviceProfile;port:string;watts:number};
export function planPorts(devices:DeviceProfile[],charger:ChargerProfile,cable:CableProfile) {
  const candidates = devices.filter(d=>d.connector==="USB-C");
  const sockets = charger.ports.filter(p=>!/^a/i.test(p.id)).map(p=>p.id);
  const combinations = [...sockets.map(id=>[id]), ...charger.allocations.filter(a=>
    a.ports.length>1 && a.ports.length<=candidates.length && a.ports.every(id=>sockets.includes(id))
  ).map(a=>a.ports)];
  let best:Plug[]=[];
  const power=(plan:Plug[])=>plan.reduce((sum,p)=>sum+p.watts,0);
  // Keep the strongest complete assignment for each subset of occupied ports.
  for(const ports of combinations){
    const plans = new Map<number,Plug[]>([[0,[]]]);
    for(const device of candidates){
      const possible = ports.map(port=>({port,device,watts:powerChain({device,charger,cable,usedPorts:ports,selectedPort:port}).watts}));
      for(const [mask,previous] of Array.from(plans)) {
        possible.forEach((plug,i)=>{
          const flag = 1<<i;
          if ((mask & flag) || plug.watts < device.min_watts || !plug.watts) return;
          const next=[...previous,plug];
          const prior=plans.get(mask|flag);
          if(!prior || power(prior)<power(next)) plans.set(mask|flag,next);
        });
      }
    }
    const full=plans.get((1<<ports.length)-1);
    if(full && (full.length>best.length || (full.length===best.length && power(full)>power(best)))) best=full;
  }
  return {charger,plugs:best,total:power(best),ports:sockets.length};
}
