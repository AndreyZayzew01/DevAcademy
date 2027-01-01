import { useEffect, useRef } from 'react'
import { EditorState, Compartment } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { defaultHighlightStyle, syntaxHighlighting, bracketMatching } from '@codemirror/language'
import { PostgreSQL, sql } from '@codemirror/lang-sql'
import { oneDark } from '@codemirror/theme-one-dark'
export function Editor(props: {
  value: string
  onChange: (s: string) => void
  run: (check: boolean) => void
  pos?: number
}) {
  const host = useRef<HTMLDivElement>(null),
    view = useRef<EditorView | null>(null),
    latest = useRef(props)
  latest.current = props
  useEffect(() => {
    const theme = new Compartment()
    const mode = () =>
      document.documentElement.dataset.theme === 'dark'
        ? oneDark
        : syntaxHighlighting(defaultHighlightStyle)
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: latest.current.value,
        extensions: [
          lineNumbers(),
          EditorView.lineWrapping,
          history(),
          highlightActiveLine(),
          bracketMatching(),
          sql({ dialect: PostgreSQL }),
          theme.of(mode()),
          EditorView.contentAttributes.of({ 'aria-label': 'SQL-запрос' }),
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                latest.current.run(false)
                return true
              },
            },
            {
              key: 'Mod-Shift-Enter',
              run: () => {
                latest.current.run(true)
                return true
              },
            },
            ...defaultKeymap,
            ...historyKeymap,
            indentWithTab,
          ]),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString())
          }),
        ],
      }),
    })
    view.current = v
    const observer = new MutationObserver(() => v.dispatch({ effects: theme.reconfigure(mode()) }))
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    })
    return () => {
      observer.disconnect()
      v.destroy()
      view.current = null
    }
  }, [])
  useEffect(() => {
    const v = view.current
    if (v && props.value !== v.state.doc.toString())
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: props.value } })
  }, [props.value])
  useEffect(() => {
    const v = view.current
    if (v && props.pos !== undefined)
      v.dispatch({
        selection: { anchor: Math.min(props.pos, v.state.doc.length) },
        scrollIntoView: true,
      })
  }, [props.pos])
  return <div ref={host} className="sql-editor" />
}
