import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { getContent } from '@/lib/data/content.functions';
import { defaultLocale } from '@/lib/domain/settings';
export const Route=createFileRoute('/')({loader:()=>getContent(),staleTime:300000,head:()=>({meta:[{title:'APORIA — Philosophical journal'},{name:'description',content:'A personal bilingual philosophical journal.'},{property:'og:title',content:'APORIA'},{property:'og:description',content:'Beyond what we know.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Index});
function Index(){const data=Route.useLoaderData();const navigate=useNavigate();useEffect(()=>{const saved=localStorage.getItem('aporia-locale');navigate({to:'/$locale',params:{locale:saved==='ar'||saved==='en'?saved:defaultLocale(data.settings)},replace:true});},[navigate,data.settings]);return <div className="intro"><div className="in-w" lang="en">APORIA</div></div>;}
