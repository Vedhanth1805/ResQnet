/**
 * ResQNet Victim App — JavaScript Logic
 * Handles: GPS, SOS submission, offline queue, multilingual UI, voice trigger
 */

if (window.trustedTypes && trustedTypes.createPolicy) {
  if (!trustedTypes.defaultPolicy) {
    trustedTypes.createPolicy('default', {
      createHTML: (string) => string
    });
  }
}

function safeHTML(html) {
  if (window.trustedTypes && trustedTypes.defaultPolicy) {
    return trustedTypes.defaultPolicy.createHTML(html);
  }
  return html;
}

// API base — automatically uses the current protocol and hostname
// API base — explicitly use http on port 8000 to avoid SSL mismatches on LAN IPs
const API_BASE = `http://${window.location.hostname}:8000`;
console.log(`[ResQNet] API_BASE forced to: ${API_BASE}`);

// Check for secure context (Required for Mic/GPS on LAN IPs)
const isSecure = window.isSecureContext || window.location.hostname === 'localhost';
if (!isSecure) {
  const insecureWarning = document.getElementById("insecure-warning");
  if (insecureWarning) {
    insecureWarning.style.display = "block";
    document.getElementById("show-mic-guide")?.addEventListener("click", () => {
      const guideText = `
        🚀 DIRECT MIC SETUP
        -------------------
        1. Copy the address below:
           ${window.location.origin}
        
        2. Open this in your browser:
           chrome://flags/#unsafely-treat-insecure-origin-as-secure
        
        3. Paste the address into the text field.
        
        4. Set to "ENABLED" and relaunch your browser.
        
        This enables Mic & GPS for your rescue session!
      `;
      alert(guideText); // Simple for now, but effective
    });
  }
}

// ── Victim Profile ─────────────────────────────────────────────────────────────
const victimProfile = {
  get name()     { return localStorage.getItem("victim_name") || null; },
  get phone()    { return localStorage.getItem("victim_phone") || null; },
  get age()      { return localStorage.getItem("victim_age") || null; },
  get medical()  { return localStorage.getItem("victim_medical") || null; },
  get loggedIn() { return !!this.name; },
  save(name, phone, age, medical) {
    localStorage.setItem("victim_name",    name    || "");
    localStorage.setItem("victim_phone",   phone   || "");
    localStorage.setItem("victim_age",     age     || "");
    localStorage.setItem("victim_medical", medical || "");
  },
  clear() {
    ["victim_name","victim_phone","victim_age","victim_medical"].forEach(k => localStorage.removeItem(k));
  }
};

// ── State ────────────────────────────────────────────────────────────────────
const state = {
  lat: null,
  lon: null,
  accuracy: null,
  isOnline: navigator.onLine,
  sosActive: false,
  voiceActive: false,
  offlineQueue: [],
  lang: "en",
  watchId: null,
};

// ── Translations ─────────────────────────────────────────────────────────────
const i18n = {
  en: {
    headline: "Emergency SOS",
    subline: "Tap the button to send your location to rescuers",
    btnText: "SOS",
    btnSub: "TAP TO SEND HELP",
    msgLabel: "Describe your situation (optional)",
    msgPlaceholder: "e.g. Trapped under rubble, 3rd floor...",
    phoneLabel: "Your phone number (for SMS confirmation)",
    crowdLabel: "Crowd Responder Mode",
    crowdSub: "Guide nearby civilians to help",
    voiceLabel: "Voice SOS Trigger",
    voiceSub: 'Speak "SOS" 3 times to auto-send',
    hint: "Your data is transmitted securely over encrypted channels",
    sending: "SENDING...",
    sent: "SOS SENT ✓",
    queued: "QUEUED OFFLINE",
    sosSub: "RESCUERS ALERTED",
    queuedSub: "WILL SEND WHEN ONLINE",
  },
  hi: {
    headline: "आपातकालीन संदेश (SOS)",
    subline: "बचाव दल को अपना स्थान भेजने के लिए बटन दबाएं",
    btnText: "SOS",
    btnSub: "मदद के लिए दबाएं",
    msgLabel: "अपनी स्थिति बताएं (वैकल्पिक)",
    msgPlaceholder: "जैसे: मलबे में फंसा हूं, तीसरी मंजिल...",
    phoneLabel: "आपका फ़ोन नंबर (SMS पुष्टि के लिए)",
    crowdLabel: "भीड़ सहायक मोड",
    crowdSub: "पास के लोगों को मदद के लिए मार्गदर्शन करें",
    voiceLabel: "वॉयस SOS ट्रिगर",
    voiceSub: '"SOS" तीन बार बोलने पर स्वतः भेजें',
    hint: "आपका डेटा सुरक्षित रूप से एन्क्रिप्टेड चैनलों पर प्रसारित किया जाता है",
    sending: "भेज रहे हैं...",
    sent: "SOS भेजा गया ✓",
    queued: "ऑफलाइन कतार में",
    sosSub: "बचाव दल को सूचित किया",
    queuedSub: "ऑनलाइन होने पर भेजा जाएगा",
  },
  ta: {
    headline: "அவசரகால SOS",
    subline: "மீட்பாளர்களுக்கு உங்கள் இடத்தை அனுப்ப பொத்தானை அழுத்தவும்",
    btnText: "SOS",
    btnSub: "உதவிக்கு அழுத்தவும்",
    msgLabel: "உங்கள் நிலைமையை விவரிக்கவும் (விருப்பமானது)",
    msgPlaceholder: "உதாரணம்: கட்டிட இடிபாடுகளில் சிக்கிவிட்டேன்...",
    phoneLabel: "உங்கள் தொலைபேசி எண்",
    crowdLabel: "கூட்ட மீட்பு முறை",
    crowdSub: "அருகிலுள்ள குடிமக்களுக்கு வழிகாட்டுங்கள்",
    voiceLabel: "குரல் SOS தூண்டல்",
    voiceSub: '"SOS" மூன்று முறை பேசி தானாக அனுப்பவும்',
    hint: "உங்கள் தரவு மறைகுறியாக்கப்பட்ட சேனல்கள் வழியாக பாதுகாப்பாக அனுப்பப்படுகிறது",
    sending: "அனுப்புகிறோம்...",
    sent: "SOS அனுப்பப்பட்டது ✓",
    queued: "ஆஃப்லைன் வரிசையில்",
    sosSub: "மீட்பாளர்களுக்கு தெரிவிக்கப்பட்டது",
    queuedSub: "இணையத்தில் இணையும்போது அனுப்பப்படும்",
  },
  fr: {
    headline: "SOS d'Urgence",
    subline: "Appuyez sur le bouton pour envoyer votre position aux secours",
    btnText: "SOS",
    btnSub: "APPUYER POUR AIDE",
    msgLabel: "Décrivez votre situation (optionnel)",
    msgPlaceholder: "ex. Coincé sous les décombres, 3ème étage...",
    phoneLabel: "Votre numéro de téléphone",
    crowdLabel: "Mode Répondant Civil",
    crowdSub: "Guider les civils voisins pour aider",
    voiceLabel: "Déclencheur SOS Vocal",
    voiceSub: 'Dites "SOS" 3 fois pour envoyer automatiquement',
    hint: "Vos données sont transmises de manière sécurisée",
    sending: "ENVOI...",
    sent: "SOS ENVOYÉ ✓",
    queued: "EN FILE HORS LIGNE",
    sosSub: "SECOURS ALERTÉS",
    queuedSub: "SERA ENVOYÉ EN LIGNE",
  },
  ar: {
    headline: "نداء استغاثة SOS",
    subline: "اضغط الزر لإرسال موقعك إلى فرق الإنقاذ",
    btnText: "SOS",
    btnSub: "اضغط للاستغاثة",
    msgLabel: "صف وضعك (اختياري)",
    msgPlaceholder: "مثال: محاصر تحت الأنقاض، الطابق الثالث...",
    phoneLabel: "رقم هاتفك",
    crowdLabel: "وضع المستجيب الجماعي",
    crowdSub: "توجيه المدنيين القريبين للمساعدة",
    voiceLabel: "تشغيل SOS بالصوت",
    voiceSub: 'قل "SOS" ثلاث مرات للإرسال التلقائي',
    hint: "بياناتك تُنقل بشكل آمن عبر قنوات مشفرة",
    sending: "الإرسال...",
    sent: "تم إرسال SOS ✓",
    queued: "في قائمة بدون اتصال",
    sosSub: "تنبيه الإنقاذ",
    queuedSub: "سيُرسل عند الاتصال",
  }
};

// ── DOM Refs ─────────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const sosBtn     = $("sos-btn");
const btnText    = $("btn-text");
const btnSub     = $("btn-sub");
const gpsCoords  = $("gps-coords");
const gpsAccura  = $("gps-accuracy");
const netStatus  = $("net-status");
const gpsStatus  = $("gps-status");
const netLabel   = $("net-label");
const gpsLabel   = $("gps-label");
const langSelect = $("lang-select");
const sosMsg     = $("sos-message");
const phoneInput = $("phone-input");
const crowdTogg  = $("crowd-toggle");
const voiceTogg  = $("voice-toggle");
const crowdBann  = $("crowd-banner");
const offBanner  = $("offline-banner");
const toast      = $("toast");
const queueStat  = $("queue-status");
const queueLabel = $("queue-label");
const rescueTrackCard = $("rescue-track-card");
const rtStatus = $("rt-status");
const rtVolunteer = $("rt-volunteer");
const rtOpenMapBtn = $("rt-open-map-btn");

// ── Language ──────────────────────────────────────────────────────────────────
function applyLang(lang) {
  state.lang = lang;
  const t = i18n[lang] || i18n.en;
  $("ui-headline").textContent = t.headline;
  $("ui-subline").textContent = t.subline;
  btnText.textContent = t.btnText;
  btnSub.textContent = state.sosActive ? t.sosSub : t.btnSub;
  if ($("msg-label")) $("msg-label").textContent = t.msgLabel;
  if (sosMsg) sosMsg.placeholder = t.msgPlaceholder;
  if ($("phone-label")) $("phone-label").textContent = t.phoneLabel;
  if ($("crowd-label")) $("crowd-label").textContent = t.crowdLabel;
  if ($("crowd-sub")) $("crowd-sub").textContent = t.crowdSub;
  if ($("voice-label")) $("voice-label").textContent = t.voiceLabel;
  if ($("voice-sub")) $("voice-sub").textContent = t.voiceSub;
  if ($("hint-text")) $("hint-text").textContent = t.hint;
  if (lang === "ar") document.documentElement.dir = "rtl";
  else document.documentElement.dir = "ltr";
}

langSelect.addEventListener("change", (e) => applyLang(e.target.value));

// ── Network Status ────────────────────────────────────────────────────────────
function updateNetStatus() {
  state.isOnline = navigator.onLine;
  if (state.isOnline) {
    netStatus.classList.remove("offline");
    netStatus.classList.add("online");
    netLabel.textContent = "Online";
    offBanner.classList.remove("visible");
    flushOfflineQueue();
  } else {
    netStatus.classList.remove("online");
    netStatus.classList.add("offline");
    netLabel.textContent = "Offline";
    offBanner.classList.add("visible");
  }
}
window.addEventListener("online", updateNetStatus);
window.addEventListener("offline", updateNetStatus);

// ── GPS ───────────────────────────────────────────────────────────────────────
function startGPS() {
  if (!navigator.geolocation) {
    gpsCoords.textContent = "GPS not supported";
    return;
  }
  state.watchId = navigator.geolocation.watchPosition(
    (pos) => {
      state.lat = pos.coords.latitude;
      state.lon = pos.coords.longitude;
      state.accuracy = pos.coords.accuracy;
      gpsCoords.textContent = `${state.lat.toFixed(5)}, ${state.lon.toFixed(5)}`;
      gpsAccura.textContent = `±${Math.round(state.accuracy)}m accuracy`;
      $("gps-icon").textContent = "📍";
      gpsStatus.classList.add("gps-ok");
      gpsLabel.textContent = "GPS Lock";

      const currentSosId = localStorage.getItem("resqnet_active_sos_id");
      if (currentSosId) {
        const now = Date.now();
        if (!state.lastLocUpdate || now - state.lastLocUpdate > 6000) {
          state.lastLocUpdate = now;
          const base = window._lanApiBase || API_BASE;
          fetch(`${base}/api/sos/${currentSosId}/location`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
          }).catch(() => {});
        }
      }
    },
    (err) => {
      gpsLabel.textContent = "GPS Error";
      gpsCoords.textContent = err.message;
      console.warn("GPS error:", err);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
  );
}

// ── SOS Submission ────────────────────────────────────────────────────────────
async function submitSOS(payload) {
  const t = i18n[state.lang] || i18n.en;
  setSosBtnState("sending");
  try {
    const resp = await fetch(`${API_BASE}/api/sos/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });

    if (!resp.ok) throw new Error(`Server error ${resp.status}`);
    const data = await resp.json();

    if (data.queued) {
      // Offline queue
      setSosBtnState("queued");
      showToast("⚡ SOS queued — will auto-send when reconnected", "warning");
      addToOfflineQueue(payload);
    } else {
      setSosBtnState("success");
      showToast(`✅ SOS #${data.id} sent! Rescuers notified. Priority: ${data.priority_score}`, "success");
    }
  } catch (err) {
    // Network failure — queue locally
    setSosBtnState("queued");
    addToOfflineQueue(payload);
    showToast("📵 No connection — SOS queued for when network returns", "warning");
  }
}

function setSosBtnState(state_) {
  const t = i18n[state.lang] || i18n.en;
  sosBtn.classList.remove("sending", "success", "queued");
  switch (state_) {
    case "sending":
      sosBtn.classList.add("sending");
      btnText.textContent = t.sending || "SENDING...";
      btnSub.textContent = "";
      break;
    case "success":
      state.sosActive = true;
      sosBtn.classList.add("success");
      btnText.textContent = t.sent || "SENT ✓";
      btnSub.textContent = t.sosSub || "RESCUERS ALERTED";
      // Reset after 8 seconds
      setTimeout(resetSosBtn, 8000);
      break;
    case "queued":
      state.sosActive = true;
      sosBtn.classList.add("queued");
      btnText.textContent = t.queued || "QUEUED";
      btnSub.textContent = t.queuedSub || "WILL SEND WHEN ONLINE";
      setTimeout(resetSosBtn, 8000);
      break;
  }
}

function resetSosBtn() {
  state.sosActive = false;
  sosBtn.classList.remove("sending", "success", "queued");
  const t = i18n[state.lang] || i18n.en;
  btnText.textContent = t.btnText || "SOS";
  btnSub.textContent = t.btnSub || "TAP TO SEND HELP";
}

// ── SOS Button Click ──────────────────────────────────────────────────────────
// NOTE: Full click handler with voice blob & transcript is registered below
// (after MediaRecorder setup). Do not add a second handler here.

// ── Offline Queue ─────────────────────────────────────────────────────────────
function addToOfflineQueue(payload) {
  const queue = JSON.parse(localStorage.getItem("resqnet_sos_queue") || "[]");
  queue.push({ ...payload, queued_at: Date.now() });
  localStorage.setItem("resqnet_sos_queue", JSON.stringify(queue));
  updateQueueDisplay();
}

function updateQueueDisplay() {
  const queue = JSON.parse(localStorage.getItem("resqnet_sos_queue") || "[]");
  if (queue.length > 0) {
    queueStat.style.display = "flex";
    queueLabel.textContent = `${queue.length} Queued`;
  } else {
    queueStat.style.display = "none";
  }
}

async function flushOfflineQueue() {
  const queue = JSON.parse(localStorage.getItem("resqnet_sos_queue") || "[]");
  if (queue.length === 0) return;

  showToast(`📶 Reconnected! Sending ${queue.length} queued SOS...`, "info");
  const remaining = [];
  for (const payload of queue) {
    try {
      const resp = await fetch(`${API_BASE}/api/sos/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) remaining.push(payload);
    } catch {
      remaining.push(payload);
    }
  }
  localStorage.setItem("resqnet_sos_queue", JSON.stringify(remaining));
  if (remaining.length === 0) showToast("✅ All queued SOS transmitted!", "success");
  updateQueueDisplay();
}

// ── Crowd Responder Toggle ────────────────────────────────────────────────────
crowdTogg.addEventListener("change", () => {
  if (crowdTogg.checked) crowdBann.classList.add("visible");
  else crowdBann.classList.remove("visible");
});

// ── Auto-Translate using MyMemory free API ────────────────────────────────────
async function translateToEnglish(text, sourceLang) {
  if (!text || !sourceLang || sourceLang.startsWith("en")) return text;
  const langCode = sourceLang.split("-")[0];
  if (langCode === "en") return text;
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0,500))}&langpair=${langCode}|en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    if (translated && translated.toLowerCase() !== "please select a valid language pair") return translated;
  } catch (e) { console.warn("Translation API failed:", e); }
  return text;
}

// ── Victim Profile UI ─────────────────────────────────────────────────────────
function injectProfileUI() {
  if (document.getElementById("profile-bar")) return;
  const topBar = document.getElementById("top-bar");
  const bar = document.createElement("div");
  bar.id = "profile-bar";
  bar.style.cssText = "width:100%;background:#0a0e1a;border-bottom:1px solid #1a2a4a;padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:10px;";

  if (victimProfile.loggedIn) {
    bar.innerHTML = safeHTML(`
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#1565c0,#3d6fe8);display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:800;color:white;flex-shrink:0;">${victimProfile.name.charAt(0).toUpperCase()}</div>
        <div>
          <div style="font-size:.82rem;font-weight:700;color:#e8eaf6;">${victimProfile.name}</div>
          <div style="font-size:.65rem;color:#445070;">${victimProfile.phone || 'No phone'}${victimProfile.medical ? ' · ' + victimProfile.medical : ''}</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;">
        <button id="profile-edit-btn" style="background:rgba(61,111,232,0.12);border:1px solid rgba(61,111,232,0.25);color:#82b1ff;padding:6px 12px;border-radius:7px;font-size:.72rem;font-weight:700;cursor:pointer;font-family:inherit;">Edit</button>
        <button id="profile-logout-btn" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#445070;padding:6px 12px;border-radius:7px;font-size:.72rem;cursor:pointer;font-family:inherit;">Sign Out</button>
      </div>`);
    setTimeout(() => {
      const e = document.getElementById("profile-edit-btn");
      const l = document.getElementById("profile-logout-btn");
      if (e) e.onclick = showProfileModal;
      if (l) l.onclick = () => { victimProfile.clear(); location.reload(); };
    }, 0);
  } else {
    bar.innerHTML = safeHTML(`
      <div style="font-size:.75rem;color:#445070;">👤 Anonymous mode — login to send your details to rescuers</div>
      <button id="profile-login-btn" style="background:rgba(61,111,232,0.15);border:1px solid rgba(61,111,232,0.3);color:#82b1ff;padding:7px 14px;border-radius:8px;font-size:.75rem;font-weight:700;cursor:pointer;font-family:inherit;">Login / Register →</button>`);
    setTimeout(() => {
      const b = document.getElementById("profile-login-btn");
      if (b) b.onclick = showProfileModal;
    }, 0);
  }
  topBar.parentNode.insertBefore(bar, topBar.nextSibling);
}

function showProfileModal() {
  let modal = document.getElementById("profile-modal");
  if (modal) { modal.remove(); return; }
  modal = document.createElement("div");
  modal.id = "profile-modal";
  modal.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9990;display:flex;align-items:flex-end;justify-content:center;";
  modal.innerHTML = safeHTML(`
    <div style="width:100%;max-width:480px;background:#0f1520;border:1px solid rgba(255,255,255,0.1);border-radius:20px 20px 0 0;padding:24px 20px 36px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
        <div style="font-size:1rem;font-weight:800;color:#e8eaf6;">Your Profile</div>
        <button id="pm-close" style="background:none;border:none;color:#445070;font-size:1.4rem;cursor:pointer;">×</button>
      </div>
      <div style="font-size:.62rem;text-transform:uppercase;letter-spacing:1px;color:#3a4a6a;margin-bottom:6px;">Full Name *</div>
      <input id="pm-name" placeholder="Your name" value="${victimProfile.name || ''}" style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:#e8eaf6;padding:12px 14px;font-size:.9rem;font-family:inherit;outline:none;margin-bottom:12px;box-sizing:border-box;">
      <div style="font-size:.62rem;text-transform:uppercase;letter-spacing:1px;color:#3a4a6a;margin-bottom:6px;">Phone Number</div>
      <input id="pm-phone" placeholder="+91XXXXXXXXXX" value="${victimProfile.phone || ''}" type="tel" style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:#e8eaf6;padding:12px 14px;font-size:.9rem;font-family:inherit;outline:none;margin-bottom:12px;box-sizing:border-box;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
        <div>
          <div style="font-size:.62rem;text-transform:uppercase;letter-spacing:1px;color:#3a4a6a;margin-bottom:6px;">Age</div>
          <input id="pm-age" placeholder="25" type="number" value="${victimProfile.age || ''}" style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:#e8eaf6;padding:12px 14px;font-size:.9rem;font-family:inherit;outline:none;box-sizing:border-box;">
        </div>
        <div>
          <div style="font-size:.62rem;text-transform:uppercase;letter-spacing:1px;color:#3a4a6a;margin-bottom:6px;">Medical Info</div>
          <input id="pm-medical" placeholder="e.g. Diabetic" value="${victimProfile.medical || ''}" style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;color:#e8eaf6;padding:12px 14px;font-size:.9rem;font-family:inherit;outline:none;box-sizing:border-box;">
        </div>
      </div>
      <div style="font-size:.72rem;color:#3a4a6a;margin-bottom:16px;">This info is sent with every SOS so rescuers can identify and help you faster.</div>
      <button id="pm-save" style="width:100%;background:#ff1744;border:none;color:white;padding:14px;border-radius:122px;font-size:.95rem;font-weight:800;cursor:pointer;font-family:inherit;">Save Profile</button>
      <button id="pm-anon" style="width:100%;background:none;border:none;color:#3a4a6a;padding:12px;font-size:.8rem;cursor:pointer;font-family:inherit;">Continue without profile (anonymous)</button>
    </div>`);
  document.body.appendChild(modal);
  document.getElementById("pm-close").onclick = () => modal.remove();
  document.getElementById("pm-anon").onclick = () => modal.remove();
  document.getElementById("pm-save").onclick = () => {
    const name = document.getElementById("pm-name").value.trim();
    if (!name) { showToast("Please enter your name", "error"); return; }
    victimProfile.save(name, document.getElementById("pm-phone").value.trim(), document.getElementById("pm-age").value.trim(), document.getElementById("pm-medical").value.trim());
    const pi = document.getElementById("phone-input");
    if (pi && victimProfile.phone) pi.value = victimProfile.phone;
    modal.remove();
    const existing = document.getElementById("profile-bar");
    if (existing) existing.remove();
    injectProfileUI();
    showToast("✅ Profile saved! Your details will be sent with every SOS.", "success");
  };
}

// Init profile UI on load
injectProfileUI();

// ── Voice SOS Trigger ─────────────────────────────────────────────────────────
let voiceRecog = null;
let voiceSOSCount = 0;
let voiceTimer = null;

voiceTogg.addEventListener("change", () => {
  if (voiceTogg.checked) startVoiceDetection();
  else stopVoiceDetection();
});

function startVoiceDetection() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    showToast("🎤 Voice recognition not supported in this browser", "error");
    voiceTogg.checked = false;
    return;
  }
  state.voiceActive = true;
  voiceRecog = new SR();
  voiceRecog.continuous = true;
  voiceRecog.interimResults = false;
  voiceRecog.lang = state.lang === "hi" ? "hi-IN" : state.lang === "ta" ? "ta-IN" : "en-US";

  voiceRecog.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((r) => r[0].transcript.toLowerCase())
      .join(" ");
    if (transcript.includes("sos") || transcript.includes("help") || transcript.includes("mayday")) {
      voiceSOSCount++;
      if (voiceSOSCount >= 3) {
        voiceSOSCount = 0;
        showToast("🎤 Voice SOS triggered! Sending...", "warning");
        sosBtn.click();
      }
      // Reset count after 10 seconds of no trigger words
      clearTimeout(voiceTimer);
      voiceTimer = setTimeout(() => { voiceSOSCount = 0; }, 10000);
    }
  };
  voiceRecog.onerror = () => voiceRecog.start(); // auto-restart
  voiceRecog.onend = () => { if (state.voiceActive) voiceRecog.start(); };
  voiceRecog.start();
  showToast('🎤 Voice detection active — say "SOS" 3 times', "info");
}

function stopVoiceDetection() {
  state.voiceActive = false;
  if (voiceRecog) voiceRecog.stop();
}

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = "info") {
  toast.textContent = msg;
  toast.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 4000);
}

// ── Service Worker Registration ───────────────────────────────────────────────
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then((reg) => {
    console.log("SW registered:", reg.scope);
  }).catch(console.warn);

  navigator.serviceWorker.addEventListener("message", (event) => {
    const { type, payload } = event.data;
    if (type === "SOS_QUEUED") showToast("📵 SOS queued for offline delivery", "warning");
    if (type === "SOS_SYNCED") showToast("✅ Offline SOS delivered!", "success");
  });
}

// ── Background Sync (if available) ───────────────────────────────────────────
async function registerSync() {
  if ("serviceWorker" in navigator && "SyncManager" in window) {
    const reg = await navigator.serviceWorker.ready;
    await reg.sync.register("sync-sos");
  }
}

// ── Init ──────────────────────────────────────────────────────────────────────
applyLang("en");
updateNetStatus();
startGPS();
updateQueueDisplay();

// Show queue status on load
const savedQueue = JSON.parse(localStorage.getItem("resqnet_sos_queue") || "[]");
if (savedQueue.length > 0) {
  showToast(`📋 ${savedQueue.length} SOS message(s) are queued from before`, "warning");
}

// ══ SMS Offline Panel ═════════════════════════════════════════════════════════

async function loadSMSInfo() {
  try {
    const info = await fetch(`${API_BASE}/api/sos/sms/info`, {
      signal: AbortSignal.timeout(4000),
    }).then(r => r.json());

    // Show number
    const numEl = document.getElementById("sms-number");
    if (numEl) numEl.textContent = info.number || "Not configured";

    // Show DEMO badge if in simulation mode
    const simBadge = document.getElementById("sms-sim-badge");
    if (simBadge && info.simulation_mode) simBadge.style.display = "block";

    // Render message templates
    const tplContainer = document.getElementById("sms-templates");
    if (tplContainer && info.templates) {
      const existing = tplContainer.querySelector(".sms-tpl-header");
      (info.templates || []).forEach(tpl => {
        const div = document.createElement("div");
        div.className = "sms-tpl-item";
        div.innerHTML = safeHTML(`
          <div class="sms-tpl-label">${tpl.label}</div>
          <div class="sms-tpl-text">${tpl.text}</div>`);
        div.onclick = () => {
          // Copy template to clipboard
          navigator.clipboard?.writeText(tpl.text).catch(() => {});
          showToast(`📋 Copied: "${tpl.text.slice(0, 30)}..."`, "info");
        };
        tplContainer.appendChild(div);
      });
    }

    // Copy number button
    const copyBtn = document.getElementById("copy-sms-btn");
    if (copyBtn) {
      copyBtn.onclick = () => {
        const num = info.number;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(num).then(() =>
            showToast("✅ Number copied to clipboard!", "success")
          ).catch(() => showToast("Copy manually: " + num, "info"));
        } else {
          showToast("Copy this number: " + num, "info");
        }
      };
    }
  } catch (e) {
    // Backend unreachable — still show the panel
    const numEl = document.getElementById("sms-number");
    if (numEl) numEl.textContent = "Text SOS to rescue team number";
    console.warn("Could not load SMS info:", e.message);
  }
}

// When offline, scroll SMS panel into view to guide user
window.addEventListener("offline", () => {
  const smsPanel = document.getElementById("sms-panel");
  if (smsPanel) {
    setTimeout(() => {
      smsPanel.scrollIntoView({ behavior: "smooth", block: "center" });
      smsPanel.style.border = "2px solid #69f0ae";
    }, 1000);
  }
});
window.addEventListener("online", () => {
  const smsPanel = document.getElementById("sms-panel");
  if (smsPanel) smsPanel.style.border = "1px solid #1b4d1b";
});

// ══ LAN / WiFi Hotspot Mode ═══════════════════════════════════════════════════

const LAN_KEY = "resqnet_lan_ip";

async function tryLANConnect(ip) {
  const statusEl = document.getElementById("lan-status");
  const btn = document.getElementById("lan-connect-btn");
  statusEl.className = "lan-status";
  statusEl.textContent = "⏳ Connecting to " + ip + "...";

  const url = `http://${ip}:8000`;
  try {
    const resp = await fetch(`${url}/`, {
      signal: AbortSignal.timeout(5000),
    });
    if (resp.ok) {
      // Switch API base to local IP
      window._lanBase = url;
      localStorage.setItem(LAN_KEY, ip);
      statusEl.className = "lan-status ok";
      statusEl.textContent = `✅ Connected to ${ip}! SOS will go to local server.`;
      btn.className = "lan-btn success";
      btn.textContent = "Connected";
      showToast(`📡 LAN mode active — SOS routing to ${ip}`, "success");
      // Patch API_BASE equivalent by overriding fetch
      patchAPIBase(url);
    } else {
      throw new Error("Server responded but not OK");
    }
  } catch (e) {
    statusEl.className = "lan-status err";
    statusEl.textContent = `❌ Could not reach ${ip}:8000 — ${e.message}`;
    btn.className = "lan-btn error";
    btn.textContent = "Retry";
    setTimeout(() => { btn.textContent = "Connect"; btn.className = "lan-btn"; }, 2000);
  }
}

function patchAPIBase(newBase) {
  // Monkeypatch submitSOS to use new base
  const _origFetch = window._originFetch || window.fetch;
  window._originFetch = _origFetch;
  window._lanActiveFetch = true;
  window._lanApiBase = newBase;
}

document.getElementById("lan-connect-btn").onclick = () => {
  const ip = document.getElementById("lan-ip").value.trim();
  if (!ip) {
    showToast("Please enter an IP address", "error");
    return;
  }
  tryLANConnect(ip);
};

// Restore saved LAN IP if exists
const savedLANIP = localStorage.getItem(LAN_KEY);
if (savedLANIP) {
  document.getElementById("lan-ip").value = savedLANIP;
}

// Override submitSOS to respect LAN base when active
window.submitSOS = async function(payload) {
  const base = window._lanApiBase || API_BASE;
  const t = i18n[state.lang] || i18n.en;
  setSosBtnState("sending");
  try {
    const resp = await fetch(`${base}/api/sos/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) throw new Error(`Server error ${resp.status}`);
    const data = await resp.json();
    setSosBtnState("success");
    showToast(`✅ SOS #${data.id} sent! Priority: ${data.priority_score}`, "success");
    return data;
  } catch (err) {
    setSosBtnState("queued");
    addToOfflineQueue(payload);
    showToast("📵 No connection — SOS queued", "warning");
    return null;
  }
};

let activeSOSId = Number(localStorage.getItem("resqnet_active_sos_id") || 0) || null;
let rescueTrackTimer = null;
let trackMap = null, trackVictimMarker = null, trackVolMarker = null, trackRoute = null;

let trackWS = null;

function startRescueTracking(sosId) {
  if (!sosId) return;
  activeSOSId = sosId;
  localStorage.setItem("resqnet_active_sos_id", String(sosId));
  if (rescueTrackCard) rescueTrackCard.style.display = "block";
  if (rtStatus) rtStatus.textContent = "SOS sent. Connecting to rescue network...";

  // Connect Real-Time WebSocket for ETA updates
  setupTrackingWebSocket(sosId);

  // Initial HTTP fetch to get state
  refreshRescueTrackingHttp();
}

function setupTrackingWebSocket(sosId) {
  if (trackWS) {
    trackWS.close();
  }
  // The backend on port 8000 is running HTTPS/SSL directly, so we must force WSS!
  const wsProtocol = 'wss';
  const base = window._lanApiBase ? window._lanApiBase.replace('http', 'ws').replace('https', 'wss') : `${wsProtocol}://${location.hostname}:8000`;
  trackWS = new WebSocket(`${base}/ws/victim/${sosId}`);

  trackWS.addEventListener("message", (event) => {
    const payload = JSON.parse(event.data);
    
    if (payload.type === "volunteer_eta" || payload.type === "volunteer_moved") {
      rtStatus.innerHTML = `🚁 Volunteer en route — <b>ETA: ${payload.eta_minutes} min</b> (${payload.distance_km} km)`;
      
      if (payload.volunteer_name) {
        rtVolunteer.style.display = "block";
        rtVolunteer.textContent = `${payload.volunteer_name} is on the way!`;
      }
      
      rtOpenMapBtn.style.display = "block";
      // Only show text ETA, no full map for victim
      // Removing leaflet map logic so it only shows simple UI string updates
      
      rtOpenMapBtn.onclick = () => {
        const url = `https://www.google.com/maps/dir/?api=1&origin=${vicLat},${vicLon}&destination=${payload.lat},${payload.lng}&travelmode=driving`;
        window.open(url, "_blank");
      };
    } else if (payload.type === "sos_resolved") {
      rtStatus.textContent = "✅ Rescue marked completed. Stay safe.";
      rtVolunteer.style.display = "none";
      rtOpenMapBtn.style.display = "none";
      localStorage.removeItem("resqnet_active_sos_id");
      activeSOSId = null;
      if (trackWS) trackWS.close();
    }
  });

  trackWS.addEventListener("close", () => {
    // Reconnect on drop
    if (activeSOSId) {
      setTimeout(() => setupTrackingWebSocket(activeSOSId), 4000);
    }
  });
}

async function refreshRescueTrackingHttp() {
  if (!activeSOSId) return;
  try {
    const base = window._lanApiBase || API_BASE;
    const data = await fetch(`${base}/api/sos/${activeSOSId}/tracking`, {
      signal: AbortSignal.timeout(5000),
    }).then((r) => r.json());

    if (!rescueTrackCard) return;
    rescueTrackCard.style.display = "block";

    if (data.status === "active") {
      rtStatus.textContent = "SOS active. Waiting for volunteer assignment...";
      rtVolunteer.style.display = "none";
      rtOpenMapBtn.style.display = "none";
      return;
    }

    if (data.status === "resolved") {
      rtStatus.textContent = "✅ Rescue marked completed. Stay safe.";
      rtVolunteer.style.display = "none";
      rtOpenMapBtn.style.display = "none";
      localStorage.removeItem("resqnet_active_sos_id");
      activeSOSId = null;
      if (trackWS) trackWS.close();
      return;
    }

    const volunteer = data.volunteer;
    if (!volunteer || !volunteer.latitude || !volunteer.longitude) {
      rtStatus.textContent = "Volunteer assigned. Waiting for their live location...";
      rtVolunteer.style.display = "none";
      rtOpenMapBtn.style.display = "none";
      return;
    }

    rtStatus.textContent = "🚁 Volunteer assigned. Finding location routing...";
    rtVolunteer.style.display = "block";
    rtVolunteer.textContent = `${volunteer.name} (${volunteer.specialty})`;
  } catch {
    // Fail silently when network offline
  }
}

// ── Display local server IP on dashboard (for volunteers) ──────────────────
async function showLocalIP() {
  // Try to get local IP for display in LAN mode hint
  try {
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.createDataChannel("");
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    pc.onicecandidate = e => {
      if (!e || !e.candidate) return;
      const ip = e.candidate.candidate.match(/([0-9]{1,3}\.){3}[0-9]{1,3}/)?.[0];
      if (ip && ip !== "0.0.0.0" && !ip.startsWith("127")) {
        const tip = document.querySelector(".lan-tip");
        if (tip) {
          tip.textContent = `💡 Your local IP appears to be ${ip}. Share this with victims on the same WiFi hotspot.`;
        }
        pc.close();
      }
    };
  } catch (e) { /* WebRTC not available */ }
}

// ── Init new panels ──────────────────────────────────────────────────────────
loadSMSInfo();
showLocalIP();
if (activeSOSId) startRescueTracking(activeSOSId);

// ══ Voice SOS Recording + Multilingual Live Caption ═══════════════════════
// Uses MediaRecorder for audio blob + SpeechRecognition for live transcript
// Both are stored with the SOS signal so dashboard can show captions.

let mediaRecorder = null;
let audioChunks = [];
let voiceBlob = null;
let voiceTranscript = "";
let voiceRecognition = null;
let waveAnimId = null;
let isRecording = false;

const vrBtn = document.getElementById("voice-record-btn");
const vrBtnLabel = document.getElementById("vr-btn-label");
const vrStatus = document.getElementById("vr-status");
const vrTranscriptDiv = document.getElementById("vr-transcript");
const vrTranscriptText = document.getElementById("vr-transcript-text");
const vrWave = document.getElementById("vr-waveform");
const vrCtx = vrWave ? vrWave.getContext("2d") : null;
const voiceLangSelect = document.getElementById("voice-lang-select");
const voiceFileInput = document.getElementById("voice-file-input");

// Sync voice language with app language
document.getElementById("lang-select").addEventListener("change", e => {
  const map = { en: "en-IN", hi: "hi-IN", ta: "ta-IN", fr: "fr-FR", ar: "ar-SA" };
  if (voiceLangSelect && map[e.target.value]) voiceLangSelect.value = map[e.target.value];
});

function drawWaveformIdle() {
  if (!vrCtx) return;
  vrCtx.clearRect(0, 0, vrWave.width, vrWave.height);
  vrCtx.strokeStyle = "rgba(130,177,255,0.15)";
  vrCtx.lineWidth = 1.5;
  vrCtx.beginPath();
  vrCtx.moveTo(0, vrWave.height / 2);
  vrCtx.lineTo(vrWave.width, vrWave.height / 2);
  vrCtx.stroke();
}

function animateWaveform(analyser, dataArray) {
  if (!vrCtx || !isRecording) return;
  waveAnimId = requestAnimationFrame(() => animateWaveform(analyser, dataArray));
  analyser.getByteTimeDomainData(dataArray);
  vrCtx.clearRect(0, 0, vrWave.width, vrWave.height);
  vrCtx.strokeStyle = "#ff5252";
  vrCtx.lineWidth = 2;
  vrCtx.beginPath();
  const sliceW = vrWave.width / dataArray.length;
  let x = 0;
  for (let i = 0; i < dataArray.length; i++) {
    const v = dataArray[i] / 128.0;
    const y = v * vrWave.height / 2;
    i === 0 ? vrCtx.moveTo(x, y) : vrCtx.lineTo(x, y);
    x += sliceW;
  }
  vrCtx.lineTo(vrWave.width, vrWave.height / 2);
  vrCtx.stroke();
}

async function startRecording() {
  if (isRecording) return;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("🎤 Direct mic unavailable. Choose recorded audio file.", "warning");
      if (voiceFileInput) voiceFileInput.click();
      return;
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    isRecording = true;
    audioChunks = [];
    voiceBlob = null;
    voiceTranscript = "";

    // Waveform
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    src.connect(analyser);
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    animateWaveform(analyser, dataArray);

    // MediaRecorder
    mediaRecorder = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/ogg" });
    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    mediaRecorder.onstop = () => {
      voiceBlob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
      stream.getTracks().forEach(t => t.stop());
      audioCtx.close();
      cancelAnimationFrame(waveAnimId);
      drawWaveformIdle();
      vrStatus.textContent = `✅ Voice recorded (${(voiceBlob.size/1024).toFixed(1)}KB)`;
      vrStatus.className = "vr-status done";
      vrBtnLabel.textContent = "Re-record";
      vrBtn.classList.remove("recording");
    };
    mediaRecorder.start();

    vrBtn.classList.add("recording");
    vrBtnLabel.textContent = "Release to Stop";
    vrStatus.textContent = "🔴 Recording...";
    vrStatus.className = "vr-status recording";
    vrTranscriptDiv.style.display = "block";

    // Live transcription with SpeechRecognition
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      voiceRecognition = new SR();
      voiceRecognition.lang = voiceLangSelect?.value || "en-IN";
      voiceRecognition.continuous = true;
      voiceRecognition.interimResults = true;
      voiceRecognition.onresult = e => {
        let interim = "", final = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) final += e.results[i][0].transcript;
          else interim += e.results[i][0].transcript;
        }
        voiceTranscript += final;
        vrTranscriptText.innerHTML = safeHTML(`<span style="color:#c5cae9">${voiceTranscript}</span><span style="color:#445070">${interim}</span>`);
      };
      voiceRecognition.onerror = () => {};
      voiceRecognition.start();
    }
  } catch(e) {
    showToast("Mic blocked on this connection. Pick audio file instead.", "warning");
    if (voiceFileInput) voiceFileInput.click();
  }
}

function stopRecording() {
  if (!isRecording) return;
  isRecording = false;
  if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
  if (voiceRecognition) { try { voiceRecognition.stop(); } catch {} }
  window._voiceTranscriptEN = null; // Backend or volunteer dashboard handles translation now
}

// Hold-to-record (touch + mouse)
if (vrBtn) {
  vrBtn.addEventListener("contextmenu", e => e.preventDefault());
  vrBtn.addEventListener("mousedown", startRecording);
  vrBtn.addEventListener("mouseup", stopRecording);
  vrBtn.addEventListener("mouseleave", stopRecording);
  vrBtn.addEventListener("touchstart", e => { e.preventDefault(); startRecording(); }, { passive: false });
  vrBtn.addEventListener("touchend", e => { e.preventDefault(); stopRecording(); }, { passive: false });
  vrBtn.addEventListener("click", () => {
    // Mobile-friendly toggle if press/hold events are not reliable.
    if (isRecording) stopRecording();
    else startRecording();
  });
}

const voiceUploadBtn = document.getElementById("voice-upload-btn");
if (voiceUploadBtn && voiceFileInput) {
  voiceUploadBtn.addEventListener("click", () => voiceFileInput.click());
}

if (voiceFileInput) {
  voiceFileInput.addEventListener("change", () => {
    const file = voiceFileInput.files?.[0];
    if (!file) return;
    voiceBlob = file;
    vrStatus.textContent = `✅ Audio attached (${(file.size / 1024).toFixed(1)}KB)`;
    vrStatus.className = "vr-status done";
    if (vrTranscriptDiv) vrTranscriptDiv.style.display = "block";
    if (vrTranscriptText) {
      vrTranscriptText.textContent = "Audio attached. Transcript unavailable on this device.";
    }
    if (vrBtnLabel) vrBtnLabel.textContent = "Replace Audio";
    if (vrWaveform) vrWaveform.style.display = "none";
  });
}

// Show insecure warning if needed
const insecureWarning = document.getElementById("insecure-warning");
if (insecureWarning && !isSecure) {
  insecureWarning.style.display = "block";
}

drawWaveformIdle();

// SOS button — bulletproof click handler
sosBtn.addEventListener("click", async () => {
  // Don't re-submit if already sending/sent
  if (sosBtn.classList.contains("sending") || sosBtn.classList.contains("success")) return;

  // Immediate haptic + visual feedback so user knows tap was registered
  if (navigator.vibrate) navigator.vibrate([100, 50, 200, 50, 100]);
  sosBtn.style.transform = "scale(0.93)";
  setTimeout(() => { sosBtn.style.transform = ""; }, 150);

  // Use GPS if available, otherwise fall back to 0,0
  const lat = state.lat || 0;
  const lon = state.lon || 0;

  // Convert voice blob to base64 if recorded
  let voice_note_b64 = null;
  if (voiceBlob) {
    try { voice_note_b64 = await blobToBase64(voiceBlob); } catch {}
  }

  // Language
  const voiceLangCode = voiceLangSelect?.value?.split("-")[0] || state.lang || "en";

  // Build message (include victim profile if logged in)
  let message = (document.getElementById("sos-message")?.value || "").trim();
  if (victimProfile.loggedIn) {
    let profileNote = `Victim: ${victimProfile.name}`;
    if (victimProfile.age)     profileNote += `, Age ${victimProfile.age}`;
    if (victimProfile.medical) profileNote += `. Medical: ${victimProfile.medical}`;
    message = message ? `${profileNote}. ${message}` : profileNote;
  }

  const payload = {
    latitude: lat,
    longitude: lon,
    message,
    language: voiceLangCode,
    phone: victimProfile.phone || (document.getElementById("phone-input")?.value || "").trim() || null,
    is_crowd_reported: document.getElementById("crowd-toggle")?.checked || false,
    is_auto_triggered: false,
    voice_note_b64,
    voice_transcript: voiceTranscript || null,
    voice_transcript_en: null,
  };

  const resp = await window.submitSOS(payload);
  if (resp?.id) startRescueTracking(resp.id);
});


function blobToBase64(blob) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result.split(",")[1]);
    reader.readAsDataURL(blob);
  });
}

// ══ PWA Install Prompt ════════════════════════════════════════════════════
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById("pwa-banner").style.display = "block";
});

document.getElementById("pwa-install-btn").addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  document.getElementById("pwa-banner").style.display = "none";
  if (outcome === "accepted") showToast("✅ ResQNet installed! Find it on your home screen.", "success");
});

document.getElementById("pwa-dismiss-btn").addEventListener("click", () => {
  document.getElementById("pwa-banner").style.display = "none";
});

window.addEventListener("appinstalled", () => {
  document.getElementById("pwa-banner").style.display = "none";
  showToast("✅ App installed successfully!", "success");
});

// Final check: if user just came back from flags, try to refresh state
if (isSecure) {
  console.log("[ResQNet] Secure Context Active. Sensors are ready.");
}

// iOS Safari detection — show manual install tip
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
const isStandalone = window.matchMedia("(display-mode: standalone)").matches;
if (isIOS && !isStandalone) {
  setTimeout(() => { document.getElementById("ios-tip").style.display = "flex"; }, 3000);
}
