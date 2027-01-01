// Литералы выпусков независимы от фабрик и декодера приложения.
const at='2026-12-01T00:00:00.000Z'
const flags={theory:true,examples:true,quiz:true,practice:false,explain:false}
const lesson={flags,rating:2,note:'Моя заметка',openedAt:at,lastReview:at,nextReview:'2026-12-04T00:00:00.000Z'}
const points=[2,1,1,1,0]
const answer=['Прежняя спецификация']
const session={id:'session',startedAt:at,noHints:true,hintLevels:[],solutionViewed:false,referencePreviouslyViewed:false,answer:['Черновик'],closed:false}
const question={answer:'Исходный ответ',studied:true,level:2}
const item={id:'test',lessonId:'f02',part:'theory',prompt:'A?',options:['A','B'],key:'A',reference:'A',criteria:[],followups:[],answer:'A',points:null,correct:true}
export const guide={index:1,phase:'ask',answers:{0:true},difficulties:['QA-C01'],review:true,conclusion:'Разобрать',completed:false}
const base={
  lessons:{f02:lesson,f08:{...lesson,flags:{...flags,practice:true,explain:true}}},
  tasks:{'f08-t5':{answer,result:'saved',attempts:[{answer,result:'saved',at}]},'f02-t3':{answer:['A'],result:'correct'}},
  questions:{'f02-q2':question},favorites:['f02','f08-t5'],history:[{kind:'lesson-opened',id:'f02',at}],
  interviews:[{at,entries:[{...question,id:'f02-q2',points}]}],theme:'dark',lastLesson:'f02'
}
const blank={
  scores:{},exams:[],
  qaWorkspace:{projects:[],requirements:[],checklists:[],cases:[],suites:[],dataSets:[],runs:[],defects:[],defectWorkflows:[],plans:[],strategies:[],reports:[],trainerAttempts:[],skillEvents:[]},
  architectureLab:{diagrams:[],experiments:[]}, networkingLab:{experiments:[]},
  apiWorkspace:{collections:[]},openapiWorkspace:{drafts:[]},
  postmanWorkspace:{collections:[],environments:[],reports:[],scriptDraft:''},
  learningProgress:{active:{},attempts:{},referenceViews:{},mistakeNotes:{},reading:{}}
}
export const emptyProfile={version:9,...blank,lessons:{},tasks:{},questions:{},favorites:[],history:[],interviews:[],theme:'light',lastLesson:null}
const releases=[
  base,
  {scores:{'f08-t5':[{at,answer:'Текст',points}]},exams:[{id:'exam',moduleId:'m01',at,submitted:at,items:[item]},{id:'pending',moduleId:'m01',at,submitted:null,items:[{...item,correct:null,answer:''}]}]},
  {qaWorkspace:{...blank.qaWorkspace,projects:[{id:'p',name:'Проект',mode:'sandbox',createdAt:at}]}},
  {architectureLab:{diagrams:[],experiments:[{id:'arch',simulator:'queue',scenario:'A',result:'B',snapshot:'{}',at}]}},
  {networkingLab:{experiments:[{id:'net',kind:'tcp',result:'ok',snapshot:'{}',at}]}},
  {apiWorkspace:{collections:[{id:'api',name:'API',path:'/api/v1/status',method:'GET',body:'',rules:[],code:'',headers:'{}',accountId:'A001'}]}},
  {openapiWorkspace:{drafts:[{id:'doc',name:'Документ',text:'{}',at,source:'demo'}]}},
  {postmanWorkspace:{collections:[{id:'pm',name:'PM',text:'{}'}],environments:[{id:'env',name:'Среда',variables:[]}],datasets:[{id:'set',name:'CSV',text:'a',collectionId:'pm'}],reports:[],scriptDraft:'draft',scopeDraft:{global:[],collection:[],environment:[],data:[],local:[]}}},
  {guides:{'f02-q2':guide},questions:{'f02-q2':{...question,savedAt:at,previousAnswers:[{answer:'Было',level:1,at}]}},
    learningProgress:{
      active:{'f08-t3':session},
      attempts:{'f08-t3':[{...session,id:'try',sessionId:'session',taskId:'f08-t3',lessonId:'f08',at,result:'saved',source:'draft',assistance:'none',feedback:'',confidence:2,closed:undefined}]},
      referenceViews:{'f08-t5':at},mistakeNotes:{try:{category:'A',comment:'Почему',updatedAt:at}},
      reading:{f02:{section:'theory',scrollTop:312,updatedAt:at}},
      knowledge:{bookmark:['QA-C01'],review:['QA-C01'],studied:['QA-C01'],chains:{}}
    }}
]
export function profile(version=9){
  return JSON.parse(JSON.stringify(Object.assign({version},...releases.slice(0,version))))
}
export function expectedV9(input:object){
  return JSON.parse(JSON.stringify({...blank,...input,version:9}))
}
