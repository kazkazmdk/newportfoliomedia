import { romePieces } from "./rome-pieces";

export const pieces: Record<string,[string,number]> = {
  sunhat:["Chapeau pliable",19],tee:["T-shirt",0],shirt:["Chemise Oxford",1],knit:["Pull en mérinos",2],hoodie:["Sweat à capuche",9],
  overshirt:["Surchemise",11],raincoat:["Veste imperméable",3],"wool-coat":["Manteau en laine",4],
  trousers:["Pantalon chino",10],jeans:["Jean",5],shorts:["Short",6],sneakers:["Baskets en cuir",7],boots:["Bottines",8],umbrella:["Parapluie pliant",12],
};
romePieces.forEach((piece,i) => { pieces[piece.id] = [piece.name,13+i]; });

export function art(id:string){
  const cell = pieces[id]?.[1] ?? -1;
  if (id === "sunhat") return <span aria-hidden="true" className="wt-piece-art" style={{background:"none"}}>
    <svg viewBox="0 0 100 100" width="100%" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g transform="rotate(-12 50 50)">
        <ellipse cx="50" cy="58" rx="46" ry="17" fill="#dbac69" stroke="#996236"/>
        <ellipse cx="50" cy="57" rx="43" ry="15" fill="#efd194" stroke="#b37c3a" strokeDasharray="1 2"/>
        <ellipse cx="50" cy="56" rx="38" ry="13" stroke="#ca9658" strokeWidth="5" strokeDasharray=".6 2"/>
        <path d="M25 54 31 30Q49 22 69 30L75 54Q53 68 25 54Z" fill="#edc485" stroke="#a46731"/>
        <ellipse cx="50" cy="30" rx="19" ry="5.6" fill="#ffe1aa" stroke="#c99757"/>
        <path d="M33 35q17 7 34 0M31 39q19 8 38 0M30 43q20 9 40 0" stroke="#c28e49" strokeDasharray="1 2"/>
        <path d="M27 46Q50 58 73 46L75 54Q50 68 25 54Z" fill="#81233e"/>
        <path d="m63 54-7-4 1 9 6-4 7 2-1-8Z" fill="#a63747" stroke="#641328"/>
      </g>
    </svg>
  </span>;
  if (cell >= 13) return <span aria-hidden="true" className="wt-piece-art" style={{
    backgroundImage:`url('/signatures/${cell<16?"clothes":"extras"}.webp')`, backgroundSize:"300% auto",
    backgroundPosition:`${(cell-13)%3*50}% center`,
  }}/>;
  if (cell >= 9) return <span aria-hidden="true" className="wt-piece-art" style={{
    backgroundImage:"url('/signatures/garde-plus.webp')", backgroundSize:"200% 200%",
    backgroundPosition:`${(cell-9)%2*100}% ${Math.floor((cell-9)/2)*100}%`,
  }}/>;
  return cell < 0 ? <span/> : <span aria-hidden="true" className="wt-piece-art" style={{backgroundPosition:`${cell%3*50}% ${Math.floor(cell/3)*50}%`}}/>;
}
