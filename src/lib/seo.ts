export function pageHead(locale:string,path:string,title:string,description:string){
 const origin=import.meta.env['VITE_PUBLIC_SITE_URL'] as string|undefined;
 const suffix=path?'/'+path:'';
 return {meta:[{title},{name:'description',content:description},{property:'og:title',content:title},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}],links:origin?[{rel:'canonical',href:`${origin}/${locale}${suffix}`},{rel:'alternate',hrefLang:'en',href:`${origin}/en${suffix}`},{rel:'alternate',hrefLang:'ar',href:`${origin}/ar${suffix}`}]:[]};
}