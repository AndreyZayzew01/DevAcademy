import { Button } from '@/shared/ui'
import { Bookmark } from 'lucide-react'
import { useProgress } from '@/domain'

export function Favorite({ id, name }: { id: string; name: string }) {
  const active = useProgress((state) => state.data.favorites.includes(id))
  const toggle = useProgress((state) => state.toggleFavorite)
  const label = (active ? 'Убрать из избранного' : 'Добавить в избранное') + ' — ' + name
  return (
    <Button variant="icon"
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={() => toggle(id)}
    >
      <Bookmark size={18} fill={active ? 'currentColor' : 'none'} aria-hidden="true" />
    </Button>
  )
}
