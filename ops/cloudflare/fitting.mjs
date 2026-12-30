// Included only in the WearThere worker. One atomic global daily limit, independent
// of location. Only the day and the count are stored. No session or photo data.
export class FittingQuota {
  constructor(ctx){ this.storage=ctx.storage; }
  async fetch(){
    const today=new Date().toISOString().slice(0,10);
    const ok=await this.storage.transaction(async tx=>{
      const last=await tx.get("usage");
      const used=last?.day===today ? last.count : 0;
      if(used>=16)return false;
      await tx.put("usage",{day:today,count:used+1});
      return true;
    });
    return new Response(null,{status:ok?204:429});
  }
}
function fittingHeaders(type) {
  return {"Content-Type":type,"X-Content-Type-Options":"nosniff","Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","Cross-Origin-Resource-Policy":"same-origin"};
}
function problem(status,code){
  return Response.json({code},{status,headers:fittingHeaders("application/json")});
}
async function validPhoto(file){
  if(typeof file==="string" || !file || file.type!=="image/jpeg" || file.size<128 || file.size>280000)return false;
  const data=new Uint8Array(await file.arrayBuffer());
  if(data[0]!==255 || data[1]!==216 || data.at(-2)!==255 || data.at(-1)!==217)return false;
  // Accept a browser-reencoded baseline or progressive JPEG, with no EXIF segments.
  const word=at=>data[at]*256+data[at+1];
  for(let i=2;i+9<data.length;){
    if(data[i]!==255 || data[i+1]===225)return false;
    const tag=data[i+1],length=word(i+2);
    if(length<2||i+length+2>data.length)return false;
    if(tag===192||tag===194){
      const h=word(i+5),w=word(i+7);
      return w>=80 && h>=80 && w<512 && h<512;
    }
    i+=length+2;
  }
  return false;
}
async function tryOutfit(request,env){
  if(request.method!=="POST")return problem(405,"method");
  if(request.headers.get("Origin")!==new URL(request.url).origin || request.headers.get("X-WearThere-Consent")!=="adult-fit-v2")return problem(403,"consent");
  if(!env.AI || !env.FIT_RATE || !env.FIT_QUOTA)return problem(503,"unavailable");
  if(!request.headers.get("Content-Type")?.startsWith("multipart/form-data;") || !request.body)return problem(415,"format");
  if(Number(request.headers.get("Content-Length"))>1150000)return problem(413,"size");
  try{
    if(!(await env.FIT_RATE.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"})).success)return problem(429,"slow");
    // Enforce the size even for chunked requests before parsing the form.
    const chunks=[];
    let size=0;
    for await(const chunk of request.body){
      size+=chunk.byteLength;
      if(size>1150000)return problem(413,"size");
      chunks.push(chunk);
    }
    const form=await new Response(new Blob(chunks),{headers:{"Content-Type":request.headers.get("Content-Type")}}).formData().catch(()=>null);
    if(!form || form.getAll("person").length!==1 || form.getAll("pieces").length!==1 || typeof form.get("pieces")!=="string")return problem(400,"photos");
    if(form.getAll("fit").length!==1)return problem(400,"measurements");
    const refs=[...form.keys()].filter(k=>k!=="pieces" && k!=="person" && k!=="fit");
    if(refs.length!==new Set(refs).size)return problem(400,"photos");
    const {measuredPrompt}=load("apps/web/src/app/wearthere/fitting-looks.ts");
    const prompt=measuredPrompt(form.get("pieces").split(","),refs,form.get("fit"));
    if(!prompt)return problem(400,"outfit");
    const inputs=new FormData();
    for(const [index,name] of ["person",...refs].entries()){
      const file=form.get(name);
      if(!await validPhoto(file))return problem(400,"photos");
      inputs.append("input_image_"+index,file,"image-"+index+".jpg");
    }
    const id=env.FIT_QUOTA.idFromName("wearthere-preview");
    const token=await env.FIT_QUOTA.get(id).fetch("https://quota.internal/reserve",{method:"POST"});
    if(!token.ok)return problem(token.status===429?429:503,"daily");
    inputs.set("prompt",prompt);
    inputs.set("width","512");
    inputs.set("height","768");
    const content=new Response(inputs);
    const result=await env.AI.run("@cf/black-forest-labs/flux-2-klein-4b",{
      multipart:{body:content.body,contentType:content.headers.get("content-type")}
    });
    if(!result?.image)return problem(502,"image");
    const bytes=Uint8Array.from(atob(result.image),c=>c.charCodeAt(0));
    const mime=bytes[0]===255?"image/jpeg":bytes[0]===137?"image/png":bytes[0]===82?"image/webp":null;
    if(!mime)return problem(502,"image");
    return new Response(bytes,{headers:fittingHeaders(mime)});
  }catch{return problem(503,"unavailable");}
}
