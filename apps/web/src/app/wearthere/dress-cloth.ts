import type {Mesh} from "./dress-mesh";

// Particle positions and collision radii use cm. Mass is areal density in kg/m².
// The presets describe illustrative fabrics, not laboratory measurements.
export const fabrics={
  silk:{name:"Soie",mass:.085,flex:.24,damping:.972},
  linen:{name:"Lin",mass:.175,flex:.47,damping:.963},
  cotton:{name:"Coton",mass:.235,flex:.58,damping:.958},
  shell:{name:"Toile déperlante",mass:.19,flex:.68,damping:.954},
  wool:{name:"Laine",mass:.44,flex:.82,damping:.94},
  denim:{name:"Denim",mass:.38,flex:.88,damping:.934},
};
export type Textile=keyof typeof fabrics;
export type Material=Textile|"auto";
export type ClothKind="skirt"|"jacket"|"trousers"|"sleeve"|"shirt"|"scarf";
export type Sheet={start:number;end:number;columns:number;rows:number;wrap:boolean;kind:ClothKind;fabric:Textile};
export function fabricOf(id:string):Textile{
  if(["dress","silk"].includes(id))return "silk";
  if(["linen","skirt","shorts"].includes(id))return "linen";
  if(["wool-coat","knit"].includes(id))return "wool";
  return id==="raincoat"?"shell":id==="jeans"?"denim":"cotton";
}
export function outerFabric(items:string[]){
  return fabricOf(["raincoat","wool-coat","overshirt","dress","skirt","hoodie","knit","shirt","linen","tee"].find(x=>items.includes(x))||"tee");
}
const {sin,cos,min,max,sqrt,floor}=Math;
const clamp=(a:number,l:number,h:number)=>min(h,max(l,a));
const step=1/60;

function particleGrid(mesh:Mesh,s:Sheet,material:Material){
  const v=mesh.vertices;
  const {start,end,columns,rows,wrap,kind}=s;
  const cloth=fabrics[material==="auto"?s.fabric:material];
  const skirt=kind==="skirt",coat=kind==="jacket",scarf=kind==="scarf",pants=kind==="trousers",blouse=kind==="shirt";
  const hull=skirt?mesh.legs:undefined;
  const nx=skirt?32:coat?25:scarf?5:12,ny=skirt?10:coat?12:scarf?7:8;
  const size=nx*ny;
  const rest=new Float32Array(size*3),weight=new Float32Array(size);
  const base=v.slice(start*10,end*10);
  const free=skirt?17:coat?8:scarf?7:pants?.82:blouse?.9:.48;
  const order=(x:number,y:number)=>y*nx+(x+nx)%nx;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const i=order(x,y),j=10*(Math.round((rows-1)*y/(ny-1))*columns+Math.round((columns-Number(!wrap))*x/(nx-Number(!wrap))));
    rest.set(base.subarray(j,j+3),3*i);
    const h=base[j+1];
    const looseness=skirt?(92-h)/45:coat?(113-h)/(114-base[1]):scarf?(142-h)/19:pants?(80-h)/50:blouse?min(h-104,138-h)/12:(135-h)/36;
    weight[i]=clamp(looseness,0,1);
  }
  const pos=rest.slice(),prior=rest.slice();
  const links:number[]=[];
  // Distance constraints along warp, weft, shear diagonals and second neighbours.
  function link(a:number,b:number,k:number){
    const sum=weight[a]+weight[b];
    if(!sum)return;
    const i=3*a,j=3*b;
    const d=Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2]);
    links.push(i,j,d,k*weight[a]/sum,k*weight[b]/sum);
  }
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
    const a=order(x,y);
    if(wrap||x+1<nx)link(a,order(x+1,y),.86);
    if(y+1<ny){
      link(a,order(x,y+1),.98);
      if(wrap||x+1<nx){
        link(a,order(x+1,y+1),.42);
        link(order(x+1,y),order(x,y+1),.42);
      }
    }
    if(y+2<ny)link(a,order(x,y+2),.49*cloth.flex);
    if(wrap||x+2<nx)link(a,order(x+2,y),.53*cloth.flex);
  }
  const constraints=new Float32Array(links);
  const count=columns*rows;
  // Bind the dense folds and trim to the solver grid once, in material space.
  const binds=new Float32Array((end-start)*6);
  for(let i=0;i<end-start;i++){
    let u=(i%columns)*(nx-Number(!wrap))/(columns-Number(!wrap)),w=floor(i/columns)*(ny-1)/(rows-1);
    if(i>=count){
      let best=Infinity,index=0;
      for(let a=0;a<size;a++){
        const d=(base[i*10]-rest[a*3])**2+(base[i*10+1]-rest[a*3+1])**2+(base[i*10+2]-rest[a*3+2])**2;
        if(d<best){best=d;index=a;}
      }
      u=index%nx;w=floor(index/nx);
    }
    const l=floor(u),r=wrap?(l+1)%nx:min(nx-1,l+1),a=floor(w),b=min(ny-1,a+1);
    binds.set([3*order(l,a),3*order(r,a),3*order(l,b),3*order(r,b),u-l,w-a],i*6);
  }
  function advance(t:number,air:number,spin:number){
    for(let i=0;i<size;i++){
      const a=weight[i];
      if(!a)continue;
      const j=3*i,x=pos[j],y=pos[j+1],z=pos[j+2];
      const gust=air*(.77+.36*sin(t*3.2+y*.064)+.17*cos(t*5+x*.34+z*.16));
      // Dynamic air pressure, with a damped restoring force for tailored seams.
      const force=clamp(100*.5*1.2*.079*gust*gust/cloth.mass,0,1050)*a;
      const pull=(9+cloth.flex*24)/a;
      const wind=sin(t*3.8+z*.19+y*.1);
      const ax=force*(.8+.16*wind)-spin*rest[j+2]*a;
      const az=force*(.31*wind+.15*cos(t*6+x*.14))+spin*rest[j]*a;
      for(let k=0;k<3;k++){
        const o=j+k,p=pos[o],vel=(p-prior[o])*cloth.damping;
        const f=k===0?ax:k===1?-981*a+force*.23:az;
        pos[o]=p+vel+(f+(rest[o]-p)*pull)*step*step;
        prior[o]=p;
      }
    }
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<constraints.length;i+=5){
        const a=constraints[i],b=constraints[i+1];
        const x=pos[a]-pos[b],y=pos[a+1]-pos[b+1],z=pos[a+2]-pos[b+2];
        const diff=1-constraints[i+2]/max(.0001,sqrt(x*x+y*y+z*z));
        const l=diff*constraints[i+3],r=diff*constraints[i+4];
        pos[a]-=x*l;pos[a+1]-=y*l;pos[a+2]-=z*l;
        pos[b]+=x*r;pos[b+1]+=y*r;pos[b+2]+=z*r;
      }
      for(let i=0;i<size;i++){
        const a=weight[i];
        if(!a)continue;
        const j=3*i,x=rest[j],y=rest[j+1],z=rest[j+2];
        const dx=pos[j]-x,dy=pos[j+1]-y,dz=pos[j+2]-z;
        const q=min(1,free*a/max(.001,sqrt(dx*dx+dy*dy+dz*dz)));
        pos[j]=x+dx*q;pos[j+1]=y+dy*q;pos[j+2]=z+dz*q;
        if(skirt||coat){
          // Keep the panel outside the fitted hip envelope and both leg capsules.
          const radius=Math.hypot(x,z)||1;
          const inward=((pos[j]-x)*x+(pos[j+2]-z)*z)/radius;
          const clearance=(skirt?max(0,(86-y)*.225):max(.32,(95-y)*.066));
          if(inward < -clearance){
            pos[j]-=(clearance+inward)*x/radius;
            pos[j+2]-=(clearance+inward)*z/radius;
          }
          if(hull)hull.constrain(Math.round((i%nx)*hull.sectors/nx),pos,j);
          else if(y<76)for(const side of [-1,1]){
            const u=pos[j]-side*9,w=pos[j+2]-side*1.6;
            const d=Math.hypot(u,w)||.01;
            const limit=min(8.7,Math.hypot(x-side*9,z-side*1.6));
            if(d<limit){pos[j]+=u*(limit/d-1);pos[j+2]+=w*(limit/d-1);}
          }
        }else if(scarf)pos[j+2]=max(z,pos[j+2]);
      }
    }
  }
  function project(blend:number){
    for(let i=0;i<end-start;i++){
      const o=i*6,u=binds[o+4],w=binds[o+5];
      for(let c=0;c<3;c++){
        const a=binds[o]+c,b=binds[o+1]+c,d=binds[o+2]+c,e=binds[o+3]+c;
        const l=(pos[a]-rest[a])*(1-u)+(pos[b]-rest[b])*u;
        const r=(pos[d]-rest[d])*(1-u)+(pos[e]-rest[e])*u;
        v[(start+i)*10+c]=base[i*10+c]+blend*(l*(1-w)+r*w);
      }
      // Interpolating the displacement of coarse particles can otherwise
      // pull a deep fold through the leading knee between two constraints.
      if(hull&&i<count)hull.constrain(i%columns,v,(start+i)*10);
    }
    // Regenerate surface normals from the deformed lattice for both renderers.
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      const p=10*(start+columns*y+x);
      const a=x?p-10:wrap?p+10*(columns-1):p,b=x+1<columns?p+10:wrap?p-10*(columns-1):p;
      const d=y?p-10*columns:p,e=y+1<rows?p+10*columns:p;
      const x1=v[b]-v[a],y1=v[b+1]-v[a+1],z1=v[b+2]-v[a+2];
      const x2=v[e]-v[d],y2=v[e+1]-v[d+1],z2=v[e+2]-v[d+2];
      const i=y1*z2-z1*y2,j=z1*x2-x1*z2,k=x1*y2-y1*x2,r=1/(sqrt(i*i+j*j+k*k)||1);
      v[p+3]=i*r;v[p+4]=j*r;v[p+5]=k*r;
    }
  }
  return {advance,project,reset(){pos.set(rest);prior.set(rest);v.set(base,start*10);}};
}
export function clothSolver(mesh:Mesh,material:Material="auto"){
  const grids=mesh.sheets.map(s=>particleGrid(mesh,s,material));
  let t=0,remainder=0;
  return {
    tick(seconds:number,speed:number,acceleration:number,blend=1){
      remainder+=clamp(seconds,0,.1);
      if(remainder<step)return false;
      while(remainder>=step){
        t+=step;remainder-=step;
        for(const g of grids)g.advance(t,clamp(speed,0,8),clamp(acceleration,-18,18));
      }
      for(const g of grids)g.project(blend);
      return true;
    },
    reset(){t=0;remainder=0;for(const g of grids)g.reset();},
  };
}
