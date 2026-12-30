// Indicative A6 waypoints, shared with the illustrated Paris–Lyon guide. Progress is time-based.
const corridor=[[2.3522,48.8566],[2.333,48.815],[2.347,48.773],[2.333,48.696],[2.41,48.65],[2.45,48.61],[2.5,48.545],[2.55,48.465],[2.59,48.405],[2.67,48.308],[2.672,48.242],[2.71,48.195],[2.806,48.135],[2.89,48.091],[3.065,48.054],[3.145,48.036],[3.28,47.954],[3.374,47.906],[3.49,47.87],[3.598,47.85],[3.681,47.797],[3.703,47.722],[3.831,47.64],[3.95,47.56],[4.03,47.531],[4.189,47.502],[4.302,47.459],[4.338,47.377],[4.4,47.31],[4.57,47.26],[4.655,47.151],[4.721,47.07],[4.86,47.015],[4.87,46.918],[4.82,46.842],[4.815,46.776],[4.852,46.69],[4.902,46.569],[4.896,46.469],[4.837,46.384],[4.814,46.29],[4.754,46.20],[4.747,46.104],[4.741,46.012],[4.704,45.929],[4.761,45.862],[4.79,45.817],[4.8357,45.764]];
const points=corridor.map(([lon,lat])=>[68+(lon-2.3522)*69,32+(48.8566-lat)*100]);
const distances=[0];
for(let i=1;i<points.length;i++){
  distances.push(distances[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
}
const route=points.map(p=>p.join(",")).join(" ");
const cities=[["Paris",0],["Auxerre",19],["Beaune",32],["Mâcon",40],["Lyon",47]] as const;
export function A6({progress,reverse,round,km}:{progress:number;reverse:boolean;round:boolean;km:number}){
  const returnLeg=round && progress>.5;
  const fraction=round ? 1-Math.abs(2*progress-1) : progress;
  const north=reverse!==returnLeg, ratio=reverse?1-fraction:fraction;
  const distance=distances[distances.length-1]*ratio;
  const j=Math.max(1,distances.findIndex(d=>d>=distance));
  const [x,y]=points[j-1], dx=points[j][0]-x, dy=points[j][1]-y;
  const t=(distance-distances[j-1])/(distances[j]-distances[j-1]);
  const position=(index:number)=>points[Math.min(index,points.length-1)];
  return <div className="tc-a6">
    <svg viewBox="0 0 360 380" role="img" aria-label="Tracé schématique de l’autoroute A6 entre Paris et Lyon">
      <rect width="360" height="380" fill="#e1e9cf"/>
      <path fill="#c7dfbd" d="M25 0L72 18 42 46 12 38 0 78V0M340 0H224l46 40-35 22 17 42 68 13 40-17V13M0 180L38 218 30 242 104 233 83 293 67 310 25 299 0 352M360 261L299 230 290 278 311 308 282 325 360 365M110 197L155 160 193 174 180 215 147 232Z"/>
      <path stroke="#8ac4d5" strokeWidth="5" fill="none" d="M0 8Q28 52 68 32T156 54Q165 88 221 98M330 106Q247 146 253 201T240 261Q221 300 240 341L228 380"/>
      <path fill="none" stroke="#fffdf2" strokeWidth="3" d="M115 0L68 32 0 124M0 170L109 98 206 57 360 39M319 0L156 150 102 223 0 263M360 272L262 232 237 217 90 253 0 376M193 380L240 341 360 171M0 8L125 109 268 153 360 134M25 380L104 291 240 341 360 332M63 0L68 32 48 170 95 264 114 380"/>
      <polyline points={route} fill="none" stroke="white" strokeLinejoin="round" strokeWidth="13"/>
      <polyline points={route} fill="none" stroke="#07554d" strokeLinejoin="round" strokeWidth="8"/>
      <polyline points={route} fill="none" stroke="#ed5413" strokeLinejoin="round" strokeWidth="8" pathLength="1" strokeDasharray={north?"0 "+ratio+" 1 0":ratio+" 1"}/>
      <g fontSize="19" fontWeight="bold" fill="#003d37">
        {cities.map(([town,i])=>{
          const [px,py]=position(i);
          const right=i<32;
          return <g key={town}><circle cx={px} cy={py} r="6" fill="white" stroke="#003d37" strokeWidth="3"/>
            <text x={px+(right?20:-20)} y={py+5} textAnchor={right?"start":"end"} stroke="#e1e9cf" strokeWidth="5" paintOrder="stroke">{town}</text></g>;
        })}
        <rect x="69" y="185" width="46" height="30" fill="#b02e16" rx="6"/><text x="92" y="207" textAnchor="middle" fill="#fff">A6</text>
      </g>
      <g transform={`translate(${x+dx*t} ${y+dy*t}) rotate(${Math.atan2(dy,dx)*180/Math.PI+(north?-90:90)})`}>
        <circle r="19" fill="#003d37" stroke="#fff" strokeWidth="3"/><path d="M0-13 11 11 0 5-11 11Z" fill="#ffb365"/>
      </g>
    </svg>
    <div><b>{Math.round(km*(round?2:1)*(1-progress))} km</b> restants en voiture{round && (returnLeg?" · Retour":" · Aller")}</div>
  </div>;
}
