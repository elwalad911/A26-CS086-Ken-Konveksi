import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import TrustStrip from '../components/TrustStrip'
import Features from '../components/Features'
import Catalog from '../components/Catalog'
import PreOrder from '../components/PreOrder'
import Tracking from '../components/Tracking'
import Portfolio from '../components/Portfolio'
import Testimonials from '../components/Testimonials'
import Faq from '../components/Faq'
import CtaBanner from '../components/CtaBanner'
import Footer from '../components/Footer'
import ChatWidget from '../components/ChatWidget'

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <TrustStrip />
        <Features />
        <Catalog />
        <PreOrder />
        <Tracking />
        <Portfolio />
        <Testimonials />
        <Faq />
        <CtaBanner />
      </main>
      <Footer />
      <ChatWidget />
    </>
  )
}
