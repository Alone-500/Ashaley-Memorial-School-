import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'

export default function Footer() {
  const { content } = useSiteContent(['contact_phone', 'contact_address', 'contact_whatsapp'])

  return (
    <footer className="bg-violet-deep text-white text-center px-5 py-8 text-base leading-relaxed">
      <img
        src="/crest.png"
        alt="Ashaley Memorial School Complex crest"
        className="w-14 h-14 mx-auto mb-3"
      />
      <Link to="/admin" className="font-display font-bold text-lg mb-2 block no-underline text-white">
        Ashaley Memorial School Complex
      </Link>
      <div>{content.contact_address || 'A205 Mensah Road, Ashaiman'}</div>
      <div className="mt-1">
        {content.contact_phone || '+233 54 696 0899'}
        {content.contact_whatsapp && (
          <>
            {' '}·{' '}
            <a href={`https://wa.me/${content.contact_whatsapp}`} className="underline">
              WhatsApp
            </a>
          </>
        )}
      </div>
      <div className="mt-4 text-sm opacity-90">"With God We Can"</div>
    </footer>
  )
}
