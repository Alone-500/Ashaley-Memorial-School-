import { useSiteContent } from '../lib/useSiteContent'

// Floating "call the school" button (main site only). Uses the phone number
// from Website Content in the admin panel, with the school's number as backup.
export default function CallButton() {
  const { content } = useSiteContent(['contact_phone'])
  const phone = content.contact_phone || '+233 54 696 0899'
  const dial = phone.replace(/[^\d+]/g, '')

  return (
    <a
      href={`tel:${dial}`}
      aria-label={`Call the school on ${phone}`}
      className="call-fab print:hidden"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" />
      </svg>
      <span className="call-fab__label">Call us</span>
    </a>
  )
}
