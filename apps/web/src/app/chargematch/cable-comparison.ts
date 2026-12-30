import {powerChain,type DeviceProfile,type ChargerProfile} from "@penta/chargematch";
import {options} from "./cables";

export function compareCables(device:DeviceProfile,charger:ChargerProfile,port:string,used:string[]) {
  if(device.connector!=="USB-C" || /^a/i.test(port)) return [];
  return options.filter(c=>c.slug!=="unmarked-usbc").sort((a,b)=>a.max_watts-b.max_watts).map(cable=>{
    const power=powerChain({device,charger,cable,usedPorts:used,selectedPort:port});
    return {cable,watts:power.watts};
  });
}
