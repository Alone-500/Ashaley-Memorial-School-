import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'

export default function Home() {
  const { content } = useSiteContent(['hero_title', 'hero_subtitle', 'hero_photo_url'])

  return (
    <>
      <section className="px-5 py-10 md:px-10 md:py-14">
        <div className="max-w-5xl mx-auto md:grid md:grid-cols-2 md:gap-10 md:items-center">
          <div>
            <span className="eyebrow">Creche to JHS 3 · Admissions Open</span>
            <h1 className="text-3xl md:text-4xl mb-4">
              {content.hero_title || 'With God We Can'}
            </h1>
            <p className="text-lg mb-6 max-w-[42ch]">
              {content.hero_subtitle ||
                'Since 2010, nurturing young learners in Ashaiman with quality education, strong values, and a caring community.'}
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link to="/admissions" className="btn-solid">Apply for Admission</Link>
              <Link to="/contact" className="btn-outline">Visit the School</Link>
            </div>
          </div>

          <div className="mt-6 md:mt-0">
            <img
              src={content.hero_photo_url || '/school-building.jpg'}
              alt="Ashaley Memorial School Complex building"
              className="rounded-lg border-2 border-violet w-full aspect-[4/3] object-cover"
            />
          </div>
        </div>
      </section>

      <section className="page-section">
        <h2 className="mb-5">Find what you need</h2>
        <div className="flex flex-col md:flex-row gap-4">
          <Link to="/about" className="plain-card flex-1 hover:bg-cream/40">
            <h3 className="mb-2">About Us</h3>
            <p>Our history since 2010, our mission, and the people who lead the school.</p>
            <span className="inline-block mt-3 font-bold text-violet-deep underline">Read more</span>
          </Link>
          <Link to="/admissions" className="plain-card flex-1 hover:bg-cream/40">
            <h3 className="mb-2">Admissions</h3>
            <p>How to apply for your child, or apply to join our staff.</p>
            <span className="inline-block mt-3 font-bold text-violet-deep underline">Read more</span>
          </Link>
          <Link to="/news" className="plain-card flex-1 hover:bg-cream/40">
            <h3 className="mb-2">News</h3>
            <p>Updates and announcements from the school.</p>
            <span className="inline-block mt-3 font-bold text-violet-deep underline">Read more</span>
          </Link>
        </div>
      </section>
    </>
  )
}
