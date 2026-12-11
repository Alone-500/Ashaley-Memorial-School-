// A plain, readable way to show loading/empty/error states — keeps every
// page from silently showing nothing while data loads, per the "no vague
// emptiness" principle: tell people what's happening.
export default function StateMessage({ type = 'loading', children }) {
  const styles = {
    loading: 'text-sk-mid',
    empty: 'text-sk-soft',
    error: 'text-red-800',
  }
  return (
    <p className={`text-base py-10 text-center ${styles[type]}`}>
      {children}
    </p>
  )
}
