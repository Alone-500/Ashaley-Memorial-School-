import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'

export default function Home() {
  const { content } = useSiteContent(['hero_title', 'hero_subtitle', 'hero_photo_url'])

  return (
    <>
      <section className="relative overflow-hidden rounded-b-[32px] md:rounded-b-[56px] bg-sk-dark">
        <img
          src={content.hero_photo_url || '/school-building.jpg'}
          alt="Ashaley Memorial School Complex building"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(105deg,rgba(41,20,57,.93)_0%,rgba(74,37,105,.80)_48%,rgba(74,37,105,.28)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[rgba(41,20,57,.55)] to-transparent" />

        <div className="container-sk relative min-h-[560px] sm:min-h-[620px] lg:min-h-[700px] py-20 sm:py-24 flex flex-col items-start justify-center">
          <span className="sk-eyebrow sk-eyebrow-light">Creche to JHS 3 · Admissions Open</span>
          <h1 className="mt-6 mb-6 font-serif font-medium text-white text-[clamp(42px,11vw,92px)] leading-[1] break-words tracking-[-0.06em] max-w-[760px]">
            {content.hero_title || 'With God We Can'}
          </h1>
          <p className="max-w-[500px] m-0 text-[16px] sm:text-[18px] leading-[1.8] text-white/85">
            {content.hero_subtitle ||
              'Since 2010, nurturing young learners in Ashaiman with quality education, strong values, and a caring community.'}
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-9 w-full sm:w-auto">
            <Link to="/admissions" className="sk-btn sk-btn-light">Apply for Admission <span aria-hidden="true">→</span></Link>
            <Link to="/contact" className="sk-btn sk-btn-ghost">Visit the School</Link>
          </div>
        </div>
      </section>

      <section className="sk-section sk-tint">
        <div className="container-sk">
          <div className="mb-10 md:mb-12">
            <h2 className="sk-title !mt-0">Find what you need</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <Link to="/about" className="sk-card group">
              <h3 className="text-[25px] mb-3">About Us</h3>
              <p className="text-[14px] text-sk-soft m-0">Our history since 2010, our mission, and the people who lead the school.</p>
              <span className="sk-textlink mt-6">Read more <span aria-hidden="true">→</span></span>
            </Link>
            <Link to="/admissions" className="sk-card group">
              <h3 className="text-[25px] mb-3">Admissions</h3>
              <p className="text-[14px] text-sk-soft m-0">How to apply for your child, or apply to join our staff.</p>
              <span className="sk-textlink mt-6">Read more <span aria-hidden="true">→</span></span>
            </Link>
            <Link to="/news" className="sk-card group">
              <h3 className="text-[25px] mb-3">News</h3>
              <p className="text-[14px] text-sk-soft m-0">Updates and announcements from the school.</p>
              <span className="sk-textlink mt-6">Read more <span aria-hidden="true">→</span></span>
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
