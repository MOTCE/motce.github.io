// MOTCE — six octets, deux registres de quatre colonnes sur chaque face.
(() => {
  const fr = document.documentElement.lang === 'fr'
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const query = new URLSearchParams(location.search)
  const duration = 3100
  const shouldShow = () => {
    if (reduce.matches || document.hidden || location.hash || query.has('standalone')) return false
    try {
      if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return false
      const key = 'motce.splash.at'
      if (Date.now() - Number(sessionStorage.getItem(key)) < 30*60*1000 || Math.random() >= .10) return false
      sessionStorage.setItem(key, Date.now())
      return true
    } catch { return false }
  }
  const home=document.querySelector('a.cube-brand')
  const cube=home?.querySelector('img')
  if(!cube || query.has('standalone'))return
  const t=(a,b)=>fr?a:b
  const wrapper=document.createElement('div')
  wrapper.className=home.className
  home.className='brand-home'
  home.replaceWith(wrapper)
  const replay=document.createElement('button')
  replay.type='button'
  replay.className='cube-replay'
  replay.title=t('Rejouer l’animation du cube','Replay cube animation')
  replay.setAttribute('aria-label',replay.title)
  wrapper.append(replay,home)
  function preference(){
    replay.hidden=reduce.matches
    if(reduce.matches)home.prepend(cube)
    else replay.append(cube)
  }
  preference()
  reduce.addEventListener('change',preference)
  replay.onclick=play
  if(shouldShow())play()

  function play(){
    if(reduce.matches || document.hidden)return
    const host = document.createElement('div')
    const root = host.attachShadow({mode:'open'})
    root.innerHTML = `<style>
      :host{font-family:S,Arial,sans-serif;color:#17191b}
      [hidden]{display:none!important}
      .stage{position:fixed;inset:0;z-index:2147483645;background:white;display:grid;place-items:center}
      .lockup{text-align:center;transform:translateY(-3vh)}
      svg{display:block;width:clamp(156px,min(45vw,35vh),264px);overflow:visible}
      strong{font-size:clamp(30px,min(9vw,6.8vh),51px);letter-spacing:-.052em;line-height:1;font-weight:700;display:block;margin-top:1.4vh}
      button{border:0;background:transparent;cursor:pointer;min-height:44px;padding:0 13px;color:inherit;font:600 14px S,Arial,sans-serif}
      button:hover{text-decoration:underline;text-underline-offset:4px}
      button:focus-visible{outline:3px solid #005776}
      .skip{position:absolute;top:15px;right:16px}
      @media print{.stage{display:none}}
    </style>
    <div class="stage" hidden><div class="lockup" aria-hidden="true"><svg viewBox="-10 -6 120 120" fill-rule="evenodd"></svg><strong>MOTCE</strong></div><button class="skip">${t('Passer','Skip')} ↗</button></div>`
    const $ = x=>root.querySelector(x)
    const stage=$('.stage'), svg=$('svg')
    const bytes=[77,79,67,32,80,76]
    const colors=['#00BDF2','#25B34B','#F15A22','#ED1C24']
    // Projected basis and centre of the top, left and right faces.
    const faces=[[11.5,6.5,-11.5,6.5,50,27],[11.5,6.5,0,13,26,68],[11.5,-6.5,0,13,74,68]]
    const clip=x=>Math.min(1,Math.max(0,x))
    const smooth=x=>clip(x)**2*(3-2*clip(x))
    const mix=(a,b,u)=>a+(b-a)*u
    function node(tag,parent){
      const el=document.createElementNS(svg.namespaceURI,tag)
      parent.append(el)
      return el
    }
    function square(x,y,size){
      return size<.001?'':`M${x-size/2} ${y-size/2}h${size}v${size}h-${size}Z`
    }
    const tone=(face,row)=>colors[face===0?0:row]
    const guides=node('g',svg)
    const blocks=bytes.map((byte,index)=>{
      const face=Math.floor(index/2),half=index%2
      const group=node('g',svg)
      const cells=Array.from({length:8},(_,i)=>{
        const row=2*half+Math.floor(i/4),x=i%4-1.5,y=row-1.5
        const grid=node('path',guides)
        grid.setAttribute('transform','matrix('+faces[face].join(' ')+')')
        grid.setAttribute('fill',tone(face,row))
        grid.setAttribute('d',square(x,y,.87))
        const cell=node('path',group)
        return {cell,row,x,y,on:byte&(128>>i)}
      })
      return {group,cells,face,half}
    })
    function draw(ms){
      const binary=smooth((ms-230)/360)*(1-smooth((ms-2360)/370))
      const step=Math.min(2,Math.max(0,Math.floor((ms-650)/560)))
      const elapsed=ms-650-step*560
      const flight=Math.sin(Math.PI*smooth(elapsed/530))
      guides.setAttribute('opacity',.16*flight)
      for(const {face,half,group,cells} of blocks){
        const from=(face+step)%3,to=(from+1)%3
        const u=smooth((elapsed-half*100)/430)
        const a=faces[from],b=faces[to]
        const lift=Math.sin(Math.PI*u)
        // Each 4 × 2 half travels as a unit along the outside of its shared edge.
        const basis=a.slice(0,4).map((v,i)=>mix(v,b[i],u)*(1-.09*lift))
        const [dx,dy]=[[-11,-7],[0,12],[11,-7]][from]
        const X=mix(a[4],b[4],u)+dx*lift,Y=mix(a[5],b[5],u)+dy*lift
        group.setAttribute('transform','matrix('+[...basis,X,Y].join(' ')+')')
        for(const {cell,row,x,y,on} of cells){
          const width=on?mix(.87,.88,binary):.87*(1-binary)
          cell.setAttribute('d',square(x,y,width)+(on?square(x,y,.57*(1-binary)):''))
          cell.setAttribute('fill',tone(u<.5?from:to,row))
        }
      }
      stage.style.opacity=1-smooth((ms-2810)/290)
    }
    let frame
    const start=performance.now()
    function dismiss(){
      cancelAnimationFrame(frame)
      host.remove()
      document.removeEventListener('keydown',dismiss)
      document.removeEventListener('visibilitychange',dismiss)
      window.removeEventListener('pagehide',dismiss)
      reduce.removeEventListener('change',dismiss)
    }
    function tick(now){
      const elapsed=now-start
      if(elapsed>=duration)return dismiss()
      draw(Math.max(0,elapsed))
      frame=requestAnimationFrame(tick)
    }
    document.addEventListener('keydown',dismiss)
    document.addEventListener('visibilitychange',dismiss)
    window.addEventListener('pagehide',dismiss)
    reduce.addEventListener('change',dismiss)
    stage.addEventListener('click',dismiss)
    stage.addEventListener('wheel',dismiss,{passive:true})
    stage.addEventListener('touchmove',dismiss,{passive:true})
    stage.hidden=false
    draw(0)
    document.body.prepend(host)
    frame=requestAnimationFrame(tick)
  }
})()
