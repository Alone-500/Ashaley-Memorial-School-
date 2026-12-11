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
    <div className="container-sk sk-section">
      <h2 className="sk-title !mt-0 mb-8 md:mb-10">About Us</h2>

      <img
        src="/school-building.jpg"
        alt="Ashaley Memorial School Complex building"
        className="w-full aspect-[16/10] md:aspect-[16/8] object-cover mb-12 rounded-3xl shadow-[0_18px_50px_rgba(81,40,152,.18)]"
      />

      <h2 className="text-[clamp(28px,3vw,40px)] mb-5">Our History</h2>
      <div className="space-y-4 text-[15px] leading-[1.85] text-sk-soft max-w-[75ch]">
        {history.split('\n\n').map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>

      <div className="mt-12 relative sk-sweep sk-gradient-panel rounded-3xl px-6 py-10 md:py-14 text-center shadow-[0_18px_50px_rgba(81,40,152,.25)]">
        <p className="font-serif italic font-normal text-[clamp(26px,3vw,40px)] leading-[1.4] tracking-[-0.03em] text-white m-0">
          "With God We Can"
        </p>
      </div>
    </div>
  )
}
