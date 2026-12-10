import type {Parameter, Combination} from '../../../../domain/combinations'
export const binaryParameters: Parameter[]=[{name:'browser', values:['Chrome','Firefox']},{name:'os', values:['Windows','Linux']},{name:'role', values:['guest','admin']}]
export const binaryRows: Combination[]=[{browser:'Chrome', os:'Windows', role:'guest'},{browser:'Chrome', os:'Linux', role:'admin'},{browser:'Firefox', os:'Windows', role:'admin'},{browser:'Firefox', os:'Linux', role:'guest'}]
export const noLinuxAdmin=(row: Combination)=>!(row.os==='Linux'&&row.role==='admin')
export const deletedRows=binaryRows.filter(noLinuxAdmin)
export const repairedRows: Combination[]=[...deletedRows,{browser:'Chrome', os:'Linux', role:'guest'},{browser:'Chrome', os:'Windows', role:'admin'}]
export const extensionParameters: Parameter[]=[{name:'a', values:['0','1']},{name:'b', values:['0','1']},{name:'c', values:['0','1']}]
export const extensionConstraint=(r: Combination)=>(r.a!=='1'||r.c==='1')&&(r.b!=='1'||r.c==='0')
