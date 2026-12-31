import {shallowRef,type ShallowRef,type ComponentInternalInstance} from 'vue'
import {resolveXamlValue} from './xamlRuntime'
type Style={TargetType:string;Setters:Record<string,unknown>;BasedOn?:string}
type Dictionary={styles:Map<string,Style>;values:Map<string,unknown>}
const packages=new WeakMap<Document,Map<string,ShallowRef<Dictionary|null>>>()
const xamlNs='http://schemas.microsoft.com/winfx/2006/xaml'
const type=(t:string)=>t.replace(/^\{\s*x:Type\s+|\}$/g,'').split(':').pop()??''
const key=(el:Element)=>el.getAttributeNS(xamlNs,'Key')??el.getAttribute('x:Key')
const reference=(v:unknown)=>typeof v==='string'?v.match(/^\{\s*StaticResource\s+([^\s}]+)\}$/)?.[1]:undefined
function parse(text:string):Dictionary {
 const doc=new DOMParser().parseFromString(text,'application/xml')
 if(doc.querySelector('parsererror')||doc.documentElement.localName!=='ResourceDictionary')throw new Error('Expected a XAML ResourceDictionary')
 const styles=new Map<string,Style>(),values=new Map<string,unknown>()
 for(const el of Array.from(doc.documentElement.children)){
  const k=key(el)
  if(el.localName==='Style'){
   const target=type(el.getAttribute('TargetType')??'')
   if(!target)continue
   const setters:Record<string,unknown>={}
   for(const node of Array.from(el.children).flatMap(c=>c.localName==='Style.Setters'?Array.from(c.children):[c])){
    if(node.localName!=='Setter')continue
    const property=node.getAttribute('Property'),value=node.getAttribute('Value')
    if(property&&value!==null)setters[property]=value
   }
   styles.set(k??'@implicit:'+target,{TargetType:target,Setters:setters,BasedOn:el.getAttribute('BasedOn')??undefined})
  }else if(k&&['String','Double','Int32','Color','Thickness','CornerRadius','Boolean','SolidColorBrush'].includes(el.localName)){
   values.set(k,el.localName==='SolidColorBrush'?el.getAttribute('Color')??'Transparent':el.textContent??'')
  }
 }
 return {styles,values}
}
function localUri(raw:unknown,doc:Document):URL|null {
 if(typeof raw!=='string'||!raw.trim())return null
 try{
  const base=new URL('./',doc.baseURI)
  const input=raw.replace(/^ms-appx:\/\/\//i,'')
  const url=new URL(input,base)
  // Only the app's own packaged/same-origin XAML resources, never arbitrary websites.
  if(url.protocol!==base.protocol||url.host!==base.host)return null
  if(!url.pathname.toLowerCase().endsWith('.xaml'))return null
  return url
 }catch{return null}
}
function dictionaryFor(raw:unknown,i:ComponentInternalInstance|null){
 const doc=i?.appContext.app._container?.ownerDocument??(typeof document!=='undefined'?document:null)
 if(!doc)return
 const url=localUri(resolveXamlValue(raw,i),doc);if(!url)return
 let map=packages.get(doc);if(!map){map=new Map();packages.set(doc,map)}
 let state=map.get(url.href)
 if(!state){state=shallowRef(null);map.set(url.href,state);const entry=state
  void fetch(url.href,{credentials:'same-origin',redirect:'error'}).then(response=>{if(!response.ok)throw new Error('Resource not found');return response.text()}).then(text=>{entry.value=parse(text)}).catch(()=>{entry.value=null})
 }
 return state.value??undefined
}
export function resolveDefaultStyleResource(raw:unknown,i:ComponentInternalInstance|null,control:string){
 const dictionary=dictionaryFor(raw,i);if(!dictionary)return
 const style=dictionary.styles.get('@implicit:'+control)??dictionary.styles.get(control)
 if(!style)return
 const merged=(item:Style,seen=new Set<Style>()):Record<string,unknown>=>{
  if(seen.has(item))return {};seen.add(item)
  const based=dictionary.styles.get(reference(item.BasedOn)??item.BasedOn??'')
  const values=Object.fromEntries(Object.entries(item.Setters).map(([k,v])=>[k,dictionary.values.get(reference(v)??'')??v]))
  return {...(based?merged(based,seen):{}),...values}
 }
 return {setters:merged(style)}
}
