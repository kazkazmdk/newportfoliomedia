export function hardwareName(name:string) {
  return name.replace(/(\d+)-inch/g,"$1 pouces")
    .replace("USB-C case","boîtier USB-C").replace("10th generation","10ᵉ génération")
    .replace(/(\d)W\b/g,"$1 W").replace("Dual USB-C","à deux ports USB-C")
    .replace("3C1A","3 USB-C et 1 USB-A").replace(/\b(\d)C\b/,"$1 ports USB-C")
    .replace(/\(([^()]+) class\)/,"(type $1)").replace(/ class$/," · modèle indicatif")
    .replace("USB-C to USB-C","USB-C vers USB-C");
}
