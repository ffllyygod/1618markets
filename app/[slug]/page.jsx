import {content} from '../content'
import Script from 'next/script'
export const dynamicParams=false
export function generateStaticParams(){
 return ['markets','tools','book','learn','privacy','terms','disclaimer'].map(slug=>({slug}))
}
export async function generateMetadata({params}){
 return {title:content((await params).slug).title}
}
export default async function Page({params}){
 const {slug}=await params
 return <><main id="main" dangerouslySetInnerHTML={content(slug)}/>{slug==='tools'&&<Script src="/assets/js/tools.js"/>}</>
}
