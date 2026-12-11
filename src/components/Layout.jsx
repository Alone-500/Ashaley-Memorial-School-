import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import Footer from './Footer'
import EdgeGlow from './EdgeGlow'
import CallButton from './CallButton'

export default function Layout() {
  return (
    <div className="site min-h-screen flex flex-col">
      <EdgeGlow />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CallButton />
    </div>
  )
}
