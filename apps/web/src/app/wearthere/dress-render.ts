import {fabrics,type Material} from "./dress-cloth";
import {faceAxes,type Portrait} from "./dress-portrait";
import type {Mesh} from "./dress-mesh";

export type Viewer={
  update:(mesh:Mesh,face?:Portrait,material?:Material,atlas?:HTMLImageElement,studio?:HTMLImageElement,person?:HTMLCanvasElement)=>void;
  refit:(mesh:Mesh)=>void;
  draw:(angle:number,detail:boolean)=>void;
  destroy:()=>void;
};
const vertex=`#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 dye;
layout(location=3) in float kind;
layout(location=4) in vec3 woven;
layout(location=5) in vec4 mapping;
layout(location=6) in vec2 zone;
out vec4 chart;
out vec2 band;
out vec3 cloth;
uniform vec2 turn;
uniform vec2 scale;
uniform float middle;
uniform bool shadow;
out vec3 N, P, local, tint, lightPoint;
out float textureKind;
vec3 rotated(vec3 v){return vec3(turn.x*v.x+turn.y*v.z,v.y,turn.x*v.z-turn.y*v.x);}
void main(){
  vec3 p=rotated(position);
  P=p;
  N=rotated(normal);
  local=position;
  tint=dye;
  textureKind=kind;
  cloth=woven;
  chart=mapping;
  band=zone;
  vec3 l=normalize(vec3(-.72,.92,.79));
  vec3 right=normalize(cross(vec3(0,1,0),l));
  vec3 up=cross(l,right);
  vec3 rel=p-vec3(0,86,0);
  lightPoint=vec3(dot(rel,right)/85.,dot(rel,up)/109.,-dot(rel,l)/128.);
  vec2 projected=vec2(p.x,(p.y-middle)*.9968-p.z*.08);
  gl_Position=shadow ? vec4(lightPoint,1.):vec4(projected*scale,-(p.z+.08*(p.y-middle))/90.,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 N,P,local,tint,lightPoint;
in float textureKind;
uniform highp sampler2D shade;
uniform sampler2D portrait;
uniform sampler2D textile;
uniform sampler2D tailoring;
uniform bool hasStudio;
uniform bool automatic;
in vec4 chart;
in vec2 band;
in vec3 cloth;
uniform vec2 origin,across,down;
out vec4 pixel;
float shadowAt(float lambert){
  vec3 q=lightPoint*.5+.5;
  float bias=.0017+.00155*(1.-lambert);
  float sum=0.;
  for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++){
      float depth=texture(shade,q.xy+vec2(float(x),float(y))*1.55/1024.).r;
      sum+=smoothstep(.0,.00115,q.z-depth-bias);
    }
  }
  return sum/9.;
}
void main(){
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  vec3 l=normalize(vec3(-.72,.92,.79));
  float direct=max(0.,dot(n,l));
  float shadow=direct>.01 ? shadowAt(direct) : 1.;
  float fill=max(0.,dot(n,normalize(vec3(.84,.24,-.2))));
  float shine=max(0.,dot(normalize(l+vec3(0,.15,1)),n));
  float edge=pow(1.-clamp(abs(n.z),0.,1.),3.);
  float wrap=max(0.,(dot(n,l)+.35)/1.35);
  vec3 light=vec3(.648,.61,.59)+vec3(.4,.414,.433)*wrap*(1.-.55*shadow)+vec3(.14,.164,.18)*fill+.064*n.y;
  light*=.9+.1*smoothstep(0.,35.,P.y);
  float k=textureKind;
  float hash=fract(sin(dot(floor(local*12.),vec3(18.1,34.4,88.9)))*3141.13)-.5;
  float threads=sin(local.y*23.)*sin((local.x+local.z)*17.);
  if(k>.5 && k<1.5){
    light+=.027*hash+.006*threads+.043*edge*(1.-shadow*.6);
  }
  if(k>2.5 && k<3.5){
    float angle=atan(local.x,local.z+1.);
    float strands=angle*78.+local.y*.22+local.z*.66;
    light+=.085*sin(strands)+.082*hash+.07*cos(2.42*strands);
  }
  if(k>3.5 && k<4.5) light+=.066*sin(local.y*12.)+.052*sin((local.x+local.z)*9.)+.058*hash;
  if(k<.05){
    light+=.04*hash+.075*(1.-direct);
    light*=vec3(1.,.98,.96)-vec3(.03,.065,.09)*(1.-wrap);
    light*=1.-.215*exp(-abs(P.y-148.8)*.26);
  }
  float gloss=k>1.5 && k<2.5?.156:k>2.5 && k<3.5?.072:.009;
  vec3 color=tint*light+vec3(1.,.92,.84)*(gloss*pow(shine,24.)*(1.-shadow)+edge*.043);
  float group=band.y;
  bool calibrated=hasStudio && (group>.5 && group<4.5) && (group<1.5 || group>3.5 || automatic);
  if(cloth.z>.5 && !calibrated){
    float idx=floor(cloth.z-.5);
    vec2 grid=vec2(mod(idx,3.),floor(idx/3.));
    vec2 coord=1.-abs(mod(cloth.xy,2.)-1.);
    vec2 addr=(grid+.038+.924*coord)/vec2(3.,2.);
    float weave=dot(texture(textile,addr).rgb,vec3(.26,.64,.10));
    float grey=idx<.5?.661:idx<1.5?.594:idx<2.5?.698:idx<3.5?.328:idx<4.5?.385:.424;
    float glossiness=idx<.5?.26:idx<3.?.05:idx<4.?.15:.04;
    color*=clamp(1.+(weave-grey)*(idx<1.5?.94:.85),.62,1.36);
    color+=glossiness*pow(shine,14.)*weave*(1.-shadow);
  }
  if(calibrated){
    vec3 surface=mix(texture(tailoring,chart.xy/1254.).rgb,texture(tailoring,chart.zw/1254.).rgb,band.x);
    float lum=dot(surface,vec3(.26,.64,.1));

    if(group<1.5){
      float strand=clamp(lum/.18,.46,1.91);
      color=tint*strand*(.53+.54*light)+.027*edge+.013*hash;
    }else if(group<2.5){
      float value=clamp(lum/.81,.51,1.18);
      color=tint*value*(.49+.51*light)+.024*edge+.022*hash;
    }else if(group<3.5){
      float value=clamp(lum/.335,.42,1.58);
      color=tint*value*(.31+.69*light)+.019*edge+.01*hash;
    }else{
      float strength=smoothstep(80.,94.,local.y)+smoothstep(10.,17.,local.y)*(1.-smoothstep(33.,39.,local.y));
      float value=1.+clamp(lum-.616,-.19,.18)*strength*.76;
      color=tint*value*light+.014*hash+.02*edge;
    }
  }
  if(group>7.5){
    vec3 fabricColor=texture(portrait,chart.xy).rgb;
    color=fabricColor*(.24+.76*light)+.018*hash+.02*edge;
  }else if(group>6.5){
    vec3 front=texture(portrait,chart.xy*vec2(1.,.6666667)).rgb;
    vec3 side=texture(portrait,chart.zw*vec2(1.,.6666667)).rgb;
    vec3 projected=mix(front,side,band.x);
    vec3 toned=projected*(.76+.27*light);
    float rear=1.-smoothstep(-.92,-.55,local.z*.1);
    toned+=(.022*hash+.009*sin(local.x*8.+local.y*1.7))*rear;
    color=mix(tint*light,toned,smoothstep(145.5,150.5,local.y));
  }else if(k>4.5){
    vec3 point=chart.xyz;
    vec2 uv=origin+point.x*across+(157.98-point.y)*down;
    vec3 surface=texture(portrait,uv).rgb;
    float mask=smoothstep(.45,4.1,point.z)*(1.-smoothstep(5.36,6.81,abs(point.x)));
    mask*=smoothstep(148.34,149.83,point.y)*(1.-smoothstep(163.25,165.22,point.y));
    mask*=smoothstep(.0,.027,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
    color=mix(color,surface*(.61+.39*light)+.011*edge,mask);
  }
  pixel=vec4(color,1.);
}`;

function graphics(gl:WebGL2RenderingContext):Viewer{
  function shader(type:number,source:string){
    const sh=gl.createShader(type)!;
    gl.shaderSource(sh,source);
    gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||"shader");
    return sh;
  }
  function pipeline(source:string){
    const program=gl.createProgram()!;
    const v=shader(gl.VERTEX_SHADER,vertex),f=shader(gl.FRAGMENT_SHADER,source);
    gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);
    gl.deleteShader(v);gl.deleteShader(f);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("link");
    return program;
  }
  const main=pipeline(fragment);
  const depth=pipeline("#version 300 es\nprecision highp float;void main(){}");
  const book=gl.createTexture(),address=gl.createBuffer();
  let ready=false;
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D,book);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  gl.bindBuffer(gl.ARRAY_BUFFER,address);
  for(const i of [5,6]){
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===5?4:2,gl.FLOAT,false,24,i===5?0:16);
  }
  const fabric=gl.createTexture(),coords=gl.createBuffer();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,fabric);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  let loaded=false;
  gl.bindBuffer(gl.ARRAY_BUFFER,coords);
  gl.enableVertexAttribArray(4);
  gl.vertexAttribPointer(4,3,gl.FLOAT,false,12,0);
  const skin=gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D,skin);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  gl.activeTexture(gl.TEXTURE0);
  const map=gl.createTexture(),fbo=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,map);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1024,1024);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("depth");
  const vbo=gl.createBuffer(),ibo=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
  for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,i===3?1:3,gl.FLOAT,false,40,i*12);}
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  let length=0;
  return {
    update({vertices,indices,sheets,mapping},face,material="auto",atlas,studio,person){
      gl.useProgram(main);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D,book);
      gl.uniform1i(gl.getUniformLocation(main,"tailoring"),3);
      gl.uniform1i(gl.getUniformLocation(main,"automatic"),material==="auto"?1:0);
      if(studio&&!ready){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,studio);
        gl.generateMipmap(gl.TEXTURE_2D);
        ready=true;
      }
      gl.uniform1i(gl.getUniformLocation(main,"hasStudio"),ready?1:0);
      gl.bindBuffer(gl.ARRAY_BUFFER,address);
      gl.bufferData(gl.ARRAY_BUFFER,mapping,gl.STATIC_DRAW);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D,fabric);
      gl.uniform1i(gl.getUniformLocation(main,"textile"),2);
      if(atlas&&!loaded){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
        gl.generateMipmap(gl.TEXTURE_2D);
        loaded=true;
      }
      // Map in rest space so fabric grain follows the same vertices as the folds.
      const uv=new Float32Array(vertices.length/10*3);
      if(loaded)for(const panel of sheets){
        const type=material==="auto"?panel.fabric:material;
        const slot=1+Object.keys(fabrics).indexOf(type);
        const scale=type==="silk"?48:type==="linen"?39:32;
        for(let i=panel.start;i<panel.end;i++){
          const x=vertices[10*i],y=vertices[10*i+1],z=vertices[10*i+2];
          uv[3*i]=.54+(x+.34*z)/scale;
          uv[3*i+1]=.17+(.085*x-y+.18*z)/scale;
          uv[3*i+2]=slot;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,coords);
      gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,skin);
      gl.uniform1i(gl.getUniformLocation(main,"portrait"),1);
      if(person){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,person);
      }else if(face){
        const [u,v,ax,ay,bx,by]=faceAxes(face.marks);
        gl.uniform2f(gl.getUniformLocation(main,"origin"),u,v);
        gl.uniform2f(gl.getUniformLocation(main,"across"),ax,ay);
        gl.uniform2f(gl.getUniformLocation(main,"down"),bx,by);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,face.photo);
      }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.activeTexture(gl.TEXTURE0);
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      length=indices.length;
    },
    refit({vertices,sheets}){
      for(const {start,end} of sheets)gl.bufferSubData(gl.ARRAY_BUFFER,start*40,vertices,start*10,(end-start)*10);
    },
    draw(angle,detail){
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      const scale=detail?1/57:1/94;
      for(const pr of [depth,main]){
        const isDepth=pr===depth;
        gl.bindTexture(gl.TEXTURE_2D,isDepth?null:map);
        gl.bindFramebuffer(gl.FRAMEBUFFER,isDepth?fbo:null);
        gl.viewport(0,0,isDepth?1024:w,isDepth?1024:h);
        gl.clear(isDepth?gl.DEPTH_BUFFER_BIT:gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
        gl.useProgram(pr);
        gl.uniform1i(gl.getUniformLocation(pr,"shadow"),isDepth?1:0);
        gl.uniform2f(gl.getUniformLocation(pr,"turn"),Math.cos(angle),Math.sin(angle));
        gl.uniform2f(gl.getUniformLocation(pr,"scale"),scale*h/w,scale);
        gl.uniform1f(gl.getUniformLocation(pr,"middle"),detail?118:87);
        gl.drawElements(gl.TRIANGLES,length,gl.UNSIGNED_INT,0);
      }
    },
    destroy(){
      gl.deleteTexture(book);gl.deleteBuffer(address);
      gl.deleteTexture(fabric);gl.deleteBuffer(coords);gl.deleteTexture(skin);gl.deleteTexture(map);gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(vbo);gl.deleteBuffer(ibo);gl.deleteProgram(main);gl.deleteProgram(depth);
    }
  };
}

// A small depth-buffer rasterizer keeps the same 3D meshes usable without WebGL.
function software(canvas:HTMLCanvasElement):Viewer{
  const c=canvas.getContext("2d")!;
  let model:Mesh;
  return {
    update(mesh,face,_material,_atlas,_studio,person){
      model=mesh;
      if(person){
        const data=person.getContext("2d")!.getImageData(0,0,1280,1440).data;
        const {mapping,vertices}=mesh;
        for(let i=0,j=0;i<mapping.length;i+=6,j+=10){
          if(mapping[i+5]<7)continue;
          const skin=mapping[i+5]===7;
          const texel=(n:number)=>4*(Math.floor(mapping[n]*1280)+1280*Math.floor(mapping[n+1]*(skin?960:1440)));
          const a=texel(i),b=texel(i+2),mix=mapping[i+4];
          for(let k=0;k<3;k++)vertices[j+6+k]=(data[a+k]*(1-mix)+data[b+k]*mix)/255;
        }
      }
      if(!face)return;
      const [u,v,ax,ay,bx,by]=faceAxes(face.marks),verts=mesh.vertices;
      for(let j=0;j<verts.length;j+=10){
        if(verts[j+9]!==5)continue;
        const o=j/10*6,x=mesh.mapping[o],y=mesh.mapping[o+1],z=mesh.mapping[o+2];
        const a=Math.round(640*(u+ax*x+bx*(157.98-y))),b=Math.round(640*(v+ay*x+by*(157.98-y)));
        if(a<0||b<0||a>=640||b>=640)continue;
        const alpha=Math.max(0,Math.min(1,z/4,(6.8-Math.abs(x))*.6,(y-148.2)*.7,(165-y)*.57));
        for(let k=0;k<3;k++)verts[j+6+k]=verts[j+6+k]*(1-alpha)+alpha*face.pixels[4*(640*b+a)+k]/255;
      }
    },
    refit(mesh){model=mesh;},
    draw(angle,detail){
      const {vertices:v,indices:t}=model;
      const w=canvas.width,h=canvas.height,scale=h/(detail?114:188);
      const screen=new Float32Array(v.length/10*4),image=c.createImageData(w,h);
      const z=new Float32Array(w*h).fill(-Infinity),p=image.data;
      const ca=Math.cos(angle),sa=Math.sin(angle);
      for(let j=0,i=0;j<v.length;j+=10,i+=4){
        const depth=v[j+2]*ca-v[j]*sa,y=v[j+1]-(detail?118:87);
        screen[i]=w/2+scale*(ca*v[j]+sa*v[j+2]);screen[i+1]=h/2-scale*(.9968*y-.08*depth);
        screen[i+2]=depth+y*.08;
        screen[i+3]=.61+.56*Math.max(0,-.52*(ca*v[j+3]+sa*v[j+5])+.63*v[j+4]+.58*(ca*v[j+5]-sa*v[j+3]));
      }
      for(let i=0;i<t.length;i+=3){
        const a=t[i]*4,b=t[i+1]*4,d=t[i+2]*4;
        const x=screen[a],y=screen[a+1],bx=screen[b]-x,by=screen[b+1]-y,dx=screen[d]-x,dy=screen[d+1]-y;
        const det=bx*dy-by*dx;
        if(Math.abs(det)<.001)continue;
        const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,dx))),x1=Math.min(w-1,Math.floor(x+Math.max(0,bx,dx)));
        const y0=Math.max(0,Math.ceil(y+Math.min(0,by,dy))),y1=Math.min(h-1,Math.floor(y+Math.max(0,by,dy)));
        for(let l=y0;l<=y1;l++)for(let k=x0;k<=x1;k++){
          const u=((k-x)*dy-(l-y)*dx)/det,r=((l-y)*bx-(k-x)*by)/det,o=1-u-r;
          if(u<0||r<0||o<0)continue;
          const index=l*w+k,depth=o*screen[a+2]+u*screen[b+2]+r*screen[d+2];
          if(z[index]>=depth)continue;
          z[index]=depth;
          const f=255*(o*screen[a+3]+u*screen[b+3]+r*screen[d+3]),j=t[i]*10;
          p[index*4]=v[j+6]*f;p[index*4+1]=v[j+7]*f;p[index*4+2]=v[j+8]*f;p[index*4+3]=255;
        }
      }
      c.putImageData(image,0,0);
    },
    destroy(){}
  };
}
export function createViewer(canvas:HTMLCanvasElement,forceCPU=false):Viewer{
  if(forceCPU)return software(canvas);
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  if(!gl)throw Error("WebGL indisponible");
  return graphics(gl);
}
