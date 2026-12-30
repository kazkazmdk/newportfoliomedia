"use client";

export function SaveNote({title,lines,label}:{title:string;lines:string[];label:string}) {
  return <button className="ed-text" type="button" onClick={()=>{
    const blob = new Blob([[title,"",...lines].join("\n")],{type:"text/plain;charset=utf-8"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = title.replace(/[^\p{L}\p{N}-]+/gu,"-")+".txt";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }}>{label}</button>;
}
