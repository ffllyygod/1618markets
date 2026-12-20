import Social from './Social'
import Script from 'next/script'
import config from '../site.config.json'
import '../public/assets/css/main.css'
import './style.css'
export const metadata={icons:{icon:"/assets/img/logo.svg"},title:'1618 Markets — Elliott Wave Trading',description:config.tagline}
function Navigation() {
 return <>
  <a href="/learn">Lessons</a>
  <a href="/markets">Markets</a>
  <a href="/tools">Tools</a>
  <a href="/#programs">Programs</a>
  <a href="/#about">About</a>
 </>
}

export default function Layout({children}){
 return <html lang="en"><body>
 <a className="skip" href="#main">Skip to content</a>
 <header className="mast">
   <div className="frame topbar">
     <a className="brand" href="/" aria-label="1618 Markets home">
       <img src="/assets/img/logo.svg" width="55" height="55" alt=""/>
       <span>1618<small>MARKETS</small></span>
     </a>
     <nav aria-label="Main" className="wide"><Navigation/></nav>
     <div className="connections">
       <Social/>
       <a href="/book" className="booking">Book a call <span>↗</span></a>
       <button id="menuBtn" aria-label="Open menu" aria-expanded="false" aria-controls="mnav"><span/><span/></button>
     </div>
   </div>
   <nav id="mnav" aria-label="Mobile" hidden><Navigation/><a href="/book">Book a call ↗</a></nav>
 </header>
 {children}
 <footer className="frame end"><strong>© 2026 1618 Markets</strong><Social/><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/disclaimer">Disclaimer</a><small>For education only. Trading involves risk.</small></footer>
 <script dangerouslySetInnerHTML={{__html:'window.SITE='+JSON.stringify(config)}}/><Script src="/assets/js/main.js"/>
 </body></html>
}
