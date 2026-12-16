export async function prepare(file:File){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>18_000_000)throw Error("Choose a JPEG, PNG or WebP image under 18 MB.");
  const bitmap=await createImageBitmap(file);
  try{
    const ratio=Math.min(1,1440/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext("2d");
    if(!ctx)throw Error("Browser image processing is unavailable.");
    ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("Photo compression failed.")),"image/jpeg",.77));
    return new File([blob],"evidence.jpg",{type:"image/jpeg"});
  }finally{bitmap.close();}
}
export const asData=(file:Blob)=>new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error("The photo could not be opened."));reader.readAsDataURL(file);});
export async function thumbnail(file:Blob){
  const bitmap=await createImageBitmap(file);
  try{const c=document.createElement("canvas");c.width=180;c.height=130;const scale=Math.max(c.width/bitmap.width,c.height/bitmap.height);c.getContext("2d")?.drawImage(bitmap,(c.width-bitmap.width*scale)/2,(c.height-bitmap.height*scale)/2,bitmap.width*scale,bitmap.height*scale);return c.toDataURL("image/jpeg",.7);}finally{bitmap.close();}
}
