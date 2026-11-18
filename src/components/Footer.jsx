import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'

export default function Footer() {
  const { content } = useSiteContent(['contact_phone', 'contact_address', 'contact_whatsapp'])

  return (
    <footer className="text-[#d4c5db] text-center px-5 pt-14 pb-10 rounded-t-[32px] md:rounded-t-[56px] bg-gradient-to-br from-[#4a2569] via-[#35194a] to-[#1c1125]">
      <div className="container-sk flex flex-col items-center">
        <img
          src="/crest.png"
          alt="Ashaley Memorial School Complex crest"
          className="w-14 h-14 mb-4 object-contain rounded-xl bg-white p-1"
        />
        <Link
          to="/admin"
          className="font-serif font-semibold text-[22px] mb-4 block no-underline text-white tracking-tight"
        >
          Ashaley Memorial School Complex
        </Link>
        <div className="text-[14px] leading-[1.8] text-[#b6a6be]">
          {content.contact_address || 'A205 Mensah Road, Ashaiman'}
        </div>
        <div className="mt-1 text-[14px] leading-[1.8] text-[#d4c5db]">
          {content.contact_phone || '+233 54 696 0899'}
          {content.contact_whatsapp && (
            <>
              {' '}·{' '}
              <a href={`https://wa.me/${content.contact_whatsapp}`} className="underline hover:text-white">
                WhatsApp
              </a>
            </>
          )}
        </div>
        <div className="w-full mt-8 pt-6 border-t border-white/10 font-serif italic text-[18px] text-[#c3afce]">
          "With God We Can"
        </div>
      </div>
    </footer>
  )
}
