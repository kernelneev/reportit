import {Issue} from "@/components/issue";
export default async function Page({params}:{params:Promise<{id:string}>}){return <Issue id={(await params).id}/>;}
