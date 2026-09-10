import { useSiteContent } from '../lib/useSiteContent'
import { IconMapPin, IconPhone, IconMessage, IconClock, IconExternal } from '../components/icons'

export default function Contact() {
  const { content } = useSiteContent([
    'contact_phone', 'contact_address', 'contact_whatsapp', 'contact_hours',
  ])

  const address = content.contact_address || 'A205 Mensah Road, Ashaiman, Greater Accra'
  const phone = content.contact_phone || '+233 54 696 0899'

  return (
    <>
      <section className="hero-banner" style={{ backgroundImage: 'url(/school-building.jpg)' }}>
        <div className="hero-overlay" />
        <div className="hero-content">
          <span className="eyebrow-light">Contact</span>
          <h1 className="text-3xl md:text-4xl text-white max-w-[18ch]">
            Get in touch with Ashaley Memorial
          </h1>
        </div>
      </section>

      <div className="page-section">
        <div className="plain-card space-y-5 max-w-lg">
          <ContactRow icon={<IconMapPin />} label="Address">
            {address}
          </ContactRow>
          <ContactRow icon={<IconPhone />} label="Phone">
            <a href={`tel:${phone.replace(/\s/g, '')}`} className="underline font-bold">
              {phone}
            </a>
          </ContactRow>
          {content.contact_whatsapp && (
            <ContactRow icon={<IconMessage />} label="WhatsApp">
              <a href={`https://wa.me/${content.contact_whatsapp}`} className="underline font-bold">
                Chat with us
              </a>
            </ContactRow>
          )}
          <ContactRow icon={<IconClock />} label="School Hours">
            {content.contact_hours || 'Monday – Friday, 6:00 AM – 4:30 PM'}
          </ContactRow>

          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-violet-deep"
          >
            View in Google Maps <IconExternal />
          </a>
        </div>

        <div className="mt-6 plain-card overflow-hidden p-0">
          <iframe
            title="School location"
            className="w-full aspect-video rounded-2xl border-0"
            loading="lazy"
            src="https://www.google.com/maps?q=Ashaley+Memorial+School+Complex,+A205+Mensah+Road,+Ashaiman&output=embed"
          />
        </div>
      </div>
    </>
  )
}

function ContactRow({ icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <span className="icon-badge shrink-0">{icon}</span>
      <div>
        <div className="font-bold text-violet-deep text-sm uppercase tracking-wide mb-1">{label}</div>
        <div className="text-lg">{children}</div>
      </div>
    </div>
  )
}
