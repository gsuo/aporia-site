import { createFileRoute } from '@tanstack/react-router';
import { getContent } from '@/lib/data/content.functions';
import { Home } from '@/components/site/home';
import { pageHead } from '@/lib/seo';
export const Route=createFileRoute('/$locale/')({loader:()=>getContent(),staleTime:300000,head:({params})=>pageHead(params.locale,'','APORIA — '+(params.locale==='ar'?'ما وراء ما نعرف.':'Beyond what we know.'),'APORIA — A personal philosophical journal in English and Arabic.'),component:Page});
function Page(){const {locale}=Route.useParams();const data=Route.useLoaderData();return <Home locale={locale==='ar'?'ar':'en'} data={data}/>;}