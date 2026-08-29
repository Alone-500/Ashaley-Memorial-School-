// A plain, readable way to show loading/empty/error states — keeps every
// page from silently showing nothing while data loads, per the "no vague
// emptiness" principle: tell people what's happening.
export default function StateMessage({ type = 'loading', children }) {
  const styles = {
    loading: 'text-violet-deep',
    empty: 'text-ink',
    error: 'text-violet-deep',
  }
  return (
    <p className={`text-lg py-8 text-center ${styles[type]}`}>
      {children}
    </p>
  )
}
