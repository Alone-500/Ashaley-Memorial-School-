import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'
import { IconMapPin, IconPhone, IconMessage } from './icons'

export default function Footer() {
  const { content } = useSiteContent(['contact_phone', 'contact_address', 'contact_whatsapp'])

  return (
    <footer className="bg-violet-deep text-white px-5 py-10 text-base">
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center gap-4">
        <img
          src="/crest.png"
          alt="Ashaley Memorial School Complex crest"
          className="w-14 h-14"
        />
        <Link to="/admin" className="font-display font-bold text-lg no-underline text-white">
          Ashaley Memorial School Complex
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 text-white/85">
          <span className="inline-flex items-center justify-center gap-2">
            <IconMapPin className="w-4 h-4 shrink-0" />
            {content.contact_address || 'A205 Mensah Road, Ashaiman'}
          </span>
          <span className="inline-flex items-center justify-center gap-2">
            <IconPhone className="w-4 h-4 shrink-0" />
            {content.contact_phone || '+233 54 696 0899'}
          </span>
          {content.contact_whatsapp && (
            <a
              href={`https://wa.me/${content.contact_whatsapp}`}
              className="inline-flex items-center justify-center gap-2 underline"
            >
              <IconMessage className="w-4 h-4 shrink-0" />
              WhatsApp
            </a>
          )}
        </div>

        <div className="eyebrow-light">"With God We Can"</div>
      </div>
    </footer>
  )
}
