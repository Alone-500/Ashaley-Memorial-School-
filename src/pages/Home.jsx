import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'

export default function Home() {
  const { content } = useSiteContent(['hero_title', 'hero_subtitle', 'hero_photo_url'])

  return (
    <>
      <section className="overflow-hidden">
        <div className="grid lg:grid-cols-[.95fr_1.05fr] lg:min-h-[620px]">
          <div className="px-5 sm:px-8 lg:pl-[max(48px,calc((100vw-1180px)/2))] lg:pr-16 py-14 sm:py-20 flex flex-col items-start justify-center">
            <span className="sk-eyebrow">Creche to JHS 3 · Admissions Open</span>
            <h1 className="mt-6 mb-6 font-serif font-medium text-[clamp(46px,7vw,86px)] leading-[1] tracking-[-0.06em] max-w-[670px]">
              {content.hero_title || 'With God We Can'}
            </h1>
            <p className="sk-lead max-w-[455px] m-0">
              {content.hero_subtitle ||
                'Since 2010, nurturing young learners in Ashaiman with quality education, strong values, and a caring community.'}
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 mt-8 w-full sm:w-auto">
              <Link to="/admissions" className="sk-btn">Apply for Admission <span aria-hidden="true">→</span></Link>
              <Link to="/contact" className="sk-btn sk-btn-outline">Visit the School</Link>
            </div>
          </div>

          <div className="relative min-h-[320px] sm:min-h-[440px] lg:min-h-[620px] bg-[#75657b]">
            <img
              src={content.hero_photo_url || '/school-building.jpg'}
              alt="Ashaley Memorial School Complex building"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[rgba(26,13,33,.05)] from-40% to-[rgba(26,13,33,.45)]" />
          </div>
        </div>
      </section>

      <section className="sk-section">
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
