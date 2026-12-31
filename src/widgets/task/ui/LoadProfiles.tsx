const profiles = [
  ['A · Load — ожидаемый уровень', '5,50 32,26 148,26 166,50'],
  ['B · Stress — рост выше ожидаемого', '5,50 45,26 75,26 100,16 135,6 166,50'],
  ['C · Spike — резкий всплеск', '5,45 74,45 78,8 93,8 97,45 166,45'],
  ['D · Endurance — длительная работа', '5,50 14,26 156,26 166,50'],
]

export function LoadProfiles() {
  return <figure>
    <figcaption>По горизонтали идёт время, по вертикали растёт нагрузка. Пунктир показывает обычный режим. Масштаб времени у каждой схемы свой.</figcaption>
    <div className="grid gap-4 sm:grid-cols-2">
      {profiles.map(([label,points])=><div key={label}>
        <strong>{label}</strong>
        <svg viewBox="0 0 172 60" width="100%" aria-hidden="true" stroke="currentColor" fill="none">
          <path d="M4 4V53H169" opacity=".55"/>
          <path d="M4 26H169" strokeDasharray="3 3" opacity=".45"/>
          <polyline points={points} strokeWidth="2.5" strokeLinejoin="round"/>
        </svg>
      </div>)}
    </div>
  </figure>
}
