import {z} from 'zod'
import {postmanReportSchema} from './postman'
const variable=z.object({key:z.string().min(1).max(120),value:z.string().max(4000),enabled:z.boolean(),secret:z.boolean()})
const scopeDraft=z.object({global:z.array(variable).max(100),collection:z.array(variable).max(100),environment:z.array(variable).max(100),data:z.array(variable).max(100),local:z.array(variable).max(100)})
export const postmanWorkspaceSchema=z.object({collections:z.array(z.object({id:z.string().min(1).max(80),name:z.string().min(1).max(120),text:z.string().max(300000)})).max(10),environments:z.array(z.object({id:z.string().min(1).max(80),name:z.string().min(1).max(120),variables:z.array(variable).max(100)})).max(10),reports:z.array(postmanReportSchema).max(30),scriptDraft:z.string().max(20000),scopeDraft:scopeDraft.optional(),datasets:z.array(z.object({id:z.string().min(1).max(80),name:z.string().min(1).max(120),text:z.string().max(50000),collectionId:z.string().max(80)})).max(10).optional()})
export type PostmanWorkspace=z.infer<typeof postmanWorkspaceSchema>
export const emptyPostmanWorkspace=():PostmanWorkspace=>({collections:[],environments:[],reports:[],scriptDraft:''})
