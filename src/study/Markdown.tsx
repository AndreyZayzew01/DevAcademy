import { useId, useState, type ReactNode } from 'react'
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
      <button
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
      </button>
      <pre>{children}</pre>
    </div>
  )
}
export function Markdown({ value, contents = false }: { value: string; contents?: boolean }) {
  const prefix = useId().replaceAll(':', '')
  const headings = contents
    ? value
        .split(/\r?\n/)
        .flatMap((line, i) =>
          /^##\s+/.test(line) ? [{ line: i + 1, title: line.slice(3).trim() }] : [],
        )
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
          <ol>
            {headings.map((h) => (
              <li key={h.line}>
                <a href={'#' + anchor(h.line)}>{h.title.replace(/[*`]/g, '')}</a>
              </li>
            ))}
          </ol>
        </details>
      )}
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHighlight, { plainText: ['diagram'] }]]}
        components={{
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
      </ReactMarkdown>
    </div>
  )
}
