import { schemaV1, schemaV2, schemaV3, schemaV4, schemaV5, schemaV6, type UserData } from './model'
import { emptyQaWorkspace, validateWorkspace } from './qa-workspace'
import { emptyArchitectureLab, validateArchitectureLab } from './architecture-lab'
import { emptyNetworkingProgress } from './networking-progress'
import {emptyApiWorkspace} from './api-workspace'

export const storageKey = 'devacademy.progress'

export function exportData(data: UserData): string {
  return JSON.stringify(data, null, 2)
}

export function decodeData(raw: string): UserData {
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
      return { ...result.data, version: 6, apiWorkspace:emptyApiWorkspace(), scores: {}, exams: [], qaWorkspace: emptyQaWorkspace(), architectureLab: emptyArchitectureLab(), networkingLab:emptyNetworkingProgress() }
    }
    case 2: {
      const result = schemaV2.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      return { ...result.data, version: 6, apiWorkspace:emptyApiWorkspace(), qaWorkspace: emptyQaWorkspace(), architectureLab: emptyArchitectureLab(), networkingLab:emptyNetworkingProgress() }
    }
    case 3: {
      const result = schemaV3.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      if (validateWorkspace(result.data.qaWorkspace).length) throw new Error('Резервная копия содержит ссылки на отсутствующие объекты рабочего пространства.')
      return { ...result.data, version: 6, apiWorkspace:emptyApiWorkspace(), architectureLab: emptyArchitectureLab(), networkingLab:emptyNetworkingProgress() }
    }
    case 4: {
      const result = schemaV4.safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      if (validateWorkspace(result.data.qaWorkspace).length) throw new Error('Резервная копия содержит ссылки на отсутствующие объекты рабочего пространства.')
      if (validateArchitectureLab(result.data.architectureLab, new Set(result.data.qaWorkspace.projects.map(project=>project.id)), result.data.qaWorkspace).length) throw new Error('Резервная копия содержит некорректные связи архитектурной схемы или QA Workspace.')
      return { ...result.data, version:6, apiWorkspace:emptyApiWorkspace(), networkingLab:emptyNetworkingProgress() }
    }
    case 5:
    case 6: {
      const result = (object.version===5?schemaV5:schemaV6).safeParse(object)
      if (!result.success) throw new Error('Проверьте структуру данных резервной копии.')
      if (validateWorkspace(result.data.qaWorkspace).length) throw new Error('Резервная копия содержит ссылки на отсутствующие объекты рабочего пространства.')
      if (validateArchitectureLab(result.data.architectureLab, new Set(result.data.qaWorkspace.projects.map(project=>project.id)), result.data.qaWorkspace).length) throw new Error('Резервная копия содержит некорректные связи архитектурной схемы или QA Workspace.')
      return object.version===5?{...result.data,version:6,apiWorkspace:emptyApiWorkspace()}:schemaV6.parse(result.data)
    }
    default:
      throw new Error('Эта версия резервной копии не поддерживается.')
  }
}

export interface ProgressRepository {
  read(): string | null
  write(raw: string): void
  subscribe(onChange: () => void): () => void
  withWriteLock?(write: () => void): Promise<void>
}

export function localProgressRepository(): ProgressRepository {
  return {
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
