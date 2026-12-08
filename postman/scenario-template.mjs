import {collection,req} from './support-templates.mjs'
import {dataset} from './data-template.mjs'
export const scenarioDatasets={
 'authorization-roles':[{case:'alice-owner',actor:'alice',path:'/api/v1/accounts/A001',status:200},{case:'bob-not-owner',actor:'bob',path:'/api/v1/accounts/A001',status:404},{case:'admin',actor:'admin',path:'/api/v1/accounts/A001',status:200}],
 'invalid-tokens':[{case:'missing',path:'/api/v1/auth/me',token:'missing',status:401},{case:'invalid',path:'/api/v1/auth/me',token:'invalid',status:401}],
 'pagination-boundaries':[{case:'zero-limit',path:'/api/v1/tasks?limit=0',status:422},{case:'one-limit',path:'/api/v1/tasks?limit=1',status:200,length:1},{case:'above-max',path:'/api/v1/tasks?limit=101',status:422},{case:'negative-offset',path:'/api/v1/tasks?offset=-1',status:422},{case:'beyond-end',path:'/api/v1/tasks?offset=11&limit=5',status:200,length:0}],
 filtering:[{case:'match',path:'/api/v1/tasks?search=Seed%201',status:200,contains:'Seed 1'},{case:'absent',path:'/api/v1/tasks?search=not-present',status:200,length:0}],
 sorting:[{case:'title-asc',path:'/api/v1/tasks?sort=title&direction=asc',status:200,sort:'asc'},{case:'title-desc',path:'/api/v1/tasks?sort=title&direction=desc',status:200,sort:'desc'},{case:'unknown-field',path:'/api/v1/tasks?sort=not-a-field',status:422}],
 'crud-validation':[{case:'empty-title',method:'POST',path:'/api/v1/tasks',body:{title:'',completed:false},status:422},{case:'wrong-type',method:'POST',path:'/api/v1/tasks',body:{title:'Synthetic',completed:'false'},status:422},{case:'unknown-field',method:'POST',path:'/api/v1/tasks',body:{title:'Synthetic',completed:false,unknown:true},status:422},{case:'valid',method:'POST',path:'/api/v1/tasks',body:{title:'Synthetic',completed:false},status:201}],
}
export const readyDatasets={...scenarioDatasets,'transfer-boundaries':dataset.slice(0,4),'invalid-transfer-amounts':dataset.filter(row=>row.debit===0),'required-fields':dataset.filter(row=>row.case==='missing'),'idempotency-scenarios':[{case:'first',key:'same logical operation',status:201,effects:1},{case:'same-payload-replay',key:'same logical operation',status:200,effects:1},{case:'changed-payload',key:'same logical operation',status:409,effects:1}]}
export const scenarioCollections=Object.fromEntries(Object.entries(scenarioDatasets).map(([name,rows])=>[name,{info:{name:`Testing Bank — Dataset ${name}`,schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',description:'Generated from scenario-template.mjs. Each case has an independent session; dataset expected values are assertions, not published run results.'},item:rows.map(row=>{
 const tests=[`pm.test("Expected HTTP for ${row.case}",()=>pm.response.to.have.status(${row.status}));`]
 if(row.length!==undefined)tests.push(`pm.test("Expected list length",()=>pm.expect(pm.response.json().items).to.have.lengthOf(${row.length}));`)
 if(row.contains)tests.push(`pm.test("Every filtered item",()=>{const items=pm.response.json().items;pm.expect(items).not.to.be.empty;items.forEach(item=>pm.expect(item.title).to.include(${JSON.stringify(row.contains)}));});`)
 if(row.sort)tests.push(`pm.test("Ordered titles",()=>{const actual=pm.response.json().items.map(item=>item.title);const sorted=[...actual].sort((a,b)=>a.localeCompare(b)*${row.sort==='asc'?1:-1});pm.expect(actual).to.deep.eql(sorted);});`)
 const target=req(row.case,row.method??'GET',row.path,row.body,tests)
 if(row.token==='missing')target.request.header=target.request.header.filter(h=>h.key!=='Authorization')
 if(row.token==='invalid')target.request.header=target.request.header.map(h=>h.key==='Authorization'?{...h,value:'Bearer synthetic-invalid'}:h)
 const suite=collection(row.case,[req('Prepare immutable tasks','POST','/test-support/seed',{count:11},['pm.test("Seed",()=>pm.response.to.have.status(201));'],true),target])
 suite.item[1].request.body.raw=JSON.stringify({username:row.actor??'alice',password:'demo-only'})
 return {name:row.case,item:suite.item}
})}]))
