import {it,expect} from 'vitest'
import {emptyQaWorkspace,validateWorkspace} from './qa-workspace'
import {addOpenapiArtifacts} from './openapi-artifacts'
it('creates versioned linked QA artifacts without changing old records',()=>{const qa=emptyQaWorkspace();qa.projects.push({id:'project',name:'Bank',mode:'sandbox',createdAt:new Date().toISOString()});const next=addOpenapiArtifacts(qa,{info:{version:'v1'},paths:{'/a':{get:{operationId:'getA',responses:{200:{description:'ok'}}}}}});expect(qa.requirements).toHaveLength(0);expect(next.cases[0].requirementIds).toEqual([next.requirements[0].id]);expect(next.requirements[0].description).toContain('version=v1');expect(validateWorkspace(next)).toEqual([])})
