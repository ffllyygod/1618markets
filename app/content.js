import {readFileSync} from 'node:fs'
import config from '../site.config.json'
export function content(slug){
 const [title,...lines]=readFileSync('content/'+slug+'.html','utf8').split('\n')
 return {title,__html:lines.join('\n').replaceAll('hello@1618markets.com',()=>config.email)}
}
