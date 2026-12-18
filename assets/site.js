'use strict';
(() => {
  const one = (selector, parent=document) => parent.querySelector(selector);
  const all = (selector, parent=document) => [...parent.querySelectorAll(selector)];
  const menu = one('#menu');
  const nav = one('#nav');
  function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('open',open);
  }
  menu.addEventListener('click',()=> toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('click',e => {
    if (!menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  window.matchMedia('(min-width:991px)').addEventListener('change',()=>toggleMenu(false));
  function swipe(el, onMove) {
    let start;
    el.addEventListener('touchstart',e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },{passive:true});
    el.addEventListener('touchend', e => {
      if (!start) return;
      const dx = start.clientX - e.changedTouches[0].clientX;
      const dy = start.clientY - e.changedTouches[0].clientY;
      if (Math.abs(dx)>60 && Math.abs(dx)>1.5*Math.abs(dy)) onMove(Math.sign(dx));
      start=null;
    },{passive:true});
  }
  const hero = one('.hero');
  if (hero) {
    let current = 0;
    const slides=all('.hero-img'), dots=all('[data-slide]');
    const display = i => {
      current=(i+slides.length)%slides.length;
      slides.forEach((el,k)=>{
        el.classList.toggle('shown',k===current);
        el.setAttribute('aria-hidden',String(k!==current));
        dots[k].setAttribute('aria-pressed',String(k===current));
      });
    };
    all('[data-hero]').forEach(b=>b.addEventListener('click',()=>display(current+Number(b.dataset.hero))));
    dots.forEach((b,i)=>b.addEventListener('click',()=>display(i)));
    swipe(hero,x=>display(current+x));
    hero.addEventListener('keydown',e=>{
      if (e.key==='ArrowLeft') display(current-1);
      if (e.key==='ArrowRight') display(current+1);
    });
    display(0);
  }
  const useHash = (buttons,key,apply) => {
    const get = () => {
      const found=buttons.find(b=>b.dataset[key] === location.hash.slice(1)) || buttons[0];
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===found)));
      apply(found.dataset[key]);
    };
    buttons.forEach(b=>b.addEventListener('click',()=>{
      if (b.getAttribute('aria-pressed')!=='true') location.hash=b.dataset[key];
    }));
    get();
    window.addEventListener('hashchange',get);
  };
  const photos = all('[data-img]');
  const filters = all('[data-filter]');
  if(filters.length) useHash(filters,'filter',cat=>{
    photos.forEach(b=>b.hidden=cat!=='todas' && b.dataset.group!==cat);
  });
  const modal=one('#lightbox');
  if (modal) {
    const large=one('#large');
    const caption=one('figcaption',modal);
    let current;
    function showImage(el) {
      if (!el) return;
      current=el;
      large.src=one('img',el).src;
      large.alt=one('img',el).alt;
      const credit=document.createElement('span');
      credit.textContent='Foto via '+el.dataset.credit;
      caption.replaceChildren(large.alt,credit);
      if(!modal.open) modal.showModal();
    }
    function change(n) {
      const visible=photos.filter(el=>!el.hidden);
      showImage(visible[(visible.indexOf(current)+n+visible.length)%visible.length]);
    }
    photos.forEach(b=>b.addEventListener('click',()=>showImage(b)));
    all('[data-view]').forEach(b=>b.addEventListener('click',()=>change(Number(b.dataset.view))));
    one('.dismiss',modal).addEventListener('click',()=>modal.close());
    modal.addEventListener('click',e=>{
      if(e.target.classList.contains('viewer')) modal.close();
    });
    modal.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft') change(-1);
      if(e.key==='ArrowRight') change(1);
    });
    swipe(modal,change);
    window.addEventListener('hashchange',()=>modal.close());
  }
  async function copy(text,btn) {
    const label=one('span',btn);
    const note=one('.copy-note',btn.parentElement.parentElement);
    const old=label.textContent;
    if(!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      btn.disabled=true;
      label.textContent='Copiado!';
      note.textContent='Texto copiado.';
      setTimeout(()=>{label.textContent=old;btn.disabled=false;note.textContent='';},2400);
    } catch {
      if (one('#message')) {
        one('#message').select();
        note.textContent='Use a opção Copiar do aparelho para copiar a mensagem selecionada.';
      } else {
        const addr=one('address');
        const range=document.createRange();
        range.selectNodeContents(addr);
        const sel=getSelection();
        sel.removeAllRanges(); sel.addRange(range);
        note.textContent='Selecione Copiar no aparelho para guardar o endereço.';
      }
    }
  }
  const address=one('[data-copy]');
  if(address) address.addEventListener('click',()=>copy(address.dataset.copy,address));
  const form=one('#inquiry');
  if(!form) return;
  const checkin=one('#arrival'),checkout=one('#departure'),time=one('#time');
  const guests=one('#guests'),message=one('#message'),comments=one('#comments');
  const send=one('#send'),result=one('#result'),nights=one('#nights');
  const iso=d=>d.toISOString().slice(0,10);
  const today=()=>{
    const d=new Date();
    return iso(new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())));
  };
  const format=val=>val.split('-').reverse().join('/');
  let staying=true;
  const day=86400000;
  let count=0;
  function dates() {
    checkin.min=today();
    const start=checkin.valueAsNumber;
    const first=Number.isFinite(start) ? start : Date.parse(today());
    checkout.min=iso(new Date(first+day));
    count=(checkout.valueAsNumber-start)/day;
    checkout.setCustomValidity(staying && count<=0?'Escolha uma data de saída posterior à entrada.':'');
    nights.textContent=staying && count>0 ? 'Estadia de '+count+(count===1?' noite':' noites'):'';
    time.setCustomValidity('');
    if(!staying && checkin.value===today() && time.value){
      const now=new Date();
      if(time.valueAsNumber<= (now.getHours()*60+now.getMinutes())*60000) time.setCustomValidity('Escolha um horário que ainda não passou.');
    }
  }
  function edit() {
    result.hidden=true; form.hidden=false;
    send.removeAttribute('href');
    dates();
  }
  useHash(all('[data-mode]'),'mode',value=>{
    staying=value==='chales';
    one('#inquiry-title').textContent=staying?'Consultar hospedagem':'Consultar uma mesa';
    one('#date-name').textContent=staying?'Entrada':'Dia da visita';
    one('#qty-name').textContent=staying?'Número de hóspedes':'Número de pessoas';
    one('#exit-label').hidden=!staying;
    checkout.disabled=!staying;
    one('#hour-label').hidden=staying;
    time.disabled=staying;
    time.required=!staying;
    comments.placeholder=staying?'Ex. Gostaria de saber o que está incluído na diária.':'Ex. Gostaria de conhecer as opções sem carne.';
    comments.value='';
    one('#help').textContent=staying?'A mensagem abre no WhatsApp para você enviar. Se o número não estiver disponível no aplicativo, ligue para os chalés.':'O aplicativo de e-mail abrirá com o texto pronto. Se preferir, ligue para o restaurante.';
    send.textContent=staying?'Abrir no WhatsApp':'Abrir no e-mail';
    edit();
  });
  function setLink(){
    const text=encodeURIComponent(message.value.trim());
    if (!text) { send.removeAttribute('href'); send.setAttribute('aria-disabled','true'); return; }
    send.removeAttribute('aria-disabled');
    if(staying) {
      send.href='https://wa.me/5531987537733?text='+text;
      send.target='_blank'; send.rel='noopener noreferrer';
    } else {
      send.href='mailto:carolmeireles@hotmail.com?subject='+encodeURIComponent('Consulta de mesa | Engenhoca Real')+'&body='+text;
      send.removeAttribute('target');
    }
  }
  message.addEventListener('input',setLink);
  [checkin,checkout,time].forEach(i=>i.addEventListener('input',dates));
  one('#edit').addEventListener('click',()=>{edit();checkin.focus()});
  one('#copy').addEventListener('click',e=>copy(message.value,e.currentTarget));
  form.addEventListener('submit',e=>{
    e.preventDefault();
    dates();
    if(!form.reportValidity()) return;
    const n=guests.valueAsNumber;
    const group=n+(n===1?' pessoa':' pessoas');
    const period=format(checkin.value);
    const request=staying
      ?'Gostaria de consultar um chalé para '+group+', de '+period+' a '+format(checkout.value)+' ('+count+(count===1?' noite':' noites')+'). Há disponibilidade? Qual é o valor da estadia e o que está incluído?'
      :'Gostaria de consultar uma mesa para '+group+' em '+period+', às '+time.value+'. Vocês têm disponibilidade nesse horário?';
    message.value='Olá, Engenhoca Real! '+request+(comments.value.trim()?'\n\n'+comments.value.trim():'');
    setLink();
    form.hidden=true;
    result.hidden=false;
    message.focus();
    one('#inquiry-title').scrollIntoView({block:'nearest'});
  });
})();
