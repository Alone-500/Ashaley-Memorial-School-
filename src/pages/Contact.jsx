import { useSiteContent } from '../lib/useSiteContent'

export default function Contact() {
  const { content } = useSiteContent([
    'contact_phone', 'contact_address', 'contact_whatsapp', 'contact_hours',
  ])

  return (
    <div className="page-section">
      <h1 className="text-3xl mb-6">Contact Us</h1>

      <div className="plain-card space-y-4 max-w-lg">
        <ContactRow label="Address">
          {content.contact_address || 'A205 Mensah Road, Ashaiman, Greater Accra'}
        </ContactRow>
        <ContactRow label="Phone">
          <a href={`tel:${(content.contact_phone || '+233546960899').replace(/\s/g, '')}`} className="underline font-bold">
            {content.contact_phone || '+233 54 696 0899'}
          </a>
        </ContactRow>
        {content.contact_whatsapp && (
          <ContactRow label="WhatsApp">
            <a href={`https://wa.me/${content.contact_whatsapp}`} className="underline font-bold">
              Chat with us
            </a>
          </ContactRow>
        )}
        <ContactRow label="School Hours">
          {content.contact_hours || 'Monday – Friday, 6:00 AM – 4:30 PM'}
        </ContactRow>
      </div>

      <div className="mt-8 plain-card">
        <iframe
          title="School location"
          className="w-full aspect-video rounded-md border-0"
          loading="lazy"
          src="https://www.google.com/maps?q=Ashaley+Memorial+School+Complex,+A205+Mensah+Road,+Ashaiman&output=embed"
        />
      </div>
    </div>
  )
}

function ContactRow({ label, children }) {
  return (
    <div>
      <div className="font-bold text-violet-deep text-sm uppercase tracking-wide mb-1">{label}</div>
      <div className="text-lg">{children}</div>
    </div>
  )
}
