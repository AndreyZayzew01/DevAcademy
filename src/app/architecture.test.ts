// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { posix } from 'node:path'
import { preProcessFile } from 'typescript'
import { expect, it } from 'vitest'

const layers = ['app', 'pages', 'widgets', 'features', 'entities', 'shared']

it('соблюдает направление зависимостей и публичные входы слайсов', () => {
  const violations: string[] = []
  for (const layer of layers) {
    const files = readdirSync('src/' + layer, { recursive: true, encoding: 'utf8' })
    for (const file of files) {
      if (!/\.tsx?$/.test(file)) continue
      const source = layer + '/' + file.replaceAll('\\', '/')
      const slice = source.split('/')[1]
      const code = readFileSync('src/' + source, 'utf8')
      for (const { fileName } of preProcessFile(code).importedFiles) {
        if (!fileName.startsWith('@/') && !fileName.startsWith('.')) continue
        const target = fileName.startsWith('@/')
          ? fileName.slice(2)
          : posix.join(posix.dirname(source), fileName)
        const [dependency, targetSlice, internal] = target.split('/')
        if (dependency === layer && (layer === 'app' || targetSlice === slice)) continue
        if (layer === 'shared' && target === 'shared/ui') continue
        if (dependency === 'domain' || dependency === 'content') {
          if (layer === 'shared') violations.push(source + ' → ' + target)
          continue
        }
        if (layers.indexOf(dependency) <= layers.indexOf(layer) || internal || !targetSlice) {
          violations.push(source + ' → ' + target)
        }
      }
    }
  }
  expect(violations).toEqual([])
})

it('создаёт элементы управления через UI Kit', () => {
  const violations: string[] = []
  for (const path of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    const file = path.replaceAll('\\', '/')
    if (!file.endsWith('.tsx') || file.endsWith('.test.tsx') || file === 'shared/ui/Controls.tsx') continue
    const source = readFileSync('src/' + file, 'utf8')
    if (/<(?:button|input|textarea|select)\b/.test(source)) violations.push(file)
  }
  expect(violations).toEqual([])
})
