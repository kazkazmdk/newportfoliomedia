import { MONTHS,type Destination } from "@penta/wearthere";
import { cityFr } from "@/lib/cities-fr";
const periods: Record<string,string> = {winter:"Hiver",spring:"Printemps",summer:"Été",autumn:"Automne",dry:"Saison sèche",wet:"Saison humide",hot:"Saison chaude",mild:"Saison douce","year-round":"Toute l’année"};
const formatter = new Intl.DateTimeFormat("fr-FR",{month:"long",timeZone:"UTC"});
const cities: Record<string,string> = {london:"Londres",lisbon:"Lisbonne",barcelona:"Barcelone",seoul:"Séoul",dubai:"Dubaï",athens:"Athènes",vienna:"Vienne",florence:"Florence",munich:"Munich",brussels:"Bruxelles",copenhagen:"Copenhague",venice:"Venise",naples:"Naples",cairo:"Le Caire"};
export function cityName(d:Destination){ return cities[d.slug] ?? cityFr(d.city); }
export function periodName(slug:string){
  const month = MONTHS.indexOf(slug);
  return month >= 0 ? formatter.format(Date.UTC(2027,month,1)) : periods[slug] ?? slug;
}
