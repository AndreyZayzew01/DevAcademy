import { Suspense, useEffect, useRef, useState } from 'react'
import { Button, LoadingSkeleton } from '@/shared/ui'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  BarChart3,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleUserRound,
  CodeXml,
  FilePenLine,
  GraduationCap,
  House,
  Layers3,
  Menu,
  MessagesSquare,
  Moon,
  PanelLeft,
  Repeat2,
  Route,
  Settings2,
  Sun,
  X,
} from 'lucide-react'
import { useProgress } from '@/domain'
import { tracks } from '@/content/catalog-summary'

const groups = [
  {
    title: 'Обучение',
    items: [
      { url: '/', name: 'Главная', icon: House },
      { url: '/roadmap', name: 'Карта обучения', icon: Route },
      { url: '/modules', name: 'Учебные модули', icon: Layers3 },
      { url: '/knowledge', name: 'Справочник', icon: BookOpen },
      { url: '/practice', name: 'Практика', icon: CodeXml },
      { url: '/questions', name: 'Банк вопросов', icon: MessagesSquare },
    ],
  },
  {
    title: 'Личное пространство',
    items: [
      { url: '/review', name: 'Повторение', icon: Repeat2 },
      { url: '/favorites', name: 'Избранное', icon: Bookmark },
      { url: '/notes', name: 'Конспекты', icon: FilePenLine },
      { url: '/statistics', name: 'Статистика', icon: BarChart3 },
    ],
  },
]
export function Shell() {
  const { data, error, setTheme } = useProgress(),
    location = useLocation()
  const [closed, setClosed] = useState(false),
    [mobile, setMobile] = useState(false),
    [track, setTrack] = useState(false)
  const trackArea = useRef<HTMLDivElement>(null),
    menu = useRef<HTMLButtonElement>(null),
    close = useRef<HTMLButtonElement>(null),
    sidebar = useRef<HTMLElement>(null),
    trackTrigger = useRef<HTMLButtonElement>(null)
  const page =
    groups
      .flatMap((g) => g.items)
      .find((i) => (i.url === '/' ? location.pathname === '/' : location.pathname.startsWith(i.url)))
      ?.name ??
    (location.pathname.startsWith('/lessons/')
      ? 'Урок'
      : location.pathname === '/settings'
        ? 'Настройки'
        : location.pathname === '/playground/sql' ? 'SQL-тренажёр' : 'Страница')
  useEffect(() => {
    document.documentElement.dataset.theme = data.theme
    document.documentElement.style.colorScheme = data.theme
  }, [data.theme])
  useEffect(() => {
    setTrack(false)
    setMobile(false)
    window.scrollTo(0, 0)
    document.title = page + ' · DevAcademy'
  }, [location.pathname, page])
  useEffect(() => {
    if (mobile) close.current?.focus()
  }, [mobile])
  useEffect(() => {
    function click(e: PointerEvent) {
      if (!trackArea.current?.contains(e.target as Node)) setTrack(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (track) {
          setTrack(false)
          trackTrigger.current?.focus()
        }
        if (mobile) {
          setMobile(false)
          menu.current?.focus()
        }
      }
      if (mobile && e.key === 'Tab') {
        const links = sidebar.current?.querySelectorAll<HTMLElement>('a[href],button.mobile-close')
        if (!links?.length) return
        if (e.shiftKey && document.activeElement === links[0]) {
          e.preventDefault()
          links[links.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === links[links.length - 1]) {
          e.preventDefault()
          links[0].focus()
        }
      }
    }
    document.addEventListener('pointerdown', click)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', click)
      document.removeEventListener('keydown', key)
    }
  }, [mobile, track])
  return (
    <div className={'shell' + (closed ? ' collapsed' : '') + (mobile ? ' menu-open' : '')}>
      <a className="skip-link" href="#main">
        Перейти к содержимому
      </a>
      {mobile && (
        <Button variant="plain"
          className="scrim"
          aria-label="Закрыть навигацию"
          onClick={() => {
            setMobile(false)
            menu.current?.focus()
          }}
        />
      )}
      <aside className="sidebar" ref={sidebar} aria-label="Боковая панель">
        <Link className="brand" to="/" aria-label="DevAcademy, главная">
          <span className="brand-mark">
            <GraduationCap size={25} strokeWidth={1.8} />
          </span>
          <span className="brand-name">
            Dev<span>Academy</span>
          </span>
        </Link>
        <Button variant="icon"
          ref={close}
          className="mobile-close"
          aria-label="Закрыть меню"
          onClick={() => {
            setMobile(false)
            menu.current?.focus()
          }}
        >
          <X size={19} />
        </Button>
        <nav className="navigation" aria-label="Главное меню">
          {groups.map((g) => (
            <div className="nav-group" key={g.title}>
              <h2>{g.title}</h2>
              {g.items.map(({ url, name, icon: Icon }) => (
                <NavLink end={url === '/'} key={url} to={url} title={name} aria-label={name}>
                  <Icon size={19} strokeWidth={1.75} />
                  <span>{name}</span>
                </NavLink>
              ))}
            </div>
          ))}
          <div className="nav-group settings-nav">
            <NavLink to="/settings" aria-label="Настройки" title="Настройки">
              <Settings2 size={19} />
              <span>Настройки</span>
            </NavLink>
          </div>
        </nav>
        <div className="sidebar-foot">
          <Button variant="plain"
            className="collapse-btn"
            onClick={() => setClosed(!closed)}
            aria-label={closed ? 'Развернуть меню' : 'Свернуть меню'}
            title={closed ? 'Развернуть меню' : 'Свернуть меню'}
          >
            {closed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}
            <span>Свернуть меню</span>
          </Button>
          <div className="profile">
            <span className="avatar">
              <CircleUserRound size={22} />
            </span>
            <div>
              <strong>Личный профиль</strong>
              <small>На этом устройстве</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <Button variant="icon"
              className="mobile-trigger"
              ref={menu}
              onClick={() => setMobile(true)}
              aria-label="Открыть меню"
            >
              <Menu size={22} />
            </Button>
            <PanelLeft size={16} className="crumb-icon" />
            <span>Платформа</span>
            <ChevronRight size={13} />
            <strong>{page}</strong>
          </div>
          <div className="top-tools">
            <div ref={trackArea} className="track-control">
              <Button variant="plain"
                className="track-button"
                ref={trackTrigger}
                aria-expanded={track}
                onClick={() => setTrack(!track)}
              >
                <i className="live-dot" />
                QA / AQA Engineer
                <ChevronDown size={14} />
              </Button>
              {track && (
                <div className="track-popup">
                  <strong>Направление обучения</strong>
                  {tracks.map((t) =>
                    t.available ? (
                      <Button variant="plain" key={t.id} onClick={() => setTrack(false)}>
                        <span>{t.title}</span>
                        <Check size={16} />
                      </Button>
                    ) : (
                      <div key={t.id}>
                        <span>{t.title}</span>
                        <small>В планах</small>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
            <span className="tool-divider" />
            <Button variant="icon"
              className="theme-btn"
              aria-label={data.theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
              title={data.theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
              onClick={() => setTheme(data.theme === 'light' ? 'dark' : 'light')}
            >
              {data.theme === 'light' ? <Sun size={19} /> : <Moon size={19} />}
            </Button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="main">
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          <Suspense fallback={<LoadingSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
