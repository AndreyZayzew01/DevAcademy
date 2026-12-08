const maxOffset=9223372036854775807n
function offset(value:string){
 if(typeof value!=='string'||value.length>19||!/^(0|[1-9]\d*)$/.test(value))throw new Error('Offset должен быть канонической неотрицательной decimal строкой signed64')
 const parsed=BigInt(value)
 if(parsed>maxOffset)throw new Error('Offset превышает signed64')
 return parsed
}
/** One partition, ordered delivered batch, all earlier work completed, no outstanding previous batch.
 * Position is supplied by the client after this batch. This is a conservative model, not a Kafka client.
 * Completion means the agreed durable processing boundary, not merely starting an async callback.
 */
export function safeCommitOffset(delivered:string[],completed:string[],position:string):string{
 const next=offset(position),values=delivered.map(offset)
 if(values.some((value,index)=>index>0&&value<=values[index-1]))throw new Error('Пакет должен строго возрастать без повторов')
 if(values.length&&next<=values[values.length-1])throw new Error('Позиция клиента должна быть после всех записей пакета')
 const known=new Set(delivered),done=new Set(completed)
 for(const value of completed){offset(value);if(!known.has(value))throw new Error('Завершение относится к неизвестной записи')}
 return delivered.find(value=>!done.has(value))??position
}
