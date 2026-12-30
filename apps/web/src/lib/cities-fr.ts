const french: Record<string,string> = {
  London:"Londres", Barcelona:"Barcelone", Brussels:"Bruxelles", Lisbon:"Lisbonne", Edinburgh:"Édimbourg",
  Frankfurt:"Francfort", Hamburg:"Hambourg", Dusseldorf:"Düsseldorf", Dresden:"Dresde", Hanover:"Hanovre",
  Valencia:"Valence", Seville:"Séville", Zaragoza:"Saragosse", Venice:"Venise", Bologna:"Bologne", Genoa:"Gênes",
  "The Hague":"La Haye", Antwerp:"Anvers", Geneva:"Genève", Basel:"Bâle", Vienna:"Vienne", Salzburg:"Salzbourg",
  Warsaw:"Varsovie", Krakow:"Cracovie", Gothenburg:"Göteborg", Copenhagen:"Copenhague", Athens:"Athènes",
  Singapore:"Singapour", Dubai:"Dubaï", Reykjavik:"Reykjavík", "Mexico City":"Mexico", "Seoul":"Séoul",
  "New Orleans":"La Nouvelle-Orléans", "Cape Town":"Le Cap", "Beijing":"Pékin", "Cairo":"Le Caire",
  "Ho Chi Minh City":"Hô Chi Minh-Ville", "Kyiv":"Kyiv", "Montreal":"Montréal", "Florence":"Florence",
};
export const cityFr = (name:string) => Object.hasOwn(french,name) ? french[name] : name;
