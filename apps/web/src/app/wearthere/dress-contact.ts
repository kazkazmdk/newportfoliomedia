// Cross-sections of the posed legs. Each skirt column has a supporting plane
// at each centimetre of height. The planes include the space between the legs.
export function legHull(vertices:number[],rings:{start:number;end:number;columns:number}[],sectors:number,aspect:number){
  const maxY=90;
  const surface=new Float32Array((maxY+1)*sectors);
  const x=new Float32Array(sectors),z=new Float32Array(sectors);
  for(let i=0;i<sectors;i++){
    const a=2*Math.PI*i/sectors;
    const dx=Math.sin(a)*aspect,dz=Math.cos(a);
    const length=Math.hypot(dx,dz);
    x[i]=dx/length;
    z[i]=dz/length;
  }
  for(const {start,end,columns} of rings){
    for(let i=start;i<end-columns;i++){
      const a=i*10,b=(i+columns)*10;
      const lo=vertices[a+1],hi=vertices[b+1];
      for(let y=Math.max(0,Math.ceil(lo));y<=hi && y<=maxY;y++){
        const t=(y-lo)/(hi-lo||1);
        const px=vertices[a]*(1-t)+vertices[b]*t;
        const pz=vertices[a+2]*(1-t)+vertices[b+2]*t;
        const base=sectors*y;
        for(let c=0;c<sectors;c++){
          surface[base+c]=Math.max(surface[base+c],x[c]*px+z[c]*pz);
        }
      }
    }
  }
  function clearance(c:number,p:Float32Array|number[],offset:number){
    const y=Math.min(maxY,Math.max(0,p[offset+1]));
    const i=Math.floor(y),t=y-i;
    const radius=surface[i*sectors+c]*(1-t)+surface[Math.min(i+1,maxY)*sectors+c]*t;
    return x[c]*p[offset]+z[c]*p[offset+2]-radius;
  }
  function constrain(c:number,p:Float32Array|number[],offset:number){
    // Leave room for folds and the chord spanning two adjacent samples.
    const delta=1.18-clearance(c,p,offset);
    if(delta>0){
      p[offset]+=delta*x[c];
      p[offset+2]+=delta*z[c];
    }
  }
  return {sectors,clearance,constrain};
}
export type LegHull=ReturnType<typeof legHull>;
