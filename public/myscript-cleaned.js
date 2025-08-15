/* myscript-cleaned.js
   Cleaned version (license/attribution removed).
   - Default: does NOT write identifying data.
   - Features: settings popup, demo-balance override, UI refresh (MutationObserver + interval).
*/

(async function(){
  const ALLOW_LOCALSTORAGE_WRITE = false; // set true if you want to persist demoBalance locally

  // Load SweetAlert2 (optional nice dialogs)
  async function loadSweetAlert2() {
    if (typeof Swal === "undefined") {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdn.jsdelivr.net/npm/sweetalert2@11";
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      }).catch(()=>{ console.warn("SweetAlert2 failed to load"); });
    }
  }
  await loadSweetAlert2();

  // Config & state
  let demoBalance = 39000;
  const config = {
    balanceSelectors: [
      ".---react-features-Usermenu-styles-module__infoBalance--pVBHU",
      ".---react-features-Usermenu-Mobile-styles-module__infoBalance--ti56_"
    ],
    dropdownBalanceSelector: ".---react-features-Usermenu-Dropdown-styles-module__selectBalance--IfQIW",
    bannerSelector: ".header__banner",
    refreshIntervalMs: 250
  };

  // Utilities
  function detectSymbolFromText(text){
    return String(text || '').replace(/[0-9\s,.\-]/g,'').trim() || '';
  }
  function formatWithCommas(n){
    const num = Number(n)||0;
    const intPart = Math.trunc(Math.abs(num)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (num<0?"-":"") + intPart + ".00";
  }

  // Apply demo balance to elements
  function applyDemoBalanceToElement(el){
    if(!el) return;
    const orig = el.textContent || "";
    const symbol = detectSymbolFromText(orig);
    el.textContent = symbol + formatWithCommas(demoBalance);
  }
  function applyDemoBalance(){
    try {
      const banner = document.querySelector(config.bannerSelector);
      if (banner && banner.parentNode) banner.remove();

      config.balanceSelectors.forEach(sel=>{
        document.querySelectorAll(sel).forEach(applyDemoBalanceToElement);
      });
      document.querySelectorAll(config.dropdownBalanceSelector).forEach(applyDemoBalanceToElement);
    } catch(e){ console.error("applyDemoBalance error:", e); }
  }

  // Settings popup
  function createSettingsPopup(){
    if(document.getElementById("myscriptCleanSettings")) return;
    const css = `
      #myscriptCleanSettings{ position:fixed; left:50%; top:50%; transform:translate(-50%,-50%);
        background:#fff; padding:14px; border-radius:10px; box-shadow:0 8px 30px rgba(0,0,0,0.2);
        z-index:2147483647; width:320px; font-family: Arial, sans-serif; }
      #myscriptCleanSettings h3{ margin:0 0 8px 0; font-size:15px; }
      #myscriptCleanSettings input[type="text"]{ width:100%; padding:8px; margin:6px 0 10px 0; box-sizing:border-box; }
      #myscriptCleanSettings .btn{ padding:8px 10px; margin-left:6px; border-radius:6px; cursor:pointer; }
      #myscriptCleanSettings .btn-primary{ background:#0faf59; color:#fff; border:none; }
      #myscriptCleanSettings .btn-secondary{ background:#eee; border:none; }
      #myscriptCleanSettings .row{ display:flex; justify-content:flex-end; align-items:center; gap:6px; }
    `;
    const style = document.createElement("style"); style.id = "myscriptCleanStyle"; style.textContent = css; document.head.appendChild(style);

    const html = document.createElement("div");
    html.id = "myscriptCleanSettings";
    html.innerHTML = `
      <h3>Demo Settings</h3>
      <label>Demo Balance</label>
      <input id="myscript_demo_balance" type="text" placeholder="Enter demo balance (number)" />
      <label style="font-size:12px;color:#666">Save locally:
        <input id="myscript_allow_storage" type="checkbox" ${ALLOW_LOCALSTORAGE_WRITE ? 'checked' : ''} style="transform:scale(0.9); margin-left:6px"/>
      </label>
      <div class="row">
        <button id="myscript_close" class="btn btn-secondary">Close</button>
        <button id="myscript_save" class="btn btn-primary">Save & Apply</button>
      </div>
    `;
    document.body.appendChild(html);

    document.getElementById("myscript_close").addEventListener("click", ()=>{
      const el = document.getElementById("myscriptCleanSettings");
      if(el) el.remove();
    });
    document.getElementById("myscript_save").addEventListener("click", ()=>{
      const v = document.getElementById("myscript_demo_balance").value.trim();
      if(!v || isNaN(Number(v))){
        if(window.Swal) Swal.fire({icon:'error', title:'Invalid', text:'Please enter a valid number'});
        else alert("Please enter a valid number");
        return;
      }
      demoBalance = Number(v);
      const wantStorage = document.getElementById("myscript_allow_storage").checked;
      if(ALLOW_LOCALSTORAGE_WRITE && wantStorage){
        try{ localStorage.setItem("myscript_demoBalance", String(demoBalance)); } catch(e){ console.warn("localStorage write failed", e); }
      }
      applyDemoBalance();
      if(window.Swal) Swal.fire({icon:'success', title:'Saved', timer:900, showConfirmButton:false});
    });

    if(ALLOW_LOCALSTORAGE_WRITE){
      try{
        const stored = localStorage.getItem("myscript_demoBalance");
        if(stored) { demoBalance = Number(stored); }
      }catch(e){}
    }
  }

  // Refresher: MutationObserver + interval
  class Refresher {
    constructor(){
      this.intervalId = null;
      this.observer = null;
      this.start();
      this.setupObserver();
    }
    start(){
      applyDemoBalance();
      if(this.intervalId) clearInterval(this.intervalId);
      this.intervalId = setInterval(applyDemoBalance, config.refreshIntervalMs);
    }
    stop(){
      if(this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
      if(this.observer){ this.observer.disconnect(); this.observer = null; }
    }
    setupObserver(){
      this.observer = new MutationObserver(()=> { applyDemoBalance(); });
      this.observer.observe(document.body, {childList:true, subtree:true});
    }
    destroy(){ this.stop(); }
  }

  // iOS fix
  (function injectIosFix(){
    const isiOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    if(!isiOS) return;
    if(document.getElementById("myscript_ios_style")) return;
    const s = document.createElement("style"); s.id = "myscript_ios_style";
    s.textContent = `:fullscreen{width:100% !important;height:100% !important;position:fixed!important;top:0;left:0;overflow-y:scroll !important;-webkit-overflow-scrolling: touch !important}`;
    document.head.appendChild(s);
  })();

  const refresher = new Refresher();
  window.__myscript_clean_refresher = refresher;
  createSettingsPopup();

  // small API for debugging
  window.myscriptClean = {
    applyDemoBalance, createSettingsPopup, refresher, setDemoBalance(v){ demoBalance = Number(v); applyDemoBalance(); }
  };
})();
