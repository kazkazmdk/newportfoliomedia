import {DESTINATIONS,resolveWearPeriod} from "@penta/wearthere";
import {resourceCopy,type Copy} from "@/lib/search-copy";
import {cityName,periodName} from "./travel-names";

export function searchCopy(path:string):Copy{
  const [city,period,page]=path.split("/").slice(2);
  if(!city)return {title:"Essayez vos tenues en 3D et préparez votre valise | WearThere",description:"Choisissez la ville et vos dates. Préparez une tenue par jour, essayez-la sur votre silhouette et vérifiez le poids du bagage."};
  if(city==="trip")return {title:"Mon voyage • Dressing personnel et valise cabine | WearThere",description:"Modifiez les quantités, ajoutez vos tenues et comparez la taille et le poids du sac avec les limites de votre compagnie."};
  const d=DESTINATIONS.find(item=>item.slug===city);
  if(!d)return resourceCopy("wearthere",city);
  const label=cityName(d);
  if(!period)return {title:label+" • Comment vous habiller selon le mois ?",description:"Choisissez le mois de votre séjour à "+label+". Consultez les températures habituelles et préparez des tenues adaptées à vos journées."};
  const when=label+" · "+periodName(period).toLowerCase();
  const weather=resolveWearPeriod(d,period)?.climate;
  const climate=weather?" · "+weather.tmin_c+" à "+weather.tmax_c+" °C en moyenne":"";
  const layer=weather&&weather.tmin_c<6?"Tenues contre le froid à essayer en 3D":weather&&weather.tmax_c>=28?"Tenues légères à essayer en 3D":weather&&weather.rain_days>=9?"Tenues de pluie à essayer en 3D":"Essayez vos tenues de voyage en 3D";
  if(page==="packing")return {title:when+" • Valise cabine, que retirer du sac ?",description:when+climate+". Indiquez le poids autorisé. Voyez quelle paire porter, quels doublons retirer et combien de grammes vous gagnez."};
  return {title:when+" • "+layer,description:when+climate+". Reprenez les pièces de votre dressing, essayez vos tenues en 3D et transférez votre sélection dans la valise."};
}
