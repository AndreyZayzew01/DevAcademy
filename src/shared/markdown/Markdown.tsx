import { Button, Input } from '@/shared/ui'
import { Children, useId, useRef, useState, type ReactNode } from 'react'
import {ReaderSearch} from './ReaderSearch'
import { ArrowDown, Copy, List } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import type { ElementContent } from 'hast'

function source(node: ElementContent): string {
  return node.type === 'text'
    ? node.value
    : node.type === 'element'
      ? node.children.map(source).join('')
      : ''
}
function CodeBlock({ text, children }: { text: string; children: ReactNode }) {
  const [state, setState] = useState('Копировать код')
  return (
    <div className="code-wrapper">
      <Button variant="plain"
        className="code-copy"
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setState('Скопировано')
          } catch {
            setState('Выделите код для копирования')
          }
        }}
      >
        <Copy size={13} />
        {state}
      </Button>
      <pre>{children}</pre>
    </div>
  )
}
export function Markdown({ value, contents = false }: { value: string; contents?: boolean }) {
  const prefix = useId().replaceAll(':', '')
  const body=useRef<HTMLDivElement>(null)
  const [query,setQuery]=useState('')
  let fence:{char:string;size:number}|undefined
  const headings = contents
    ? value
        .split(/\r?\n/)
        .flatMap((line, i) => {
          const marker=line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
          if(fence){if(marker&&marker[1][0]===fence.char&&marker[1].length>=fence.size&&!marker[2].trim())fence=undefined;return []}
          if(marker){fence={char:marker[1][0],size:marker[1].length};return []}
          return /^##\s+/.test(line)?[{line:i+1,title:line.slice(3).trim().replace(/[*`]/g, '')}]:[]
        })
    : []
  const anchor = (line: number) => prefix + '-section-' + line
  return (
    <div className="study-markdown">
      {!!headings.length && (
        <details className="lesson-toc">
          <summary>
            <List size={17} />
            Оглавление урока
          </summary>
          <label className="study-field">Поиск раздела в оглавлении<Input type="search" value={query} onChange={event=>setQuery(event.target.value)}/></label>
          <ol>
            {headings.filter(h=>h.title.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru'))).map((h) => (
              <li key={h.line}>
                <a href={'#' + anchor(h.line)}>{h.title.replace(/[*`]/g, '')}</a>
              </li>
            ))}
          </ol>
          {query&&!headings.some(h=>h.title.toLocaleLowerCase('ru').includes(query.trim().toLocaleLowerCase('ru')))&&<p role="status">Разделы не найдены. Текст урока остаётся доступен ниже.</p>}
        </details>
      )}
      {contents&&<ReaderSearch root={body} text={value}/>}
      <div ref={body}><ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { plainText: ['diagram'] }]]}
        components={{
          blockquote({ node, children }) {
            const first = node?.children.find(child => child.type === 'element')
            if (!first || source(first).trim() !== 'Показать ответ') {
              return <blockquote>{children}</blockquote>
            }
            const items = Children.toArray(children)
            const marker = items.findIndex(item => typeof item !== 'string')
            return (
              <details className="lesson-toc" data-study-answer="">
                <summary>Показать ответ</summary>
                {items.slice(marker + 1)}
              </details>
            )
          },
          h2({ node, children }) {
            return <h2 id={anchor(node?.position?.start.line ?? 0)}>{children}</h2>
          },
          pre({ node, children }) {
            const code = node?.children[0]
            if (
              code?.type === 'element' &&
              code.tagName === 'code' &&
              Array.isArray(code.properties.className) &&
              code.properties.className.includes('language-diagram')
            ) {
              const steps = source(code)
                .split('\n')
                .map((step) => step.trim())
                .filter(Boolean)
              return (
                <ol className="study-diagram" aria-label="Этапы схемы">
                  {steps.map((step, index) => (
                    <li key={index}>
                      {index > 0 && <ArrowDown size={15} aria-hidden="true" />}
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )
            }
            return <CodeBlock text={code ? source(code) : ''}>{children}</CodeBlock>
          },
          table({ children }) {
            return (
              <div className="study-table-wrap">
                <table>{children}</table>
              </div>
            )
          },
        }}
      >
        {value}
      </ReactMarkdown></div>
    </div>
  )
}
