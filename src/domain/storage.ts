import {emptyLearningProgress} from './learning-progress'
import { schemaV1, schemaV2, schemaV3, schemaV4, schemaV5, schemaV6, schemaV7, schemaV8, schemaV9, type LegacyUserData, type UserData } from './model'
import { emptyQaWorkspace, validateWorkspace } from './qa-workspace'
import { emptyArchitectureLab, validateArchitectureLab } from './architecture-lab'
import { emptyNetworkingProgress } from './networking-progress'
import {emptyApiWorkspace} from './api-workspace'
import {emptyOpenapiWorkspace} from './openapi-workspace'
import {emptyPostmanWorkspace} from './postman-workspace'

export const storageKey = 'devacademy.progress'

export function exportData(data: UserData): string {
  return JSON.stringify(data, null, 2)
}

function decodeLegacyData(raw: string): LegacyUserData {
  let object: unknown
  try {
    object = JSON.parse(raw, (key, value: unknown) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        throw new Error('Недопустимый ключ.')
      }
      return value
    })
  } catch {
    throw new Error('Не удалось прочитать JSON резервной копии.')
  }
  if (typeof object !== 'object' || object === null || !('version' in object)) {
    throw new Error('В резервной копии отсутствует версия формата.')
  }
  // Validate the original schema before adding assessment data to old profiles.
  switch (object.version) {
    case 1: {
      const result = schemaV1.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      return { ...result.data, version: 8, postmanWorkspace:emptyPostmanWorkspace(), openapiWorkspace:emptyOpenapiWorkspace(), apiWorkspace:emptyApiWorkspace(), scores: {}, exams: [], qaWorkspace: emptyQaWorkspace(), architectureLab: emptyArchitectureLab(), networkingLab:emptyNetworkingProgress() }
    }
    case 2: {
      const result = schemaV2.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      return { ...result.data, version: 8, postmanWorkspace:emptyPostmanWorkspace(), openapiWorkspace:emptyOpenapiWorkspace(), apiWorkspace:emptyApiWorkspace(), qaWorkspace: emptyQaWorkspace(), architectureLab: emptyArchitectureLab(), networkingLab:emptyNetworkingProgress() }
    }
    case 3: {
      const result = schemaV3.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      if (validateWorkspace(result.data.qaWorkspace).length) throw new Error('Резервная копия содержит ссылки на отсутствующие объекты рабочего пространства.')
      return { ...result.data, version: 8, postmanWorkspace:emptyPostmanWorkspace(), openapiWorkspace:emptyOpenapiWorkspace(), apiWorkspace:emptyApiWorkspace(), architectureLab: emptyArchitectureLab(), networkingLab:emptyNetworkingProgress() }
    }
    case 4: {
      const result = schemaV4.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      if (validateWorkspace(result.data.qaWorkspace).length) throw new Error('Резервная копия содержит ссылки на отсутствующие объекты рабочего пространства.')
      if (validateArchitectureLab(result.data.architectureLab, new Set(result.data.qaWorkspace.projects.map(project=>project.id)), result.data.qaWorkspace).length) throw new Error('Резервная копия содержит некорректные связи архитектурной схемы или QA Workspace.')
      return { ...result.data, version:8,postmanWorkspace:emptyPostmanWorkspace(),openapiWorkspace:emptyOpenapiWorkspace(), apiWorkspace:emptyApiWorkspace(), networkingLab:emptyNetworkingProgress() }
    }
    case 5:
    case 6:
    case 7:
    case 8: {
      const result = (object.version===5?schemaV5:object.version===6?schemaV6:object.version===7?schemaV7:schemaV8).safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      if (validateWorkspace(result.data.qaWorkspace).length) throw new Error('Резервная копия содержит ссылки на отсутствующие объекты рабочего пространства.')
      if (validateArchitectureLab(result.data.architectureLab, new Set(result.data.qaWorkspace.projects.map(project=>project.id)), result.data.qaWorkspace).length) throw new Error('Резервная копия содержит некорректные связи архитектурной схемы или QA Workspace.')
      return schemaV8.parse({...result.data,version:8,postmanWorkspace:object.version===8?(result.data as {postmanWorkspace:unknown}).postmanWorkspace:emptyPostmanWorkspace(),apiWorkspace:object.version===5?emptyApiWorkspace():(result.data as {apiWorkspace:unknown}).apiWorkspace,openapiWorkspace:object.version>=7?(result.data as {openapiWorkspace:unknown}).openapiWorkspace:emptyOpenapiWorkspace()})
    }
    default:
      throw new Error('Эта версия резервной копии не поддерживается.')
  }
}

export function decodeData(raw:string):UserData {
 let object:unknown
 try{object=JSON.parse(raw,(key,value:unknown)=>{if(['__proto__','constructor','prototype'].includes(key))throw new Error('Недопустимый ключ');return value})}catch{throw new Error('Не удалось прочитать JSON резервной копии.')}
 if(object&&typeof object==='object'&&'version' in object&&object.version===9){
  const parsed=schemaV9.safeParse(object)
  if(!parsed.success)throw new Error('Проверьте структуру данных резервной копии.')
  // Reuse released workspace/link validation; never infer independence for legacy task results.
  decodeLegacyData(JSON.stringify({...parsed.data,version:8}))
  return parsed.data
 }
 const previous=decodeLegacyData(raw)
 return {...previous,version:9,learningProgress:emptyLearningProgress()}
}
export interface ProgressRepository {
  readLegacyGuide?(key:string):string|null
  read(): string | null
  write(raw: string): void
  subscribe(onChange: () => void): () => void
  withWriteLock?(write: () => void): Promise<void>
}

export function localProgressRepository(): ProgressRepository {
  return {
    readLegacyGuide: key => window.localStorage.getItem(key),
    read: () => window.localStorage.getItem(storageKey),
    write: (raw) => window.localStorage.setItem(storageKey, raw),
    subscribe(onChange) {
      if (typeof window === 'undefined') return () => {}
      const onStorage = (event: StorageEvent) => {
        if (event.key === storageKey || event.key === null) onChange()
      }
      window.addEventListener('storage', onStorage)
      return () => window.removeEventListener('storage', onStorage)
    },
    withWriteLock:
      typeof navigator !== 'undefined' && navigator.locks
        ? (write) => navigator.locks.request(storageKey, write)
        : undefined,
  }
}
