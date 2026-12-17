// The self-contained HTML build supplies its images in this table.
declare const __embeddedImages: Record<string,string>
export function media(path:string){
  return import.meta.env.MODE==='offline'?__embeddedImages[path]:path
}
