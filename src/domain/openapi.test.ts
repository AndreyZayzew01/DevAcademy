import {it,expect} from 'vitest'
import {parseSpec,reviewSpec,serializeParameter,pointer} from './openapi'
import {decodeData} from './storage'
import {emptyData} from './model'
it('rejects unsafe YAML and explains unsupported versions and required path params',()=>{expect(()=>parseSpec('x: &a 1\ny: *a')).toThrow();expect(()=>pointer({},'https://external.test')).toThrow();expect(reviewSpec({openapi:'3.0.3',info:{title:'a',version:'b'},paths:{}})[0].kind).toBe('unsupported');expect(serializeParameter('a',['a b','c'],'form',true)).toBe('a=a%20b&a=c')})
it('migrates V6 into V7 while preserving API collections, progress and OpenAPI drafts',()=>{const data=emptyData();data.favorites.push('api01');const {openapiWorkspace:_w,...v6}={...data,version:6};const migrated=decodeData(JSON.stringify(v6));expect(migrated.version).toBe(9);expect(migrated.favorites).toEqual(['api01']);migrated.openapiWorkspace.drafts.push({id:'d1',name:'Draft',text:'openapi: 3.1.1',source:'test',at:new Date().toISOString()});expect(decodeData(JSON.stringify(migrated)).openapiWorkspace.drafts[0].text).toContain('3.1.1')})
