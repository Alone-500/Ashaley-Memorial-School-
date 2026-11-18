import { Link } from 'react-router-dom'
import { useSiteContent } from '../lib/useSiteContent'

export default function Footer() {
  const { content } = useSiteContent(['contact_phone', 'contact_address', 'contact_whatsapp'])

  return (
    <footer className="sk-sweep relative text-[#E3D8F6] text-center px-5 pt-14 pb-10 rounded-t-[32px] md:rounded-t-[56px] bg-gradient-to-br from-[#512898] via-[#2b2578] to-[#152458]">
      <div className="container-sk flex flex-col items-center">
        <img
          src="/crest.png"
          alt="Ashaley Memorial School Complex crest"
          className="h-20 w-auto mb-4 object-contain [filter:drop-shadow(0_0_1.5px_#fff)_drop-shadow(0_0_1.5px_#fff)]"
        />
        <Link
          to="/admin"
          className="font-serif font-semibold text-[22px] mb-4 block no-underline text-white tracking-tight"
        >
          Ashaley Memorial School Complex
        </Link>
        <div className="text-[14px] leading-[1.8] text-[#c9bdea]">
          {content.contact_address || 'A205 Mensah Road, Ashaiman'}
        </div>
        <div className="mt-1 text-[14px] leading-[1.8] text-[#E3D8F6]">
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
        <div className="w-full mt-8 pt-6 border-t border-white/10 font-serif italic text-[18px] text-[#F4C95A]">
          "With God We Can"
        </div>
      </div>
    </footer>
  )
}
