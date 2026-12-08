import {z} from 'zod'
export const openapiWorkspaceSchema=z.object({drafts:z.array(z.object({id:z.string().min(1).max(80),name:z.string().min(1).max(120),text:z.string().max(250000),at:z.iso.datetime(),source:z.string().max(120)})).max(5)})
export type OpenapiWorkspace=z.infer<typeof openapiWorkspaceSchema>
export const emptyOpenapiWorkspace=():OpenapiWorkspace=>({drafts:[]})
