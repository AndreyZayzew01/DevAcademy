import { Button, Input } from '@/shared/ui'
import {useCallback,useEffect,useRef,useState,type RefObject} from 'react'

export function ReaderSearch({root,text}:{root:RefObject<HTMLDivElement|null>;text:string}){
 const [query,setQuery]=useState(''),[matches,setMatches]=useState<Range[]>([]),[index,setIndex]=useState(-1),[searched,setSearched]=useState(false)
 const owned=useRef<Range|null>(null)
 const clearOwned=useCallback(()=>{const selection=window.getSelection();if(owned.current&&selection?.rangeCount===1&&selection.getRangeAt(0)===owned.current)selection.removeAllRanges();owned.current=null},[])
 useEffect(()=>{clearOwned();setMatches([]);setIndex(-1);setSearched(false);return clearOwned},[text,clearOwned])
 function show(items:Range[],position:number){
  const range=items[position];if(!range)return
  const answer=range.startContainer.parentElement?.closest<HTMLDetailsElement>('details[data-study-answer]')
  if(answer)answer.open=true
  const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range)
  owned.current=selection?.rangeCount===1?selection.getRangeAt(0):null
  range.startContainer.parentElement?.scrollIntoView?.({block:'center',behavior:'instant'})
  setIndex(position)
 }
 function search(){
  clearOwned()
  const target=root.current,term=query.trim();if(!target||!term){setMatches([]);setIndex(-1);setSearched(false);return}
  const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT),parts:{node:Text;start:number;end:number}[]=[]
  let plain='',node:Node|null
  while((node=walker.nextNode())){
   if(node.parentElement?.closest('button,input,textarea,select'))continue
   const value=node.textContent??'';if(!value)continue
   parts.push({node:node as Text,start:plain.length,end:plain.length+value.length});plain+=value
  }
  const pattern=new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'giu'),items:Range[]=[]
  for(const hit of plain.matchAll(pattern)){
   const start=hit.index,end=start+hit[0].length,a=parts.find(part=>part.start<=start&&part.end>start),b=parts.find(part=>part.start<end&&part.end>=end)
   if(!a||!b)continue
   const range=document.createRange();range.setStart(a.node,start-a.start);range.setEnd(b.node,end-b.start);items.push(range)
  }
  setMatches(items);setIndex(-1);setSearched(true);if(items.length)show(items,0)
 }
 return <section aria-label="Поиск в открытом материале"><form className="study-toolbar" onSubmit={event=>{event.preventDefault();search()}}><label className="study-field">Поиск по тексту раздела<Input type="search" maxLength={200} value={query} onChange={event=>{clearOwned();setQuery(event.target.value);setMatches([]);setIndex(-1);setSearched(false)}}/></label><Button type="submit">Найти в материале</Button><Button type="button" disabled={index<=0} onClick={()=>show(matches,index-1)}>Предыдущее совпадение</Button><Button type="button" disabled={index<0||index>=matches.length-1} onClick={()=>show(matches,index+1)}>Следующее совпадение</Button></form>{searched&&<p role="status">{matches.length?`Совпадение ${index+1} из ${matches.length}.`:'Совпадений не найдено.'}</p>}<p className="study-small">Поиск по открытому разделу. Весь текст остаётся доступен.</p></section>
}
