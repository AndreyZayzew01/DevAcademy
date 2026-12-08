/** Trusted reference for export/local practice. Browser drafts are never executed by this module. */
export function validateDays(input:unknown){
 if(typeof input!=='number'||!Number.isFinite(input))return 'TYPE'
 if(!Number.isInteger(input))return 'FRACTIONAL'
 if(input<7)return 'TOO_SHORT'
 if(input>30)return 'TOO_LONG'
 return 'ACCEPTED'
}
