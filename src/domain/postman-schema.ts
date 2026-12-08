/** Deliberately small common subset for local Ajv 2020 and Newman's pm.response.jsonSchema. */
export function assertPortablePostmanSchema(schema:unknown,depth=0):void{
 if(depth>12||!schema||typeof schema!=='object'||Array.isArray(schema))throw new Error('Unsupported schema: требуется object schema, depth ≤12')
 const row=schema as Record<string,unknown>,allowed=new Set(['type','properties','required','additionalProperties','items','minItems','maxItems','uniqueItems','minLength','maxLength','pattern','minimum','maximum','enum','allOf','anyOf','oneOf','not','title','description'])
 for(const key of Object.keys(row))if(!allowed.has(key))throw new Error(`Unsupported portable schema keyword: ${key}; экспорт в Newman не гарантирован`)
 if(row.properties){if(typeof row.properties!=='object'||Array.isArray(row.properties))throw new Error('properties must be object');for(const nested of Object.values(row.properties))assertPortablePostmanSchema(nested,depth+1)}
 for(const key of ['items','not'])if(row[key]!==undefined)assertPortablePostmanSchema(row[key],depth+1)
 if(row.additionalProperties!==undefined&&typeof row.additionalProperties!=='boolean')assertPortablePostmanSchema(row.additionalProperties,depth+1)
 for(const key of ['allOf','anyOf','oneOf'])if(row[key]!==undefined){if(!Array.isArray(row[key]))throw new Error(`${key} must be array`);for(const nested of row[key])assertPortablePostmanSchema(nested,depth+1)}
}
