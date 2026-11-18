import { useSiteContent } from '../lib/useSiteContent'

export default function Contact() {
  const { content } = useSiteContent([
    'contact_phone', 'contact_address', 'contact_whatsapp', 'contact_hours',
  ])

  return (
    <div className="container-sk sk-section">
      <h1 className="sk-title !mt-0 mb-8 md:mb-10">Contact Us</h1>

      <div className="sk-card max-w-xl !py-2 !px-6 md:!px-8">
        <ContactRow label="Address">
          {content.contact_address || 'A205 Mensah Road, Ashaiman, Greater Accra'}
        </ContactRow>
        <ContactRow label="Phone">
          <a href={`tel:${(content.contact_phone || '+233546960899').replace(/\s/g, '')}`} className="text-sk-purple font-bold no-underline hover:underline">
            {content.contact_phone || '+233 54 696 0899'}
          </a>
        </ContactRow>
        {content.contact_whatsapp && (
          <ContactRow label="WhatsApp">
            <a href={`https://wa.me/${content.contact_whatsapp}`} className="text-sk-purple font-bold no-underline hover:underline">
              Chat with us
            </a>
          </ContactRow>
        )}
        <ContactRow label="School Hours">
          {content.contact_hours || 'Monday – Friday, 6:00 AM – 4:30 PM'}
        </ContactRow>
      </div>

      <div className="mt-10 bg-white border border-[rgba(74,37,105,.1)] rounded-3xl overflow-hidden shadow-[0_10px_36px_rgba(74,37,105,.1)]">
        <iframe
          title="School location"
          className="w-full aspect-[4/3] md:aspect-video border-0 block"
          loading="lazy"
          src="https://www.google.com/maps?q=Ashaley+Memorial+School+Complex,+A205+Mensah+Road,+Ashaiman&output=embed"
        />
      </div>
    </div>
  )
}

function ContactRow({ label, children }) {
  return (
    <div className="py-5 border-t border-[rgba(74,37,105,.12)] first:border-t-0 md:flex md:justify-between md:gap-8">
      <div className="font-manrope font-extrabold text-[10px] uppercase tracking-[.16em] text-sk-mid mb-1.5 md:mb-0 md:pt-1.5">{label}</div>
      <div className="text-[16px] md:text-right min-w-0 break-words">{children}</div>
    </div>
  )
}
