/* =============================================
   TakeItOnASpin — Tinder for Cars
   Swipe right = want it. Swipe left = skip.
   See it in 3D. Buy it in seconds.
   ============================================= */
(function () {
  'use strict';

  // ===================== HELPERS =====================
  function $(id) { return document.getElementById(id); }
  function qsa(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function money(n) { return '$'+Number(n).toLocaleString('en-US'); }
  function mi(n) { return Number(n).toLocaleString('en-US')+' mi'; }
  function store(k,v) {
    if(v===undefined){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}
    try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}
  }
  function uid() { return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }

  // ===================== TOAST =====================
  function toast(msg, type) {
    const wrap = $('toasts'); if(!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast'+(type?' '+type:'');
    el.textContent = msg;
    wrap.appendChild(el);
    requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add('on')));
    setTimeout(()=>{ el.classList.remove('on'); setTimeout(()=>el.remove(),260); }, 2600);
  }

  // ===================== ROUTER =====================
  let cur = 'swipe', prev = null;

  function go(name) {
    if(name===cur) return;
    prev = cur; cur = name;
    qsa('.screen').forEach(s=>{
      const on = s.dataset.screen===name;
      s.classList.toggle('is-active',on);
      s.setAttribute('aria-hidden',on?'false':'true');
    });
    qsa('[data-screen]').forEach(b=>b.classList.toggle('is-active',b.dataset.screen===name));
    const nav = $('mobileNav');
    if(nav) nav.classList.toggle('hidden', name==='listing'||name==='sell-flow');
    if(name==='browse') renderGrid($('browseGrid'),filterCars(allCars(),'all',''));
    if(name==='saved') renderSaved();
    if(name==='profile') renderProfile();
    if(name==='swipe') initSwipe();
    window.scrollTo({top:0,behavior:'smooth'});
    setTimeout(initReveal,60);
  }

  document.addEventListener('click', e=>{
    const b = e.target.closest('[data-screen]');
    if(b && b.dataset.screen){ e.preventDefault(); go(b.dataset.screen); }
  });

  // ===================== DATA =====================
  const SAMPLES = [
    { id:'c1', make:'Porsche', model:'911 Turbo S', year:2021, price:189900, mileage:8200, body:'Sports', city:'Miami, FL',
      color:'Shark Blue', engine:'3.7L Twin-Turbo Flat-6',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Porsche_992_Turbo_S_1X7A0411.jpg/960px-Porsche_992_Turbo_S_1X7A0411.jpg',
      desc:'One owner. Carbon ceramic brakes. Full dealer history. Night Blue Metallic.', contact:'(305) 555-0192',
      sketchfabId:'877b1bc1739f4a2bb65d62fd7ffd9f75' },
    { id:'c2', make:'Ford', model:'F-150 Raptor', year:2022, price:68500, mileage:21000, body:'Truck', city:'Houston, TX',
      color:'Race Red', engine:'3.5L EcoBoost V6',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/2021_Ford_F-150_Raptor_--_11-17-2020.jpg/960px-2021_Ford_F-150_Raptor_--_11-17-2020.jpg',
      desc:'Fox suspension. 37" tires. B&O sound. No accidents. Clean title.', contact:'(713) 555-0847',
      sketchfabId:'91aedf1119724f3396dcfe87686545c1' },
    { id:'c3', make:'Tesla', model:'Model 3', year:2023, price:34900, mileage:12400, body:'Electric', city:'Los Angeles, CA',
      color:'Pearl White', engine:'Dual Motor AWD',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/2019_Tesla_Model_3_Performance_AWD_%28UK%29%2C_front_8.15.19.jpg/960px-2019_Tesla_Model_3_Performance_AWD_%28UK%29%2C_front_8.15.19.jpg',
      desc:'Long Range. White interior. Autopilot. 290 mi range. Supercharger network.', contact:'(323) 555-0314',
      sketchfabId:null },
    { id:'c4', make:'BMW', model:'M4 Competition', year:2022, price:84000, mileage:15800, body:'Sports', city:'New York, NY',
      color:'Carbon Black', engine:'3.0L Twin-Turbo Inline-6',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/2021_BMW_M4_Competition_xDrive_%28G82%29_%28facelift%2C_blue%29%2C_front_8.14.21.jpg/960px-2021_BMW_M4_Competition_xDrive_%28G82%29_%28facelift%2C_blue%29%2C_front_8.14.21.jpg',
      desc:'xDrive. Carbon fiber package. Harman Kardon. 1 owner.', contact:'(212) 555-0583',
      sketchfabId:'f8141ecd755547989c9209784b71ad43' },
    { id:'c5', make:'Land Rover', model:'Defender 110', year:2021, price:72000, mileage:34000, body:'SUV', city:'Denver, CO',
      color:'Fuji White', engine:'3.0L MHEV Inline-6',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/5/51/2020_Land_Rover_Defender_110_S_P400_AWD_Automatic_3.0_%28front_8.4.21%29.jpg/960px-2020_Land_Rover_Defender_110_S_P400_AWD_Automatic_3.0_%28front_8.4.21%29.jpg',
      desc:'Heritage edition. 3rd row. Full off-road package. Never off road.', contact:'(720) 555-0729',
      sketchfabId:'0fbbc07768a5456c9f6f8c9c7e048d28' },
    { id:'c6', make:'Honda', model:'Civic Type R', year:2023, price:42500, mileage:5600, body:'Sports', city:'Chicago, IL',
      color:'Championship White', engine:'2.0L Turbo Inline-4',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Honda_Civic_Type_R_%28FL5%29%2C_2022_Motor_Show_Brussels.jpg/960px-Honda_Civic_Type_R_%28FL5%29%2C_2022_Motor_Show_Brussels.jpg',
      desc:'6-speed manual. Track ready. Factory warranty remaining.', contact:'(312) 555-0461',
      sketchfabId:'8c9484184a2b4254aafd67418b8c18db' },
    { id:'c7', make:'Chevrolet', model:'Corvette C8', year:2022, price:76000, mileage:9800, body:'Sports', city:'Atlanta, GA',
      color:'Torch Red', engine:'6.2L V8',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/2020_Chevrolet_Corvette_Stingray_%28C8%29_--_2019_DC.jpg/960px-2020_Chevrolet_Corvette_Stingray_%28C8%29_--_2019_DC.jpg',
      desc:'3LT package. Performance exhaust. Magnetic ride. Adrenaline red interior.', contact:'(404) 555-0937',
      sketchfabId:'01d63aa7013347acbfa62bc00e0b2df6' },
    { id:'c8', make:'Toyota', model:'Camry', year:2020, price:19800, mileage:52000, body:'Sedan', city:'Phoenix, AZ',
      color:'Midnight Black', engine:'2.5L Inline-4',
      img:'https://upload.wikimedia.org/wikipedia/commons/thumb/9/95/2021_Toyota_Camry_XSE_V6_--_2020_AM_%281%29.jpg/960px-2021_Toyota_Camry_XSE_V6_--_2020_AM_%281%29.jpg',
      desc:'XSE trim. All service records. New tires. One careful owner.', contact:'(602) 555-0215',
      sketchfabId:'53f8cbf2483940fba956f4e740a3a4ae' },
  ];

  function allCars() {
    return [...SAMPLES, ...(store('tias_listings')||[])];
  }
  function getUser() { return store('tias_user'); }
  function setUser(u) { store('tias_user',u); }
  function getSaved() { return store('tias_saved')||[]; }
  function isSaved(id) { return getSaved().includes(id); }
  function toggleSave(id) {
    let s = getSaved();
    if(s.includes(id)){ s=s.filter(x=>x!==id); store('tias_saved',s); toast('Removed from saved'); }
    else { s.push(id); store('tias_saved',s); toast('Saved! ❤️','ok'); }
    return s.includes(id);
  }
  function getSkipped() { return store('tias_skipped')||[]; }
  // Skip rule: store as "id|color" so same model in a different color still shows
  function skip(car) {
    const key = car.id; // exact listing never shows again
    const colorKey = (car.make+'|'+car.model+'|'+(car.color||'')).toLowerCase();
    const s = getSkipped();
    if(!s.includes(key)) s.push(key);
    if(!s.includes(colorKey)) s.push(colorKey);
    store('tias_skipped', s);
  }
  function isSkipped(car) {
    const s = getSkipped();
    const key = car.id;
    const colorKey = (car.make+'|'+car.model+'|'+(car.color||'')).toLowerCase();
    return s.includes(key) || s.includes(colorKey);
  }
  function resetSkipped() { store('tias_skipped',[]); }

  // ===================== SWIPE CARDS =====================
  let deck = [], swipeActive = false, dragCard = null;

  function initSwipe() {
    const deck_all = allCars().filter(c => !isSkipped(c));
    deck = deck_all;
    renderDeck();
  }

  function renderDeck() {
    const stage = $('swipeStage');
    if(!stage) return;
    // Clear old cards
    qsa('.swipe-card',stage).forEach(c=>c.remove());

    if(!deck.length) {
      $('swipeEmpty').hidden = false;
      return;
    }
    $('swipeEmpty').hidden = true;

    // Render top 3 cards (back to front)
    const show = deck.slice(0, 3);
    show.reverse().forEach((car, ri) => {
      const idx = show.length - 1 - ri; // 0=top
      const card = makeSwipeCard(car, idx);
      stage.insertBefore(card, stage.firstChild);
    });
    bindTopCard();
    updateCounter();
  }

  function makeSwipeCard(car, stackIdx) {
    const el = document.createElement('div');
    el.className = 'swipe-card';
    el.dataset.carId = car.id;
    el.style.cssText = `
      z-index:${10-stackIdx};
      transform:scale(${1-stackIdx*0.04}) translateY(${stackIdx*12}px);
      transition:transform 0.3s var(--ease);
    `;

    el.innerHTML = `
      <div class="swipe-card-inner">
        <img class="swipe-card-img" src="${esc(car.img)}" alt="${esc(car.year+' '+car.make+' '+car.model)}" draggable="false" onerror="this.style.background='var(--surface-2)';this.src=''">
        <div class="swipe-gradient"></div>
        <!-- 3D badge -->
        ${car.sketchfabId ? `<button class="swipe-3d-btn" data-car-id="${esc(car.id)}" title="See in 3D">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
          3D View
        </button>` : ''}
        <!-- Like / Nope stamps -->
        <div class="swipe-stamp swipe-stamp-like">❤️ WANT IT</div>
        <div class="swipe-stamp swipe-stamp-nope">✕ SKIP</div>
        <!-- Info -->
        <div class="swipe-card-info">
          <div class="swipe-card-price">${money(car.price)}</div>
          <div class="swipe-card-name">${esc(car.year)} ${esc(car.make)} ${esc(car.model)}</div>
          <div class="swipe-card-meta">
            <span>🛣️ ${mi(car.mileage)}</span>
            <span>📍 ${esc(car.city)}</span>
            <span>⚡ ${esc(car.engine||car.body)}</span>
          </div>
          <button class="swipe-info-btn" data-view-car="${esc(car.id)}">See full details ›</button>
        </div>
      </div>
    `;
    return el;
  }

  function bindTopCard() {
    const stage = $('swipeStage');
    const card = stage && stage.querySelector('.swipe-card');
    if(!card) return;
    dragCard = card;

    let startX=0, startY=0, curX=0, curY=0, dragging=false, startTime=0;
    const SWIPE_THRESHOLD = 90;
    const ANGLE = 8;

    const getX = e => e.touches ? e.touches[0].clientX : e.clientX;
    const getY = e => e.touches ? e.touches[0].clientY : e.clientY;

    const onStart = e => {
      startX = getX(e); startY = getY(e);
      curX = 0; curY = 0;
      dragging = true; startTime = Date.now();
      card.style.transition = 'none';
    };
    const onMove = e => {
      if(!dragging) return;
      curX = getX(e) - startX;
      curY = getY(e) - startY;
      const rot = curX * ANGLE / window.innerWidth;
      card.style.transform = `translate(${curX}px,${curY*0.3}px) rotate(${rot}deg) scale(1)`;
      // Show stamps
      const like = card.querySelector('.swipe-stamp-like');
      const nope = card.querySelector('.swipe-stamp-nope');
      const ratio = Math.abs(curX) / SWIPE_THRESHOLD;
      if(curX > 0){ if(like) like.style.opacity=Math.min(ratio,1); if(nope) nope.style.opacity=0; }
      else { if(nope) nope.style.opacity=Math.min(ratio,1); if(like) like.style.opacity=0; }
    };
    const onEnd = () => {
      if(!dragging) return;
      dragging = false;
      card.style.transition = 'transform 0.4s var(--ease), opacity 0.3s ease';
      if(curX > SWIPE_THRESHOLD) {
        flyOut(card, 1);
      } else if(curX < -SWIPE_THRESHOLD) {
        flyOut(card, -1);
      } else {
        // Spring back
        card.style.transform = `scale(1) translateY(0)`;
        const like = card.querySelector('.swipe-stamp-like');
        const nope = card.querySelector('.swipe-stamp-nope');
        if(like) like.style.opacity=0;
        if(nope) nope.style.opacity=0;
      }
    };

    card.addEventListener('pointerdown', onStart, {passive:true});
    window.addEventListener('pointermove', onMove, {passive:true});
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  }

  function flyOut(card, dir) {
    const car = allCars().find(c=>c.id===card.dataset.carId);
    if(dir > 0) {
      // Right swipe — envelope animation, then save
      card.classList.add('envelope');
      if(car) { toggleSave(car.id); showMatch(car); }
    } else {
      // Left swipe — crumple animation, then skip
      card.classList.add('crumple');
      if(car) skip(car);
    }
    setTimeout(()=>{
      card.remove();
      if(deck.length) { deck.shift(); renderDeck(); }
    }, dir > 0 ? 480 : 540);
  }

  function showMatch(car) {
    const overlay = $('matchOverlay');
    const name = $('matchName');
    const price = $('matchPrice');
    if(!overlay) return;
    if(name) name.textContent = car.year+' '+car.make+' '+car.model;
    if(price) price.textContent = money(car.price);
    overlay.classList.add('on');
    setTimeout(()=>overlay.classList.remove('on'), 2600);
  }

  function updateCounter() {
    const el = $('swipeCount');
    if(el) el.textContent = deck.length + ' cars left';
  }

  // Button swipe actions
  if($('swipeLikeBtn')) $('swipeLikeBtn').addEventListener('click', ()=>{
    const card = $('swipeStage')&&$('swipeStage').querySelector('.swipe-card');
    if(card) flyOut(card,1);
  });
  if($('swipeNopeBtn')) $('swipeNopeBtn').addEventListener('click', ()=>{
    const card = $('swipeStage')&&$('swipeStage').querySelector('.swipe-card');
    if(card) flyOut(card,-1);
  });
  if($('swipeInfoBtn')) $('swipeInfoBtn').addEventListener('click', ()=>{
    const card = $('swipeStage')&&$('swipeStage').querySelector('.swipe-card');
    if(card) openListing(card.dataset.carId);
  });
  if($('swipeRestartBtn')) $('swipeRestartBtn').addEventListener('click', ()=>{
    resetSkipped(); store('tias_saved',[]); initSwipe();
  });

  // 3D view button
  document.addEventListener('click', e=>{
    const btn = e.target.closest('.swipe-3d-btn');
    if(btn){ e.stopPropagation(); open3D(btn.dataset.carId); }
  });

  function open3D(carId) {
    const car = allCars().find(c=>c.id===carId);
    if(!car||!car.sketchfabId) return;
    const modal = $('view3dModal');
    const iframe = $('sketchfabFrame');
    const title  = $('view3dTitle');
    if(!modal||!iframe) return;
    if(title) title.textContent = car.year+' '+car.make+' '+car.model;
    iframe.src = 'https://sketchfab.com/models/'+car.sketchfabId+'/embed?autostart=1&ui_controls=0&ui_infos=0&ui_stop=0&ui_watermark=0&ui_hint=0&ui_annotations=0&ui_settings=0&ui_vr=0&ui_ar=0&ui_fullscreen=0&ui_theatre=0&preload=1&camera=0&transparent=1';
    modal.classList.add('on');
  }
  if($('close3dBtn')) $('close3dBtn').addEventListener('click',()=>{
    const modal = $('view3dModal');
    const iframe = $('sketchfabFrame');
    if(modal) modal.classList.remove('on');
    if(iframe) iframe.src='';
  });

  // ===================== GRID VIEW =====================
  function filterCars(list,filter,search){
    return list.filter(car=>{
      if(filter==='suv'&&car.body!=='SUV') return false;
      if(filter==='sedan'&&car.body!=='Sedan') return false;
      if(filter==='truck'&&car.body!=='Truck') return false;
      if(filter==='sports'&&car.body!=='Sports') return false;
      if(filter==='electric'&&car.body!=='Electric') return false;
      if(filter==='under10k'&&car.price>=10000) return false;
      if(filter==='luxury'&&!['Porsche','BMW','Mercedes','Lexus','Audi','Cadillac','Maybach','Land Rover'].includes(car.make)) return false;
      if(search){const h=(car.make+' '+car.model+' '+car.year+' '+car.city).toLowerCase();if(!h.includes(search))return false;}
      return true;
    });
  }

  function gridCard(car){
    const saved=isSaved(car.id);
    return `<div class="car-grid-card reveal" data-car-id="${esc(car.id)}">
      <div style="position:relative">
        <img class="car-grid-img" src="${esc(car.img)}" alt="${esc(car.year+' '+car.make+' '+car.model)}" loading="lazy" onerror="this.style.background='var(--surface-2)';this.src=''">
        <button style="position:absolute;top:8px;right:8px;width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,0.6);border:none;display:flex;align-items:center;justify-content:center;cursor:pointer" data-save-id="${esc(car.id)}" aria-label="Save">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="${saved?'#F5A623':'none'}" stroke="${saved?'#F5A623':'white'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 000-7.78z"/></svg>
        </button>
        ${car.sketchfabId?`<button style="position:absolute;bottom:8px;left:8px;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,0.65);border:1px solid rgba(255,255,255,0.15);color:white;font-size:0.7rem;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:5px" class="swipe-3d-btn" data-car-id="${esc(car.id)}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>3D</button>`:''}
      </div>
      <div class="car-grid-body">
        <div class="car-grid-price">${money(car.price)}</div>
        <div class="car-grid-name">${esc(car.year)} ${esc(car.make)} ${esc(car.model)}</div>
        <div class="car-grid-meta"><span>🛣️ ${mi(car.mileage)}</span><span>📍 ${esc(car.city)}</span></div>
      </div>
      <div class="car-grid-footer">
        <button class="btn btn-amber btn-sm" style="flex:1" data-view-car="${esc(car.id)}">View</button>
        <button class="btn btn-outline btn-sm" data-contact-car="${esc(car.id)}">Contact</button>
      </div>
    </div>`;
  }

  function renderGrid(el,cars){
    if(!el) return;
    el.innerHTML = cars.length ? cars.map(gridCard).join('') : '<div class="empty" style="grid-column:1/-1"><div class="empty-icon">🚗</div><div class="empty-title">No cars match</div><p class="empty-text">Try different filters.</p></div>';
    initReveal();
  }

  // Browse filter
  let bFilter='all', bSearch='';
  qsa('#browseChips .chip').forEach(chip=>{
    if(chip.id==='filterOpenBtn') return;
    chip.addEventListener('click',()=>{
      qsa('#browseChips .chip').forEach(c=>c.classList.remove('is-on'));
      chip.classList.add('is-on');
      bFilter=chip.dataset.filter||'all';
      renderGrid($('browseGrid'),filterCars(allCars(),bFilter,bSearch));
    });
  });
  const bs = $('browseSearch');
  if(bs) bs.addEventListener('input',()=>{ bSearch=bs.value.trim().toLowerCase(); renderGrid($('browseGrid'),filterCars(allCars(),bFilter,bSearch)); });

  // ===================== SAVED =====================
  function renderSaved(){
    const saved=getSaved(); const all=allCars();
    const cars=all.filter(c=>saved.includes(c.id));
    const el=$('savedGrid'); const empty=$('savedEmpty');
    if(!el) return;
    if(cars.length){ el.innerHTML=cars.map(gridCard).join(''); if(empty)empty.hidden=true; }
    else{ el.innerHTML=''; if(empty)empty.hidden=false; }
    initReveal();
  }

  // ===================== LISTING DETAIL =====================
  document.addEventListener('click', e=>{
    const vb=e.target.closest('[data-view-car]');
    if(vb){ openListing(vb.dataset.viewCar); return; }
    const sb=e.target.closest('[data-save-id]');
    if(sb){ e.stopPropagation(); const nowSaved=toggleSave(sb.dataset.saveId);
      const svg=sb.querySelector('svg'); const path=sb.querySelector('path');
      if(path) path.setAttribute('fill',nowSaved?'#F5A623':'none');
      if(svg)  svg.setAttribute('stroke',nowSaved?'#F5A623':'white');
      return; }
    const cb=e.target.closest('[data-contact-car]');
    if(cb){ const car=allCars().find(c=>c.id===cb.dataset.contactCar); if(car) toast('Contact: '+car.contact); }
  });

  function openListing(id){
    const car=allCars().find(c=>c.id===id); if(!car) return;
    const content=$('detailContent'); if(!content) return;
    const saved=isSaved(id);
    content.innerHTML=`
      ${car.img?`<img class="detail-img" src="${esc(car.img)}" alt="${esc(car.year+' '+car.make+' '+car.model)}" onerror="this.style.display='none'">`:''}
      <div class="detail-price">${money(car.price)}</div>
      <div class="detail-title">${esc(car.year)} ${esc(car.make)} ${esc(car.model)}</div>
      <div class="spec-grid">
        <div class="spec-box"><div class="spec-label">Mileage</div><div class="spec-val">${mi(car.mileage)}</div></div>
        <div class="spec-box"><div class="spec-label">Year</div><div class="spec-val">${esc(car.year)}</div></div>
        <div class="spec-box"><div class="spec-label">Engine</div><div class="spec-val">${esc(car.engine||car.body||'—')}</div></div>
        <div class="spec-box"><div class="spec-label">Color</div><div class="spec-val">${esc(car.color||'—')}</div></div>
        <div class="spec-box"><div class="spec-label">Body</div><div class="spec-val">${esc(car.body||'—')}</div></div>
        <div class="spec-box"><div class="spec-label">Location</div><div class="spec-val">${esc(car.city)}</div></div>
      </div>
      ${car.desc?`<p style="color:var(--muted);line-height:1.75;margin-bottom:22px">${esc(car.desc)}</p>`:''}
      ${car.sketchfabId?`<button class="btn btn-outline btn-full swipe-3d-btn" data-car-id="${esc(id)}" style="margin-bottom:12px;gap:8px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
        See This Car in 3D
      </button>`:''}
      <div style="display:flex;flex-direction:column;gap:10px">
        <button class="btn btn-amber btn-full" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(car.contact)}').then(()=>App.toast('Copied!','ok'))">
          Contact Seller — ${esc(car.contact)}
        </button>
        <button class="btn btn-outline btn-full" data-save-id="${esc(id)}">${saved?'❤️ Saved':'♡ Save This Car'}</button>
      </div>
    `;
    go('listing');
  }
  if($('detailBack')) $('detailBack').addEventListener('click',()=>go(prev||'swipe'));

  // ===================== SELL FLOW =====================
  let sellStep=1; const sd={};
  function setSellStep(n){
    sellStep=n;
    for(let i=1;i<=4;i++){const el=$('sStep'+i);if(el)el.hidden=i!==n;}
    qsa('#stepBar .step-seg').forEach((s,i)=>{
      s.classList.toggle('done',i+1<n); s.classList.toggle('active',i+1===n);
    });
    window.scrollTo({top:0,behavior:'smooth'});
  }
  if($('sNext1'))$('sNext1').addEventListener('click',()=>{
    const y=$('sYear').value,mk=$('sMake').value.trim(),mo=$('sModel').value.trim(),p=$('sPrice').value,mi_=$('sMiles').value,c=$('sCity').value.trim();
    if(!y||!mk||!mo||!p||!mi_||!c){toast('Fill in all fields.','bad');return;}
    Object.assign(sd,{year:Number(y),make:mk,model:mo,price:Number(p),mileage:Number(mi_),city:c});
    setSellStep(2);
  });
  if($('sBack2'))$('sBack2').addEventListener('click',()=>setSellStep(1));
  if($('sNext2'))$('sNext2').addEventListener('click',()=>setSellStep(3));
  if($('sBack3'))$('sBack3').addEventListener('click',()=>setSellStep(2));
  if($('sNext3'))$('sNext3').addEventListener('click',()=>{
    const d=$('sDesc').value.trim(),ct=$('sContact').value.trim();
    if(!d||!ct){toast('Fill in description and contact.','bad');return;}
    Object.assign(sd,{desc:d,contact:ct});
    const prev=$('sPreview');
    if(prev)prev.innerHTML=`<div class="car-grid-card" style="pointer-events:none"><div class="car-grid-body"><div class="car-grid-price">${money(sd.price)}</div><div class="car-grid-name">${esc(sd.year)} ${esc(sd.make)} ${esc(sd.model)}</div><p style="color:var(--muted);font-size:0.85rem;margin-top:8px">${esc(sd.desc)}</p></div></div>`;
    setSellStep(4);
  });
  if($('sBack4'))$('sBack4').addEventListener('click',()=>setSellStep(3));
  if($('sPost'))$('sPost').addEventListener('click',()=>{
    if(!getUser()){toast('Sign in to post.','bad');openSheet($('authSheet'));return;}
    const listing={...sd,id:uid(),img:sd.img||'',body:'',sketchfabId:null,isSample:false,postedAt:Date.now()};
    const list=store('tias_listings')||[]; list.unshift(listing); store('tias_listings',list);
    toast('Listing posted!','ok');
    ['sYear','sMake','sModel','sPrice','sMiles','sCity','sDesc','sContact'].forEach(id=>{if($(id))$(id).value='';});
    setSellStep(1); go('profile');
  });
  document.addEventListener('change',e=>{
    if(!e.target.classList.contains('photo-file-inp')) return;
    Array.from(e.target.files||[]).forEach(file=>{
      const r=new FileReader(); r.onload=ev=>{
        const slot=document.createElement('div'); slot.className='photo-slot';
        const img=document.createElement('img'); img.src=ev.target.result; img.alt='Car photo';
        slot.appendChild(img); $('photoGrid').insertBefore(slot,$('photoGrid').firstChild);
        if(!sd.img) sd.img=ev.target.result;
      }; r.readAsDataURL(file);
    });
  });

  // ===================== PROFILE =====================
  function renderProfile(){
    const user=getUser();
    const out=$('pLoggedOut'),inn=$('pLoggedIn');
    if(!out||!inn) return;
    if(user){
      out.hidden=true; inn.hidden=false;
      if($('pName'))$('pName').textContent=user.name||'User';
      if($('pEmail'))$('pEmail').textContent=user.email||'';
      if($('pAvatar'))$('pAvatar').textContent=(user.name||'U')[0].toUpperCase();
      const mine=store('tias_listings')||[];
      const el=$('myGrid'),empty=$('myEmpty');
      if(el){ if(mine.length){el.innerHTML=mine.map(gridCard).join('');if(empty)empty.hidden=true;} else{el.innerHTML='';if(empty)empty.hidden=false;} }
    } else { out.hidden=false; inn.hidden=true; }
  }

  // ===================== AUTH =====================
  let authMode='signin';
  function openSheet(sh){if(sh)sh.classList.add('on');}
  function closeSheet(sh){if(sh)sh.classList.remove('on');}

  if($('signInBtn'))$('signInBtn').addEventListener('click',()=>{authMode='signin';updateAuth();openSheet($('authSheet'));});
  if($('signUpBtn'))$('signUpBtn').addEventListener('click',()=>{authMode='signup';updateAuth();openSheet($('authSheet'));});
  if($('profileTopBtn'))$('profileTopBtn').addEventListener('click',()=>go('profile'));
  if($('authClose'))$('authClose').addEventListener('click',()=>closeSheet($('authSheet')));
  $('authSheet')&&$('authSheet').addEventListener('click',e=>{if(e.target===$('authSheet'))closeSheet($('authSheet'));});
  if($('authSwitch'))$('authSwitch').addEventListener('click',()=>{authMode=authMode==='signin'?'signup':'signin';updateAuth();});
  function updateAuth(){
    const t=$('authTitle'),s=$('authSubmit'),sw=$('authSwitch');
    if(t)t.textContent=authMode==='signin'?'Sign In':'Create Account';
    if(s)s.textContent=authMode==='signin'?'Sign In':'Create Account';
    if(sw)sw.textContent=authMode==='signin'?"Don't have an account? Sign up":'Already have one? Sign in';
  }
  if($('authSubmit'))$('authSubmit').addEventListener('click',()=>{
    const em=$('authEmail').value.trim(),pw=$('authPw').value;
    if(!em||!pw){toast('Fill in email and password.','bad');return;}
    if(!em.includes('@')){toast('Enter a valid email.','bad');return;}
    if(pw.length<6){toast('Password needs 6+ characters.','bad');return;}
    setUser({email:em,name:em.split('@')[0]});
    closeSheet($('authSheet'));
    toast('Welcome back! 👋','ok');
    renderProfile();
  });
  if($('signOutBtn'))$('signOutBtn').addEventListener('click',()=>{
    store('tias_user',null); toast('Signed out.'); renderProfile();
  });

  // Filter sheet
  if($('filterOpenBtn'))$('filterOpenBtn').addEventListener('click',()=>openSheet($('filterSheet')));
  if($('fClose'))$('fClose').addEventListener('click',()=>closeSheet($('filterSheet')));
  $('filterSheet')&&$('filterSheet').addEventListener('click',e=>{if(e.target===$('filterSheet'))closeSheet($('filterSheet'));});
  let fMinP=0,fMaxP=0,fMinY=0,fMaxM=0;
  if($('fApply'))$('fApply').addEventListener('click',()=>{
    fMinP=Number($('fMinP').value)||0; fMaxP=Number($('fMaxP').value)||0;
    fMinY=Number($('fMinY').value)||0; fMaxM=Number($('fMaxM').value)||0;
    closeSheet($('filterSheet'));
    renderGrid($('browseGrid'),filterCars(allCars(),bFilter,bSearch).filter(c=>{
      if(fMinP&&c.price<fMinP)return false; if(fMaxP&&c.price>fMaxP)return false;
      if(fMinY&&c.year<fMinY)return false; if(fMaxM&&c.mileage>fMaxM)return false;
      return true;
    }));
  });
  if($('fClear'))$('fClear').addEventListener('click',()=>{
    fMinP=fMaxP=fMinY=fMaxM=0;
    ['fMinP','fMaxP','fMinY','fMaxM'].forEach(id=>{if($(id))$(id).value='';});
    closeSheet($('filterSheet')); renderGrid($('browseGrid'),filterCars(allCars(),bFilter,bSearch));
  });

  // Mobile drawer
  const drawer=$('drawer'),drawerBackdrop=$('drawerBackdrop'),drawerToggle=$('drawerToggle');
  if(drawerToggle)drawerToggle.addEventListener('click',()=>{drawer&&drawer.classList.toggle('is-open');drawerBackdrop&&drawerBackdrop.classList.toggle('is-open');});
  if(drawerBackdrop)drawerBackdrop.addEventListener('click',()=>{drawer&&drawer.classList.remove('is-open');drawerBackdrop.classList.remove('is-open');});

  // Top search
  const ts=$('topSearch');
  if(ts)ts.addEventListener('keydown',e=>{if(e.key==='Enter'){go('browse');const bs=$('browseSearch');if(bs){bs.value=ts.value;bSearch=ts.value.trim().toLowerCase();renderGrid($('browseGrid'),filterCars(allCars(),bFilter,bSearch));}}});
  const hb=$('heroSearchBtn');
  if(hb)hb.addEventListener('click',()=>{const hs=$('heroSearch');if(hs){go('browse');const bs=$('browseSearch');if(bs){bs.value=hs.value;bSearch=hs.value.trim().toLowerCase();renderGrid($('browseGrid'),filterCars(allCars(),bFilter,bSearch));}}});

  // Nav hide on scroll
  let lastY=0;
  window.addEventListener('scroll',()=>{
    const nav=$('mobileNav'); if(!nav)return;
    const y=window.scrollY;
    if(y>lastY+10&&y>80) nav.classList.add('hidden');
    else if(y<lastY-6) nav.classList.remove('hidden');
    lastY=y;
  },{passive:true});

  // ===================== SCROLL REVEAL =====================
  function initReveal(){
    if(!window.IntersectionObserver){qsa('.reveal').forEach(e=>e.classList.add('on'));return;}
    const obs=new IntersectionObserver(entries=>{
      entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');obs.unobserve(e.target);}});
    },{threshold:0.06,rootMargin:'0px 0px -20px 0px'});
    qsa('.reveal:not(.on)').forEach(el=>obs.observe(el));
  }

  // ===================== SPLASH AUTH =====================
  function hideSplash() {
    const s = $('splash');
    if(s){ s.style.opacity='0'; s.style.transition='opacity 300ms ease'; setTimeout(()=>s.classList.add('hidden'),320); }
  }

  let splashMode = 'signin';
  function updateSplashMode(mode) {
    splashMode = mode;
    $('tabSignIn').classList.toggle('on', mode==='signin');
    $('tabSignUp').classList.toggle('on', mode==='signup');
    $('splashSubmit').textContent = mode==='signin' ? 'Sign In' : 'Create Account';
    const nameEl = $('splashName');
    if(nameEl) nameEl.hidden = mode==='signin';
  }
  if($('tabSignIn')) $('tabSignIn').addEventListener('click',()=>updateSplashMode('signin'));
  if($('tabSignUp')) $('tabSignUp').addEventListener('click',()=>updateSplashMode('signup'));
  if($('splashSkip')) $('splashSkip').addEventListener('click', hideSplash);
  if($('splashGuest')) $('splashGuest').addEventListener('click', hideSplash);
  if($('splashSubmit')) $('splashSubmit').addEventListener('click',()=>{
    const em=$('splashEmail').value.trim(), pw=$('splashPw').value;
    if(!em||!em.includes('@')){toast('Enter a valid email.','bad');return;}
    if(!pw||pw.length<6){toast('Password needs 6+ characters.','bad');return;}
    setUser({email:em,name:em.split('@')[0]});
    toast('Welcome! 👋','ok');
    hideSplash();
    renderProfile();
  });

  // Service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  }

  // Show splash only if not already signed in
  if(getUser()) hideSplash();

  // ===================== INIT =====================
  window.App = { toast, go, openListing };

  initSwipe();
  initReveal();

})();
