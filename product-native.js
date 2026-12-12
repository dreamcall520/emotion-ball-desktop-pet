/* Coordinates visibility of the formal App views on this page. */
(()=>{
'use strict';
 const roots=[...document.querySelectorAll('[data-product-native]')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>entry.target.dataset.demoActive=String(entry.isIntersecting&&!document.hidden&&!reduced.matches)),{threshold:.1});roots.forEach(root=>observer.observe(root));}
 const sync=()=>roots.forEach(root=>root.dataset.demoActive=String(!document.hidden&&!reduced.matches&&root.getBoundingClientRect().bottom>0&&root.getBoundingClientRect().top<innerHeight));
 document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync();
 document.documentElement.dataset.nativeProductReady='true';
})();
