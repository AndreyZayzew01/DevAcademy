import { z } from 'zod'

export const architectureNodeTypes = ['user','browser','mobile','frontend','backend','gateway','proxy','load-balancer','service','database','cache','broker','queue','object-storage','external-api','auth','monitoring'] as const
export const architectureEdgeKinds = ['http','rpc','event','data','other'] as const
const shortText = z.string().max(240)
const longText = z.string().max(2000)
const id = z.string().min(1).max(80).refine((value) => !(value in Object.prototype) && value !== 'prototype')
export const architectureTestLevels=['unit','component','contract','integration','system','e2e'] as const

export const architectureNodeSchema = z.object({
  id, type: z.enum(architectureNodeTypes), name: z.string().min(1).max(120), responsibility: shortText.default(''),
  x: z.number().min(0).max(5000), y: z.number().min(0).max(5000),
  boundary: z.enum(['sut','real-dependency','mock','stub','outside']).default('sut'), notes: longText.default(''),
  requirementIds: z.array(id).max(100).default([]), caseIds: z.array(id).max(100).default([]), defectIds: z.array(id).max(100).default([]),
  testLevel:z.enum(architectureTestLevels).default('integration'), testObjective:shortText.default(''), testEvidence:longText.default(''), testRisk:shortText.default(''),
})
export const architectureEdgeSchema = z.object({
  id, from: id, to: id, label: shortText.default(''), kind: z.enum(architectureEdgeKinds).default('http'),
  protocol: shortText.default(''), mode: z.enum(['sync','async','data']).default('sync'), payload: shortText.default(''),
  timeoutMs: z.number().int().min(0).max(600000).nullable().default(null), errors: shortText.default(''),
})
export const architectureGroupSchema = z.object({ id, name: z.string().min(1).max(120), nodeIds: z.array(id).max(50) })
export const architectureDiagramSchema = z.object({
  id, title: z.string().min(1).max(160), description: longText.default(''), kind: z.enum(['context','container','sequence','deployment','custom']).default('container'),
  qaProjectId: id.nullable().default(null),
  createdAt: z.iso.datetime({ offset: true }), updatedAt: z.iso.datetime({ offset: true }),
  nodes: z.array(architectureNodeSchema).max(50), edges: z.array(architectureEdgeSchema).max(120), groups: z.array(architectureGroupSchema).max(20),
  requirements: z.array(shortText).max(50).default([]), faultPoints: z.array(id).max(50).default([]),
})
export const architectureExperimentSchema = z.object({ id, simulator:z.string().min(1).max(80), scenario:shortText, result:shortText, snapshot:z.string().max(12000), at:z.iso.datetime({offset:true}) })
export const architectureLabSchema = z.object({ diagrams: z.array(architectureDiagramSchema).max(20), experiments:z.array(architectureExperimentSchema).max(100).default([]) })
export type ArchitectureNode = z.infer<typeof architectureNodeSchema>
export type ArchitectureEdge = z.infer<typeof architectureEdgeSchema>
export type ArchitectureDiagram = z.infer<typeof architectureDiagramSchema>
export type ArchitectureLabData = z.infer<typeof architectureLabSchema>
export const emptyArchitectureLab = (): ArchitectureLabData => ({ diagrams: [], experiments:[] })

export function validateArchitectureLab(lab: ArchitectureLabData, qaProjectIds?: Set<string>, qaWorkspace?:{requirements:readonly {id:string;projectId:string}[];cases:readonly {id:string;projectId:string}[];defects:readonly {id:string;projectId:string}[]}): string[] {
  const errors: string[] = []
  for (const diagram of lab.diagrams) {
    if (diagram.qaProjectId && qaProjectIds && !qaProjectIds.has(diagram.qaProjectId)) errors.push(`${diagram.title}: связанный проект QA Workspace не найден`)
    const nodes = new Set<string>()
    for (const node of diagram.nodes) {
      if (nodes.has(node.id)) errors.push(`${diagram.title}: повторяется ID компонента ${node.id}`)
      nodes.add(node.id)
      for (const [kind,ids,records] of [['требование',node.requirementIds,qaWorkspace?.requirements],['тест-кейс',node.caseIds,qaWorkspace?.cases],['дефект',node.defectIds,qaWorkspace?.defects]] as const) for (const recordId of ids) {
        const record = records?.find(item=>item.id===recordId)
        if (qaWorkspace && !record) errors.push(`${diagram.title}: ${node.name} ссылается на отсутствующий объект ${kind} ${recordId}`)
        else if (record && diagram.qaProjectId && record.projectId!==diagram.qaProjectId) errors.push(`${diagram.title}: объект ${kind} ${recordId} принадлежит другому проекту`)
      }
    }
    const edges = new Set<string>()
    for (const edge of diagram.edges) {
      if (edges.has(edge.id)) errors.push(`${diagram.title}: повторяется ID связи ${edge.id}`)
      edges.add(edge.id)
      if (!nodes.has(edge.from) || !nodes.has(edge.to)) errors.push(`${diagram.title}: связь ${edge.id} ссылается на отсутствующий компонент`)
    }
    const groups = new Set<string>()
    for (const group of diagram.groups) {
      if (groups.has(group.id)) errors.push(`${diagram.title}: повторяется ID группы ${group.id}`)
      groups.add(group.id)
      for (const nodeId of group.nodeIds) if (!nodes.has(nodeId)) errors.push(`${diagram.title}: группа ${group.name} ссылается на отсутствующий компонент ${nodeId}`)
      if (new Set(group.nodeIds).size !== group.nodeIds.length) errors.push(`${diagram.title}: группа ${group.name} содержит компонент более одного раза`)
    }
    for (const nodeId of diagram.faultPoints) if (!nodes.has(nodeId)) errors.push(`${diagram.title}: точка отказа ${nodeId} не найдена`)
  }
  const ids = lab.diagrams.map((diagram) => diagram.id)
  if (new Set(ids).size !== ids.length) errors.push('ID схем должны быть уникальными.')
  return errors
}
