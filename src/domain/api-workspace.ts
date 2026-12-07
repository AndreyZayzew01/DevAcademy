import {z} from 'zod'
import {apiDraftSchema} from './api-workbench'
export const apiWorkspaceSchema=z.object({collections:z.array(apiDraftSchema.extend({id:z.string().min(1).max(80)})).max(50)})
export type ApiWorkspace=z.infer<typeof apiWorkspaceSchema>
export const emptyApiWorkspace=():ApiWorkspace=>({collections:[]})
