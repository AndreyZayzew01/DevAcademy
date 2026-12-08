import {bankingCollection} from './banking-template.mjs'
import {dataCollection,dataset} from './data-template.mjs'
import {authCollection,jobsCollection,paginationCollection,collection,req} from './support-templates.mjs'
export const bugScenarios=[
 ['BUG-IDEM-001','Middle','Same transfer ID'],['BUG-CONFLICT-001','Middle','HTTP 409'],['BUG-MIN-001','Junior','Expected status for row'],['BUG-MAX-001','Junior','Expected status for row'],['BUG-BOLA-001','Middle','HTTP 404'],['BUG-AUTH-001','Middle','HTTP 401'],['BUG-ATOMIC-001','Middle+','Source balance unchanged'],['BUG-JOB-001','Middle+','Completed result'],['BUG-PAGE-001','Middle','Complete snapshot']
]
function atomicCollection(){const value=collection('Atomic rollback',[
 req('Inject after debit failure','POST','/test-support/failure',{afterDebit:true},['pm.test("Failure fixture",()=>pm.response.to.have.status(200));'],true),
 req('Transfer must roll back','POST','/api/v1/transfers',{fromAccountId:'A001',toAccountId:'B002',amount:10000},['pm.test("HTTP 503",()=>pm.response.to.have.status(503));']),
 req('Authoritative state','GET','/test-support/state',undefined,['const state=pm.response.json();pm.test("Source balance unchanged",()=>pm.expect(state.accounts.find(a=>a.id==="A001").balance).to.eql(1000000));','pm.test("Recipient balance unchanged",()=>pm.expect(state.accounts.find(a=>a.id==="B002").balance).to.eql(300000));','pm.test("No committed history",()=>pm.expect(state.transfers).to.have.lengthOf(0));'],true),
]);value.item.find(item=>item.name==='Transfer must roll back').request.header.push({key:'Idempotency-Key',value:'atomic-isolated-case'});return value}
export function bugCollection(id,mode='bug-hunt'){
 const base=id==='BUG-ATOMIC-001'?atomicCollection():id==='BUG-AUTH-001'||id==='BUG-BOLA-001'?authCollection:id==='BUG-JOB-001'?jobsCollection:id==='BUG-PAGE-001'?paginationCollection:id==='BUG-MIN-001'||id==='BUG-MAX-001'?dataCollection:bankingCollection(mode)
 const value=structuredClone(base),items=value.item[0].item??value.item
 items[0].request.body.raw=JSON.stringify({mode})
 if(mode==='bug-hunt')items.splice(1,0,req('Activate isolated fault','POST','/test-support/fault',{id},['pm.test("Fault activated",()=>pm.response.to.have.status(200));'],true))
 value.info.name=`Testing Bank — ${id} (${mode})`
 value.info.description=`Known isolated defect ${id}; compare the SAME oracle with Reference. For MIN/MAX provide validation-data.json/CSV. Financial amounts are integer RUB kopecks. No concurrent execution is claimed.`
 return value
}
export const dataForBug=id=>id==='BUG-MIN-001'||id==='BUG-MAX-001'?dataset:undefined
const allowedFailures={
 'BUG-IDEM-001':['HTTP 200','Same transfer ID','HTTP 409','Conflict code','A001 delta is one transfer','B002 delta is one transfer','One completed transfer'],
 'BUG-CONFLICT-001':['HTTP 409','Conflict code'],
 'BUG-MIN-001':['Expected status for row','Source balance','Recipient balance','History count'],
 'BUG-MAX-001':['Expected status for row','Source balance','Recipient balance','History count'],
 'BUG-BOLA-001':['HTTP 404'],'BUG-AUTH-001':['HTTP 401'],'BUG-ATOMIC-001':['Source balance unchanged'],
 'BUG-JOB-001':['Processing','Completed result','HTTP 409'],'BUG-PAGE-001':['Complete snapshot']
}
export function expectedBugDetected(id,run){const oracle=bugScenarios.find(row=>row[0]===id)?.[2];return Boolean(oracle&&run.stats.requests.failed===0&&run.failures.some(f=>f.error?.test===oracle)&&run.failures.every(f=>f.error?.name==='AssertionError'&&allowedFailures[id].includes(f.error.test)))}
