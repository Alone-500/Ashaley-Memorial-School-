import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'
import { IconBook, IconUsers, IconNewspaper, IconArrowRight } from '../components/icons'

export default function Home() {
  const { content } = useSiteContent(['hero_title', 'hero_subtitle', 'hero_photo_url'])

  return (
    <>
      <section
        className="hero-banner"
        style={{ backgroundImage: `url(${content.hero_photo_url || '/school-building.jpg'})` }}
      >
        <div className="hero-overlay" />
        <div className="hero-content text-center flex flex-col items-center">
          <span className="eyebrow-light">Creche to JHS 3 · Admissions Open</span>
          <h1 className="text-3xl md:text-4xl mb-4 text-white max-w-[18ch]">
            {content.hero_title || 'With God We Can'}
          </h1>
          <p className="text-lg mb-8 max-w-[42ch] text-white/90">
            {content.hero_subtitle ||
              'Since 2010, nurturing young learners in Ashaiman with quality education, strong values, and a caring community.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/admissions" className="btn-solid">Apply for Admission</Link>
            <Link to="/contact" className="btn-outline">Visit the School</Link>
          </div>
        </div>
      </section>

      <section className="page-section">
        <h2 className="mb-6 text-2xl">Find what you need</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          <Link to="/about" className="feature-card">
            <span className="icon-badge"><IconBook /></span>
            <h3 className="mb-2 text-lg">About Us</h3>
            <p className="text-base">Our history since 2010, our mission, and the people who lead the school.</p>
            <span className="inline-flex items-center gap-1 mt-3 font-bold text-violet-deep">
              Read more <IconArrowRight />
            </span>
          </Link>
          <Link to="/admissions" className="feature-card">
            <span className="icon-badge"><IconUsers /></span>
            <h3 className="mb-2 text-lg">Admissions</h3>
            <p className="text-base">How to apply for your child, or apply to join our staff.</p>
            <span className="inline-flex items-center gap-1 mt-3 font-bold text-violet-deep">
              Read more <IconArrowRight />
            </span>
          </Link>
          <Link to="/news" className="feature-card">
            <span className="icon-badge"><IconNewspaper /></span>
            <h3 className="mb-2 text-lg">News</h3>
            <p className="text-base">Updates and announcements from the school.</p>
            <span className="inline-flex items-center gap-1 mt-3 font-bold text-violet-deep">
              Read more <IconArrowRight />
            </span>
          </Link>
        </div>
      </section>
    </>
  )
}
