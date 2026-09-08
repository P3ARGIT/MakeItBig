/* Optimized local WebP layers share exact sizing for the cursor mask. */
/* oxlint-disable next/no-img-element */
'use client';
import {useEffect,useRef} from 'react';

export default function HeroArtwork(){
 const frame=useRef<HTMLDivElement>(null),reveal=useRef<HTMLImageElement>(null);
 useEffect(()=>{const layer=frame.current,mask=reveal.current,hero=layer?.parentElement;if(!layer||!mask||!hero)return;
  const size=()=>{const r=hero.getBoundingClientRect();if(r.width<=600){layer.style.width='100%';layer.style.height='290px';return}const width=Math.min(r.width,(r.height-60)*1672/941);layer.style.width=width+'px';layer.style.height=width*941/1672+'px';};size();const observer=new ResizeObserver(size);observer.observe(hero);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');let raf=0;let px=0,py=0;
  const move=(event:PointerEvent)=>{if(event.pointerType!=='mouse'||reduced.matches||innerWidth<=900)return;px=event.clientX;py=event.clientY;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
   const bounds=hero.getBoundingClientRect();
   // Original amplitudes were 5px / 3px. Both are increased by exactly 30%.
   layer.style.transform=`translate(${(px/innerWidth-.5)*6.5}px,${((py-bounds.top)/bounds.height-.5)*3.9}px)`;
   const r=layer.getBoundingClientRect(),width=Math.min(r.width,r.height*1672/941),height=width*941/1672;
   const x=(px-(r.right-width))/width,y=(py-(r.bottom-height))/height;
   const overBlock=x>.59&&x<.96&&y>.10&&y<.92;
   mask.style.setProperty('--reveal-x',`${px-r.left}px`);mask.style.setProperty('--reveal-y',`${py-r.top}px`);mask.style.opacity=overBlock?'1':'0';
  });};
  const leave=()=>{cancelAnimationFrame(raf);layer.style.transform='translate(0,0)';mask.style.opacity='0';};
  hero.addEventListener('pointermove',move,{passive:true});hero.addEventListener('pointerleave',leave);reduced.addEventListener('change',leave);
  return()=>{observer.disconnect();cancelAnimationFrame(raf);hero.removeEventListener('pointermove',move);hero.removeEventListener('pointerleave',leave);reduced.removeEventListener('change',leave)};
 },[]);
 return <div ref={frame} className="hero-scene"><img className="hero-scene-image" src="/assets/hero-1672.webp" srcSet="/assets/hero-800.webp 800w, /assets/hero-1200.webp 1200w, /assets/hero-1672.webp 1672w" sizes="100vw" width="1672" height="941" alt="Orange industrial robot machining a textured white sculpture in a bright studio" fetchPriority="high"/><img ref={reveal} className="hero-scene-image hero-reveal" src="/assets/hero-endframe.webp" alt="" aria-hidden="true" width="1672" height="941" decoding="async"/></div>;
}
