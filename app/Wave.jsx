'use client'
import {useEffect,useRef,useState} from 'react'

const points=[[0,82],[23,44],[36,63],[60,19],[73,37],[91,7],[105,25]]
// Deterministic illustrative OHLC bars keep the server and client in sync.
function price(x){
 const i=points.findIndex(p=>p[0]>x)
 const [a,b]=points[i-1], [c,d]=points[i]
 const t=(x-a)/(c-a)
 return b+t*(d-b)+Math.sin(t*Math.PI)*(Math.sin(53*x)*2.7+Math.cos(x*.85)*3.4)
}
const bars=Array.from({length:96},(_,i)=>{
 const open=price(i),close=price(i+1)
 const y=Math.min(open,close)*5,h=Math.max(2,Math.abs(open-close)*5)
 return {x:i*8,y,h,wick:5+Math.sin(i*7)*4,up:open>close}
})
const lessons=[
 'The first push breaks the previous rhythm. Mark where it started.',
 'The pullback tests the move. A break beyond the start invalidates this count.',
 'Momentum often builds here. Wave 3 cannot be the shortest impulse leg.',
 'Price pauses again. In a standard impulse, wave 4 stays outside wave 1 territory.',
 'The final push completes the impulse. Watch for a shift into correction.'
]
function height(x){
 const i=points.findIndex(p=>p[0]>x)
 if(i<1)return 70
 const [a,b]=points[i-1], [c,d]=points[i]
 return b+(d-b)*(.5-.5*Math.cos(Math.PI*(x-a)/(c-a)))
}
export default function Wave(){
 const ref=useRef(null)
 const [selected,set]=useState(0)
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas.getContext('2d')
  let tilt=0,frame
  function draw(){
   const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio,2)
   canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r)
   ctx.globalCompositeOperation='lighter'
   for(let row=0;row<104;row++){
    const z=row/104,depth=1/(1.4-z*.5)
    ctx.strokeStyle='rgba(219,163,68,'+(.06+.48*Math.pow(Math.cos(8*z),8))+')'
    ctx.lineWidth=.7
    ctx.beginPath()
    for(let i=-50;i<=460;i++){
     const t=i/400
     const x=w*((t-.5)*depth+.5+z*tilt*.001)
     const y=h*(.83+.19*z+depth*(.12*Math.sin(t*8+z*4)-.1*t+.05*Math.cos(14*t-z*3)))
     ctx.lineTo(x,y)
     if(row%3===0 && i%2===0){
      ctx.fillStyle='rgba(246,203,107,.5)'
      ctx.fillRect(x,y,1,1)
     }
    }
    ctx.stroke()
   }
  }
  function move(e){
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
   tilt=(e.clientX/canvas.clientWidth-.7)*28
   cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
  }
  draw();const observer=new ResizeObserver(draw);observer.observe(canvas)
  canvas.parentElement.addEventListener('pointermove',move)
  const parent=canvas.parentElement
  return ()=>{observer.disconnect();parent.removeEventListener('pointermove',move);cancelAnimationFrame(frame)}
 },[])
 return <div className="plot"><canvas ref={ref}/><svg className="study" viewBox="0 0 800 500" preserveAspectRatio="none" aria-hidden="true">
 {[.382,.5,.618].map(r=><g key={r}>
  <path d={`M280 ${95+220*r}h470`} stroke="#ac925a" strokeOpacity=".55" strokeDasharray="4 6"/>
  <text x="754" y={100+220*r} fill="#d9be87" fontSize="14">{r.toFixed(3)}</text>
 </g>)}
 {bars.map(({x,y,h,wick,up})=><g key={x} stroke={up?'#edc67b':'#a89a80'} fill={up?'#e7bf71':'#171610'}>
  <path d={`M${x} ${y-wick}v${h+2*wick}`}/>
  <rect x={x-2.4} y={y} width="4.8" height={h}/>
 </g>)}
 <polyline points={points.slice(0,6).map(([x,y])=>[8*x,5*y].join(',')).join(' ')} stroke="#ffe3a0" strokeWidth="1.3" fill="none"/>
 </svg>
 {points.slice(1,6).map(([x,y],i)=><button key={i} style={{left:x+'%',top:y+'%'}} aria-label={'Wave '+(i+1)} aria-pressed={selected===i+1} onClick={()=>set(selected===i+1?0:i+1)}><span>{i+1}</span></button>)}
 <div className="caption" aria-live="polite">{selected?<><b>Wave {selected}</b> {lessons[selected-1]}</>:<>⊕　Explore the wave count</>}</div></div>
}
