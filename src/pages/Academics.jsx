import { useSiteContent } from '../lib/useSiteContent'

const LEVELS = [
  { group: 'Early Years', classes: ['Creche', 'Nursery 1', 'Nursery 2', 'Kindergarten 1', 'Kindergarten 2'] },
  { group: 'Primary', classes: ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6'] },
  { group: 'Junior High School', classes: ['JHS 1', 'JHS 2', 'JHS 3'] },
]

export default function Academics() {
  const { content } = useSiteContent(['academics_overview'])

  return (
    <div className="container-sk sk-section">
      <h1 className="sk-title !mt-0 mb-8 md:mb-10">Academics</h1>

      <p className="sk-lead mb-10 max-w-[65ch]">
        {content.academics_overview ||
          'Ashaley Memorial School Complex offers a full academic journey from Creche through Junior High School (JHS 3), preparing learners for the Basic Education Certificate Examination (BECE) and beyond.'}
      </p>

      <div className="border-t border-[rgba(55,34,65,.15)]">
        {LEVELS.map((level) => (
          <div key={level.group} className="py-8 border-b border-[rgba(55,34,65,.15)] md:grid md:grid-cols-[.8fr_1.2fr] md:gap-10">
            <h2 className="text-[26px] mb-4 md:mb-0">{level.group}</h2>
            <div className="flex flex-wrap gap-2.5">
              {level.classes.map((c) => (
                <span key={c} className="sk-chip">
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
