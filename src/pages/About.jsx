import { useSiteContent } from '../lib/useSiteContent'

// The history text is the school's real content, seeded into site_content
// (key: 'about_history') via the seed SQL — editable by the principal from
// here on. The fallback text below only shows if that row is ever empty.
const FALLBACK_HISTORY = `Ashaley Memorial School Complex, formerly known as Home Care Academy, was established in 2010 with the vision of providing young learners with quality education, essential skills and opportunities to discover and develop their potential.

The school began its journey with 29 learners in the Creche and Nursery levels. With dedication from management and teachers, the school gradually gained the confidence of parents and the surrounding community, resulting in a steady increase in enrolment.

In 2014, the school expanded its academic levels to include Basic 1 to Basic 3, creating an opportunity for learners who started at the early childhood level to continue their education within the school.

By 2017, the school had reached another important milestone when it produced its first batch of Basic 6 graduates who progressed to the Junior High School level.

In 2018, Ashaley Memorial School Complex presented its first candidates for the Basic Education Certificate Examination (BECE).

Today, the school continues to pursue its vision of nurturing young learners and helping them develop the knowledge, skills, confidence and character needed to achieve their goals in the future.`

export default function About() {
  const { content } = useSiteContent(['about_history', 'about_mission'])
  const history = content.about_history || FALLBACK_HISTORY

  return (
    <div className="page-section">
      <h1 className="text-3xl mb-6">About Us</h1>

      <img
        src="/school-building.jpg"
        alt="Ashaley Memorial School Complex building"
        className="rounded-lg border-2 border-violet w-full aspect-[16/9] object-cover mb-8"
      />

      <h2 className="text-2xl mb-4">Our History</h2>
      <div className="space-y-4 text-lg leading-relaxed">
        {history.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      <div className="plain-card mt-8 bg-cream/30">
        <p className="text-xl font-display font-bold text-violet-deep text-center">
          "With God We Can"
        </p>
      </div>
    </div>
  )
}
