import {getRoute} from "@penta/tripcost";
import {cityFr} from "@/lib/cities-fr";
import {resourceCopy,type Copy} from "@/lib/search-copy";

export function searchCopy(path:string):Copy{
  const [from,,to,detail]=path.split("/").slice(2);
  if(!from)return {title:"Coût du trajet et heure de départ pour votre groupe | TripCost",description:"Fixez votre budget par personne et votre heure d’arrivée. Comparez les coûts et les heures limites de départ pour votre groupe."};
  const route=to&&getRoute(from,to);
  if(!route)return resourceCopy("tripcost",from);
  const title=cityFr(route.from.name)+" – "+cityFr(route.to.name);
  const sea=(route.from.country==="UK")!==(route.to.country==="UK");
  const distance=route.km.toLocaleString("fr-FR")+" km";
  const trip=title+" · "+distance+" par la route";
  if(detail&&(route.from.country==="FR"||route.to.country==="FR")&&!sea){
    return {title:title+" • Carburant et frais pour "+distance,
      description:trip+". Vérifiez les prix déclarés en station, fixez votre alerte au litre et partagez les frais entre les voyageurs."};
  }
  if(detail){
    if(sea)return {title:title+" • Voiture, traversée et frais partagés",description:trip+". Ajoutez le prix de la traversée et le temps à prévoir. Calculez le départ et le montant à demander à chacun."};
    return {title:title+" • "+(route.tolls_eur?"Péages et carburant sur ":"Budget voiture sur ")+distance,
      description:trip+". "+(route.tolls_eur?"Ajustez les péages, la consommation et le parking.":"Saisissez le prix du litre, votre consommation et le stationnement.")+" Calculez la part de chacun et l’heure de départ."};
  }
  if(sea)return {title:title+" • Train ou voiture avec traversée ?",description:trip+". Testez vos billets, le délai de traversée et votre heure d’arrivée pour comparer le coût et le départ de chaque option."};
  return {title:title+" • "+(route.km<250?"Train ou voiture pour arriver à l’heure ?":route.km>750?"Prix du voyage et départ au plus tard":"Train ou voiture selon votre budget ?"),
    description:trip+". "+(route.tolls_eur>0?"Comparez votre billet au coût de la voiture, péages compris.":"Comparez les durées de porte à porte et le coût par personne.")+" Fixez l’heure d’arrivée pour savoir quand partir."};
}
