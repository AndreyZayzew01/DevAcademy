export function simulateRace(guarded:boolean){
 const start=100,amount=80,firstRead=start,secondRead=start
 const firstAfter=firstRead-amount
 const secondAllowed=!guarded||secondRead===firstAfter
 const finalBalance=secondAllowed?secondRead-amount:firstAfter
 const committed=secondAllowed?2:1
 return {finalBalance,committed,expectedBalance:start-amount*committed,invariant:finalBalance===start-amount*committed,events:[`A и B прочитали balance=${start}, version=0`,`A списывает ${amount}, записывает ${firstAfter}, version=1`,secondAllowed?`B использует устаревший snapshot, записывает ${secondRead-amount}`:'B видит конфликт version; после reread денег недостаточно',`Зафиксировано ${committed} операций; balance=${finalBalance}`]}
}
