// GoatCounter /count. Only the production build supplies a verified site code.
;(() => {
 const code = document.currentScript.dataset.site
 if (!code || location.origin !== 'https://motce.ca' || window !== window.top ||
     navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return
 const page = location.pathname.replace(/\/index\.html$/, '/')
 const incoming = new URLSearchParams(location.search)
 const tags = new URLSearchParams()
 for (const key of ['utm_source','utm_medium','utm_campaign']) {
  const value = incoming.get(key)
  if (value && /^[a-z0-9_-]{1,80}$/i.test(value)) tags.set(key,value)
 }
 let source = ''
 if (/^https?:\/\//i.test(document.referrer)) {
  const origin = new URL(document.referrer).origin
  if (origin !== location.origin) source = origin + '/'
 }
 function count(path, title, event=false) {
  const data = new URLSearchParams({p:path,t:title,r:source,rnd:Math.random().toString(36).slice(2)})
  if (tags.size) data.set('q','?'+tags)
  if (event) data.set('e','true')
  fetch('https://'+code+'.goatcounter.com/count?'+data, {
   mode:'no-cors',credentials:'omit',referrerPolicy:'origin',keepalive:true
  }).catch(()=>{})
 }
 count(page, document.title)
 document.addEventListener('click', e => {
  const a = e.target.closest('a[href]')
  if (!a || e.defaultPrevented) return
  if (a.protocol==='mailto:' && a.pathname==='apply@motce.ca')
   count('apply'+page,'Apply · '+document.title,true)
  else if (/\.pdf$/i.test(a.pathname) && ['motce.ca','publications.polymtl.ca'].includes(a.hostname))
   count('pdf/'+document.documentElement.lang+'/'+a.pathname.split('/').pop(),'PDF · '+a.pathname.split('/').pop(),true)
 })
})()
