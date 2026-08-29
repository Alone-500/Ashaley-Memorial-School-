import { useSiteContent } from '../lib/useSiteContent'

const LEVELS = [
  { group: 'Early Years', classes: ['Creche', 'Nursery 1', 'Nursery 2', 'Kindergarten 1', 'Kindergarten 2'] },
  { group: 'Primary', classes: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6'] },
  { group: 'Junior High School', classes: ['JHS 1', 'JHS 2', 'JHS 3'] },
]

export default function Academics() {
  const { content } = useSiteContent(['academics_overview'])

  return (
    <div className="page-section">
      <h1 className="text-3xl mb-6">Academics</h1>

      <p className="text-lg mb-8 max-w-[65ch]">
        {content.academics_overview ||
          'Ashaley Memorial School Complex offers a full academic journey from Creche through Junior High School (JHS 3), preparing learners for the Basic Education Certificate Examination (BECE) and beyond.'}
      </p>

      <div className="space-y-6">
        {LEVELS.map((level) => (
          <div key={level.group} className="plain-card">
            <h2 className="text-xl mb-3">{level.group}</h2>
            <div className="flex flex-wrap gap-2">
              {level.classes.map((c) => (
                <span key={c} className="bg-cream text-violet-deep font-bold text-base py-1.5 px-3 rounded-full">
                  {c}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
