import Social from './Social'
import Wave from './Wave'
import {content} from './content'
const markets=[
 ['Bitcoin','BTC / USD','M19 5v5m6-5v5M12 10h13c11 0 10 10 2 11 10 0 10 11-1 11H12m5-22v22m0-11h10m-8 11v5m6-5v5'],
 ['Gold','XAU / USD','M6 25l-4 10h18l-3-10zM25 25l-3 10h18l-4-10zM16 11l-4 10h18l-4-10z'],
 ['Nasdaq 100','NDX','M4 35l9-27 7 20-3 7-6-17-5 17zM22 35l9-27h7l-9 27z']
]
export default function Home(){
 return <main id="main">
 <section className="stage"><div className="frame intro">
 <div className="pitch"><div className="eyeline">Trading education</div>
 <h1>Master the<br/><em>Elliott Wave.</em></h1>
 <p>Learn to count waves and map Fibonacci levels on Bitcoin, gold and the Nasdaq 100.</p>
 <div className="actions"><a className="primary" href="/learn">Start learning <span>→</span></a><a href="/tools"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor"><rect x="2" y="1" width="14" height="16" rx="2"/><path d="M5 5h8M5 9h2m1 0h2m1 0h2M5 13h2m1 0h2m1 0h2"/></svg>Trading tools</a></div></div>
 <Wave/></div></section>
 <div className="instruments"><div className="frame">{markets.map(([name,ticker,icon],i)=><a key={name} href={'/markets?asset='+i+'#chart'}><svg aria-hidden="true" viewBox="0 0 42 42"><path d={icon} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" fill="none"/></svg><div>{name}<small>{ticker}</small></div><span>↗</span></a>)}</div></div>
 <section className="frame community">
   <div>
     <div className="eyeline">Community</div>
     <h2>Beyond the chart</h2>
     <p>Working through a wave count? Bring your chart to Discord. Include the timeframe, your labels and the price that would change your mind.</p>
   </div>
   <Social expanded/>
 </section>
 <div dangerouslySetInnerHTML={content('index')}/>
 </main>
}
