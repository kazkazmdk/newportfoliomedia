export const units = {bar:100,psi:6.894757293168,kPa:1};
export type PressureUnit=keyof typeof units;
export function convertPressure(value:string,unit:PressureUnit) {
  const reading=value.trim().replace(",",".");
  if(!/^\d{1,5}(\.\d{1,3})?$/.test(reading))return null;
  const kPa=Number(reading)*units[unit];
  if(kPa<=0 || kPa>1000)return null;
  return {bar:kPa/100,psi:kPa/units.psi,kPa};
}
