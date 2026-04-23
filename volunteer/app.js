/**
 * ResQNet Mission Control — app.js (v2 — Full Navigation Edition)
 * Features: OSRM real-road routing, live GPS tracking, severity heatmap,
 *           voice guidance, ETA display, danger-zone cluster warnings,
 *           turn-by-turn directions, WebSocket real-time feed.
 */

'use strict';

// ── WebSocket ───────────────────────────────────────────────────────────────
// Force backend port to 8000 so the python simple server doesn't break API calls
const backendHost = location.hostname + ':8000';
// The backend is actively running an HTTPS/SSL server for microphone support, so we must force WSS.
const wsProtocol = 'wss';
const socket = new WebSocket(`${wsProtocol}://${backendHost}/ws`);

// API configuration
const API_BASE = `https://${backendHost}/api`;
const MAP_REFRESH_INTERVAL = 30000;
const wsLabel = document.getElementById('ws-label');

socket.addEventListener('open', () => {
  wsDot.classList.add('live');
  wsLabel.textContent = 'Live';
});
socket.addEventListener('close', () => {
  wsDot.classList.remove('live');
  wsLabel.textContent = 'Reconnecting…';
  setTimeout(() => location.reload(), 4000);
});
socket.addEventListener('message', event => {
  const payload = JSON.parse(event.data);
  if (payload.type === 'new_sos') {
    addOrUpdateSignal(payload.data);
    updateStats();
    updateHeatmap();
  } else if (['sos_update','sos_claimed','mission_update'].includes(payload.type)) {
    const sosData = payload.data?.sos || payload.sos; // Handle both formats
    if (sosData) addOrUpdateSignal(sosData);
    updateStats();
  } else if (payload.type === 'volunteer_moved') {
    // Update volunteer marker on map if it exists
    updateVolunteerMapMarker(payload);
  }
});

// ── State ───────────────────────────────────────────────────────────────────
let signals        = [];
let volunteer      = null;
let volunteerPos   = null;   // {latitude, longitude}
let map, markersLayer, heatLayer, routeLayer, volMarkersLayer;
let heatmapVisible = true;
let gpsWatchId     = null;

// ── Navigation state ────────────────────────────────────────────────────────
let navMap = null;
let navVolMarker = null;
let navVicMarker = null;
let navRouteLine  = null;
let navDangerCircles = [];
let navVoiceOn   = true;
let navSteps     = [];          // OSRM step objects
let navCurrentStep = 0;
let navLastSpoken  = -1;
let navSOS         = null;      // victim SOS object
let navEtaSeconds  = 0;
let navDistM       = 0;
let navEtaInterval = null;

// ── Helpers ─────────────────────────────────────────────────────────────────
function fmtDate(ts) {
  return new Date(ts).toLocaleString('en-US', { hour12: false });
}
function fmtDist(m) {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}
function fmtEta(seconds) {
  const min = Math.round(seconds / 60);
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)}h ${min % 60}m`;
}
function sevClass(label) {
  if (!label) return 'sev-medium';
  const l = label.toLowerCase();
  if (l.includes('crit')) return 'sev-high';
  if (l.includes('high')) return 'sev-high';
  if (l.includes('low'))  return 'sev-low';
  return 'sev-medium';
}
function routeColor(severity) {
  if (!severity) return '#ff4454';
  const l = severity.toLowerCase();
  if (l.includes('crit')) return '#ff1744';
  if (l.includes('high')) return '#ff9800';
  return '#ff4454';
}

// ── Feed rendering ───────────────────────────────────────────────────────────
function buildFeedCard(sos) {
  const card = document.createElement('div');
  card.className = 'sos-card';
  card.id = `sos-${sos.id}`;

  const sevLabel = sos.severity_label || 'Medium';
  const audioHtml = sos.voice_note_b64
    ? `<div class="sos-audio"><audio controls src="data:audio/webm;base64,${sos.voice_note_b64}"></audio></div>`
    : '';

  card.innerHTML = `
    <div class="sos-head">
      <span class="severity-badge ${sevClass(sevLabel)}">${sevLabel.toUpperCase()}</span>
      <span class="sos-id">#${sos.id}</span>
      <span class="sos-status">${sos.status.toUpperCase()}</span>
      <span class="sos-time">${fmtDate(sos.created_at)}</span>
    </div>
    <div class="sos-body">${sos.message || '(Voice/GPS SOS — listen to audio)'}</div>
    ${audioHtml}
    <div class="translated-text" id="tr-${sos.id}"></div>
    <div class="sos-meta">
      <span>🌐 ${(sos.detected_language || sos.language || 'en').toUpperCase()}</span>
      ${sos.detected_language ? '<span style="color:#00ff7f;font-weight:bold;">(AI DETECTED)</span>' : ''}
      <span>📍 ${sos.latitude.toFixed(4)}, ${sos.longitude.toFixed(4)}</span>
      <span>${sos.voice_note_b64 ? '🎙️ Voice' : '📝 Text'}</span>
    </div>
    <div class="sos-actions" id="actions-${sos.id}"></div>
  `;

  const actions = card.querySelector(`#actions-${sos.id}`);

  // Translate
  const trBtn = document.createElement('button');
  const isVoice = !!sos.voice_note_b64;
  trBtn.className = `btn btn-translate btn-sm ${isVoice ? 'pulse-btn' : ''}`;
  trBtn.textContent = isVoice ? '🎙️ Translate Voice' : '🌐 Translate Text';
  trBtn.addEventListener('click', async () => {
    trBtn.textContent = 'Translating…'; trBtn.disabled = true;
    const res  = await fetch(`/api/sos/${sos.id}/translate`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      const box = document.getElementById(`tr-${sos.id}`);
      box.textContent = `🇬🇧 ${data.translated_text}`;
      box.classList.add('visible');
      trBtn.textContent = '✅ Translated';
      trBtn.classList.remove('pulse-btn');
      trBtn.disabled = true;
    } else { trBtn.textContent = '🌐 Translate'; trBtn.disabled = false; }
  });
  actions.appendChild(trBtn);

  // Claim
  const claimBtn = document.createElement('button');
  claimBtn.className = 'btn btn-success btn-sm';
  claimBtn.textContent = sos.status === 'active' ? '🚑 Claim Rescue' : '✅ Claimed';
  claimBtn.disabled = !volunteer || sos.status !== 'active';
  claimBtn.addEventListener('click', async () => {
    if (!volunteer) return alert('Register as a volunteer first.');
    claimBtn.textContent = 'Claiming…';
    const res  = await fetch(`/api/rescue/claim/${sos.id}?volunteer_id=${volunteer.id}`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) { alert(data.detail || 'Unable to claim.'); claimBtn.textContent = '🚑 Claim Rescue'; return; }
    sos.status = 'claimed';
    claimBtn.textContent = '✅ Claimed';
    claimBtn.disabled = true;
    navBtn.style.display = 'inline-flex';
    gmapBtn.style.display = 'inline-flex';
    updateStats();
    highlightRoute(sos);
  });
  actions.appendChild(claimBtn);

  // Navigate — opens built-in navigation panel (Module 7)
  const navBtn = document.createElement('button');
  navBtn.className = 'btn btn-nav btn-sm';
  navBtn.innerHTML = '🧭 Built-in Navi';
  navBtn.style.display = sos.status === 'claimed' ? 'inline-flex' : 'none';
  navBtn.addEventListener('click', () => startNavigation(sos));
  actions.appendChild(navBtn);

  // External Google Maps tracker
  const gmapBtn = document.createElement('button');
  gmapBtn.className = 'btn btn-primary btn-sm';
  gmapBtn.style.background = '#3273f6';
  gmapBtn.innerHTML = '📍 Open Google Maps';
  gmapBtn.style.display = sos.status === 'claimed' ? 'inline-flex' : 'none';
  gmapBtn.addEventListener('click', () => {
    let url = `https://www.google.com/maps/search/?api=1&query=${sos.latitude},${sos.longitude}`;
    if (volunteerPos) {
      url = `https://www.google.com/maps/dir/?api=1&origin=${volunteerPos.latitude},${volunteerPos.longitude}&destination=${sos.latitude},${sos.longitude}&travelmode=driving`;
    }
    window.open(url, '_blank');
  });
  actions.appendChild(gmapBtn);

  return card;
}

function refreshFeed() {
  const list = document.getElementById('feed-list');
  list.innerHTML = '';
  if (signals.length === 0) {
    list.innerHTML = `<div class="empty-state"><div class="es-icon">📡</div><p>No active SOS signals right now.<br/>New alerts appear here instantly.</p></div>`;
    return;
  }
  signals.slice()
    .sort((a, b) => Number(b.id) - Number(a.id))
    .forEach(sos => list.appendChild(buildFeedCard(sos)));
}

function addOrUpdateSignal(sos) {
  const idx = signals.findIndex(s => s.id === sos.id);
  if (idx >= 0) {
    // Merge new data but RETAIN audio if the update is a "slim" version or missing audio
    const existing = signals[idx];
    signals[idx] = { 
      ...existing, 
      ...sos,
      voice_note_b64: sos.voice_note_b64 || existing.voice_note_b64 
    };
  } else {
    signals.push(sos);
  }
  refreshFeed();
  addMapMarker(sos);
}

// ── Stats ────────────────────────────────────────────────────────────────────
async function updateStats() {
  try {
    const res = await fetch('/api/sos/stats');
    const s   = await res.json();
    document.getElementById('stat-active').textContent    = s.active;
    document.getElementById('stat-claimed').textContent   = s.claimed;
    document.getElementById('stat-resolved').textContent  = s.resolved;
    document.getElementById('stat-vols').textContent      = s.volunteers;
    document.getElementById('chart-active').textContent   = s.active;
    document.getElementById('chart-claimed').textContent  = s.claimed;
    document.getElementById('chart-resolved').textContent = s.resolved;
    document.getElementById('chart-total').textContent    = s.total;
  } catch {}
}

// ── Tactical Map (overview) ───────────────────────────────────────────────────
function initMap() {
  map = L.map('map', { zoomControl: true }).setView([20.5937, 78.9629], 5);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap &copy; CartoDB', maxZoom: 18,
  }).addTo(map);
  markersLayer  = L.layerGroup().addTo(map);
  routeLayer    = L.layerGroup().addTo(map);
  volMarkersLayer = L.layerGroup().addTo(map);
  window.map = map;
}

function addMapMarker(sos) {
  if (!map || !sos) return;
  const existing = markersLayer.getLayers().find(l => l.options.sosId === sos.id);
  if (existing) {
    existing.setLatLng([sos.latitude, sos.longitude]);
    return;
  }
  
  const color = sos.status === 'active' ? '#ff4454' : sos.status === 'claimed' ? '#5b8fff' : '#22d06e';
  const m = L.circleMarker([sos.latitude, sos.longitude], {
    radius: 10,
    fillColor: color,
    color: '#fff',
    weight: 2,
    fillOpacity: 0.9,
    sosId: sos.id,
    className: sos.status === 'active' ? 'sos-pulse' : ''
  });

  const popupContent = `
    <div class="map-popup-custom">
      <div class="popup-title">SOS #${sos.id}</div>
      <div class="popup-msg">${sos.message || '(Voice Message / GPS Alert)'}</div>
      <div class="popup-status" style="color:${color}">${sos.status.toUpperCase()}</div>
      <button class="btn btn-primary btn-sm" style="width:100%;margin-top:8px;" onclick="showSection('feed')">View in Feed</button>
    </div>
  `;
  m.bindPopup(popupContent);
  m.addTo(markersLayer);
}

function updateVolunteerMapMarker(payload) {
  // Show volunteer positions on the overview map
  if (!map || !payload.lat || !payload.lng) return;
  const id = `vol-${payload.volunteer_id}`;
  const existing = volMarkersLayer.getLayers().find(l => l.options.volId === id);
  if (existing) {
    existing.setLatLng([payload.lat, payload.lng]);
  } else {
    const m = L.circleMarker([payload.lat, payload.lng], {
      radius: 7, fillColor: '#22d06e', color: '#fff', weight: 2, fillOpacity: 0.95, volId: id,
    }).bindTooltip('Volunteer', { direction: 'right' });
    m.addTo(volMarkersLayer);
  }
}

function highlightRoute(sos) {
  routeLayer.clearLayers();
  if (!volunteerPos) return;
  const vic = [sos.latitude, sos.longitude];
  const vol = [volunteerPos.latitude, volunteerPos.longitude];
  const line = L.polyline([vol, vic], { color: '#0cf6f6', weight: 4, dashArray: '8 10' }).addTo(routeLayer);
  L.circleMarker(vol, { radius: 9, fillColor: '#22d06e', color: '#fff', weight: 2, fillOpacity: 1 })
    .bindTooltip('YOU', { permanent: true, direction: 'right' }).addTo(routeLayer);
  L.circleMarker(vic, { radius: 9, fillColor: '#ff4454', color: '#fff', weight: 2, fillOpacity: 1 })
    .bindTooltip('VICTIM', { permanent: true, direction: 'left' }).addTo(routeLayer);
  map.fitBounds(line.getBounds().pad(0.4));
}

// ── Heatmap ───────────────────────────────────────────────────────────────────
const HEAT_WEIGHT = { critical: 1.0, high: 0.7, medium: 0.4, low: 0.2 };

async function updateHeatmap() {
  if (!map) return;
  try {
    const res     = await fetch('/api/analytics/heatmap');
    const payload = await res.json();
    const pts     = (payload.heatmap || payload).map(p => {
      // Use severity weight if available, default 0.5
      const w = HEAT_WEIGHT[(p.severity || 'medium').toLowerCase()] ?? 0.5;
      return [p.lat, p.lon, w];
    });
    if (heatLayer) map.removeLayer(heatLayer);
    heatLayer = L.heatLayer(pts, {
      radius: 40, blur: 28, maxZoom: 15,
      gradient: { 0.2: '#22c1ff', 0.4: '#f0e040', 0.7: '#ff9d3c', 1.0: '#ff3c49' },
    });
    if (heatmapVisible) heatLayer.addTo(map);
  } catch {}
}

function toggleHeatmap() {
  if (!heatLayer) return;
  heatmapVisible = !heatmapVisible;
  const btn = document.getElementById('heatmapToggleBtn');
  if (heatmapVisible) {
    heatLayer.addTo(map);
    if (btn) btn.textContent = '🔥 Hide Heatmap';
  } else {
    map.removeLayer(heatLayer);
    if (btn) btn.textContent = '🔥 Show Heatmap';
  }
}

// Expose for onclick
window.toggleHeatmap = toggleHeatmap;

// ── Volunteer Registration ────────────────────────────────────────────────────
document.getElementById('register-vol').addEventListener('click', async () => {
  const name      = document.getElementById('vol-name').value.trim();
  const specialty = document.getElementById('vol-specialty').value;
  if (!name) return alert('Please enter your name first.');
  const body = { name, specialty };
  if (volunteerPos) {
    body.latitude  = volunteerPos.latitude;
    body.longitude = volunteerPos.longitude;
  }
  try {
    const res  = await fetch('/api/volunteer/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Registration failed');
    volunteer = data;
    localStorage.setItem('resqnet_vol_id',   String(volunteer.id));
    localStorage.setItem('resqnet_vol_name', volunteer.name);
    const box = document.getElementById('vol-info');
    box.innerHTML = `Registered as <strong>${volunteer.name}</strong> · ID ${volunteer.id}<br/>Specialty: ${volunteer.specialty}`;
    box.classList.add('visible');
    document.querySelectorAll('.btn-success').forEach(btn => {
      if (btn.textContent.includes('Claim')) btn.disabled = false;
    });
    updateStats();
    // Start GPS tracking after registration
    startGPSTracking();
  } catch (err) {
    alert('Registration failed: ' + err.message);
  }
});

document.getElementById('detect-vol-loc').addEventListener('click', () => {
  if (!navigator.geolocation) return alert('Geolocation not supported.');
  navigator.geolocation.getCurrentPosition(
    pos => {
      volunteerPos = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      const box = document.getElementById('vol-info');
      box.textContent = `GPS captured: ${volunteerPos.latitude.toFixed(4)}, ${volunteerPos.longitude.toFixed(4)}`;
      box.classList.add('visible');
    },
    () => alert('Unable to get location. Please grant GPS permission.'),
    { enableHighAccuracy: true, timeout: 12000 }
  );
});

// ── Live GPS Tracking ─────────────────────────────────────────────────────────
function startGPSTracking() {
  if (!navigator.geolocation || !volunteer) return;
  if (gpsWatchId !== null) navigator.geolocation.clearWatch(gpsWatchId);

  gpsWatchId = navigator.geolocation.watchPosition(
    async pos => {
      volunteerPos = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };

      // Update nav map marker if navigating
      if (navVolMarker) {
        navVolMarker.setLatLng([pos.coords.latitude, pos.coords.longitude]);
        navMap?.panTo([pos.coords.latitude, pos.coords.longitude], { animate: true });
        checkStepProgress(pos.coords.latitude, pos.coords.longitude);
      }

      // Push to backend every ~5 seconds (watchPosition handles timing)
      try {
        await fetch(`/api/volunteer/${volunteer.id}/location`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            latitude:  pos.coords.latitude,
            longitude: pos.coords.longitude,
            sos_id: navSOS?.id ?? null,
            heading: pos.coords.heading ?? null,
            speed: pos.coords.speed ? pos.coords.speed * 3.6 : null, // m/s → km/h
          }),
        });
      } catch {}

      // Update distance display in nav panel
      if (navSOS) {
        const d = haversineKm(pos.coords.latitude, pos.coords.longitude, navSOS.latitude, navSOS.longitude);
        navDistM = d * 1000;
        navEtaSeconds = (d / 35) * 3600;
        document.getElementById('navDistLeft').textContent = fmtDist(navDistM);
        document.getElementById('navETA').textContent = fmtEta(navEtaSeconds);
        document.getElementById('navSpeed').textContent =
          pos.coords.speed ? `${(pos.coords.speed * 3.6).toFixed(0)}` : '—';
      }
    },
    () => {},
    { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
  );
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── Initial Load ──────────────────────────────────────────────────────────────
async function loadSignals() {
  try {
    const res = await fetch('/api/sos?limit=100');
    signals = await res.json();
    refreshFeed();
    signals.forEach(addMapMarker);
    if (signals.length > 0 && window.map) {
      const g = L.featureGroup(markersLayer.getLayers());
      if (g.getBounds().isValid()) window.map.fitBounds(g.getBounds().pad(0.2));
    }
  } catch {}
}

window.addEventListener('load', () => {
  initMap();
  loadSignals();
  updateStats();
  updateHeatmap();
  setInterval(updateHeatmap, 30000);

  // Reload existing volunteer session
  const savedId   = localStorage.getItem('resqnet_vol_id');
  const savedName = localStorage.getItem('resqnet_vol_name');
  if (savedId) {
    volunteer = { id: parseInt(savedId), name: savedName };
    document.getElementById('vol-name').value = savedName || '';
    document.getElementById('vol-info').innerHTML = `Resuming session as <strong>${savedName}</strong> · ID ${savedId}`;
    document.getElementById('vol-info').classList.add('visible');
    startGPSTracking();
  }
});


// ═══════════════════════════════════════════════════════════════════════════════
// MODULE 7 — REAL-WORLD NAVIGATION (Inline Panel)
// ═══════════════════════════════════════════════════════════════════════════════

// ── Start navigation from SOS object ─────────────────────────────────────────
function startNavigation(sos) {
  navSOS         = sos;
  navCurrentStep = 0;
  navLastSpoken  = -1;
  navSteps       = [];

  // Switch to navigate tab
  showSection('navigate', document.getElementById('nav-tab-navigate'));

  // Fill victim card
  document.getElementById('navVictimCard').style.display = 'block';
  document.getElementById('navVictimName').textContent = `SOS #${sos.id}`;
  document.getElementById('navVictimMsg').textContent  = sos.message || '(Voice SOS)';
  document.getElementById('navMissionId').style.display = 'block';
  document.getElementById('navMissionId').textContent = `MISSION #${sos.id}`;

  // Reset stats
  ['navDistLeft','navETA','navTotal','navSpeed'].forEach(id => {
    document.getElementById(id).textContent = '--';
  });
  document.getElementById('navDirText').textContent = 'Fetching route via OSRM…';
  document.getElementById('navDirDist').textContent = '';
  document.getElementById('navStepsList').innerHTML =
    '<div style="color:#555;padding:12px;text-align:center;font-size:0.8rem;"><i class="fa-solid fa-spinner fa-spin"></i> Loading route…</div>';

  // Start UI change immediately
  showSection('navigate');
  
  // Allow layout to settle before init
  setTimeout(() => {
    navInitMap(sos);
    
    // Reset the main start button
    const startBtn = document.getElementById('navMainStartBtn');
    if (startBtn) {
      startBtn.innerHTML = '<i class="fa-solid fa-play"></i> START MISSION';
      startBtn.className = 'btn btn-primary pulse-btn';
      startBtn.style.display = 'block';
      startBtn.onclick = () => {
        startBtn.innerHTML = '<i class="fa-solid fa-truck-fast"></i> MISSION IN PROGRESS';
        startBtn.className = 'btn btn-success';
        startBtn.classList.remove('pulse-btn');
        navSpeak("Mission started. Follow the route to reach the victim.");
        if (navSteps.length > 0) navShowStep(0);
        // Start tracking logic if needed
      };
    }
  }, 50);
}
window.startNavigation = startNavigation;

// ── Init nav map ──────────────────────────────────────────────────────────────
function navInitMap(sos) {
  const vicLat = sos.latitude;
  const vicLng = sos.longitude;
  const volLat = volunteerPos?.latitude  ?? (vicLat - 0.012);
  const volLng = volunteerPos?.longitude ?? (vicLng - 0.010);

  if (!navMap) {
    console.log("Initializing navMap...");
    navMap = L.map('nav-map', { 
      zoomControl: false, 
      attributionControl: true,
      fadeAnimation: true
    }).setView([volLat, volLng], 15);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; CartoDB', maxZoom: 20
    }).addTo(navMap);

    L.control.zoom({ position: 'bottomright' }).addTo(navMap);
    window.navMap = navMap;
  } else {
    navMap.setView([volLat, volLng], 15);
  }
  
  // Force size refresh
  setTimeout(() => navMap.invalidateSize(), 100);
  setTimeout(() => navMap.invalidateSize(), 500);

  // Volunteer marker
  if (navVolMarker) navMap.removeLayer(navVolMarker);
  navVolMarker = L.marker([volLat, volLng], { icon: navMakeVolIcon(), zIndexOffset: 1000 })
    .bindPopup('<b style="color:#ff4454">🚑 YOU (Volunteer)</b>').addTo(navMap);

  // Victim marker
  if (navVicMarker) navMap.removeLayer(navVicMarker);
  navVicMarker = L.marker([vicLat, vicLng], { icon: navMakeVicIcon(), zIndexOffset: 900 })
    .bindPopup(`<b style="color:#ff4454">🆘 VICTIM SOS #${sos.id}</b><br>${sos.message || ''}`)
    .addTo(navMap);
  navVicMarker.openPopup();

  // Clear old route line
  if (navRouteLine) { navMap.removeLayer(navRouteLine); navRouteLine = null; }
  navDangerCircles.forEach(c => navMap.removeLayer(c));
  navDangerCircles = [];

  // Fetch OSRM route
  navFetchRoute(volLat, volLng, vicLat, vicLng, sos.severity_label);

  // Draw danger zone warnings
  navDrawDangerZones();
}

// ── OSRM Route Fetch (via backend proxy) ─────────────────────────────────────
async function navFetchRoute(volLat, volLng, vicLat, vicLng, severity) {
  try {
    const url = `/api/volunteer/route/osrm?vol_lat=${volLat}&vol_lng=${volLng}&vic_lat=${vicLat}&vic_lng=${vicLng}`;
    const res  = await fetch(url);
    if (!res.ok) throw new Error('OSRM error');
    const data = await res.json();

    navDistM      = data.distance_m;
    navEtaSeconds = data.duration_s;
    navSteps      = data.steps;

    // Draw route as GeoJSON
    const color = routeColor(severity);
    if (navRouteLine) navMap.removeLayer(navRouteLine);

    // GeoJSON coords are [lng, lat] — Leaflet wants [lat, lng]
    const latlngs = data.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
    navRouteLine = L.polyline(latlngs, {
      color: '#ffffff', weight: 9, opacity: 1
    }).addTo(navMap);
    L.polyline(latlngs, { color, weight: 6, opacity: 1 }).addTo(navMap);
    L.polyline(latlngs, { color: '#fff', weight: 2, opacity: 0.4, dashArray: '6 10' }).addTo(navMap);

    navMap.fitBounds(navRouteLine.getBounds(), { padding: [40, 40] });

    // Update stats
    document.getElementById('navTotal').textContent = fmtDist(navDistM);
    navUpdateStats();
    navRenderSteps(navSteps);
    navShowStep(0);

    document.getElementById('navPlayBtn').textContent = '⏸ Live';
    navSpeak(`Route loaded. Distance ${fmtDist(navDistM)}. Duration ${fmtEta(navEtaSeconds)}. Starting navigation.`);

    // Start periodic ETA refresh every 30 s
    if (navEtaInterval) clearInterval(navEtaInterval);
    navEtaInterval = setInterval(navRefreshETA, 30000);

  } catch (err) {
    // Fallback straight-line route
    console.warn('OSRM failed, using straight line', err);
    navFallbackRoute(volLat, volLng, vicLat, vicLng);
  }
}

function navFallbackRoute(volLat, volLng, vicLat, vicLng) {
  const d = haversineKm(volLat, volLng, vicLat, vicLng);
  navDistM      = d * 1000;
  navEtaSeconds = (d / 35) * 3600;
  navSteps      = [
    { instruction: 'Head toward the victim', maneuver_type: 'depart', distance: navDistM, duration: navEtaSeconds },
    { instruction: 'Arrive at victim location', maneuver_type: 'arrive', distance: 0, duration: 0 }
  ];
  const route = [[volLat, volLng], [vicLat, vicLng]];
  if (navRouteLine) navMap.removeLayer(navRouteLine);
  L.polyline(route, { color: '#fff', weight: 9, opacity: 1 }).addTo(navMap);
  navRouteLine = L.polyline(route, { color: '#ff4454', weight: 6, opacity: 1 }).addTo(navMap);
  navMap.fitBounds(navRouteLine.getBounds(), { padding: [40, 40] });
  document.getElementById('navTotal').textContent = fmtDist(navDistM);
  navUpdateStats();
  navRenderSteps(navSteps);
  navShowStep(0);
}

// ── Danger Zone Warnings ──────────────────────────────────────────────────────
function navDrawDangerZones() {
  if (!navMap || signals.length < 2) return;
  // Simple cluster detection: group SOS within 1 km of each other
  const clusters = [];
  signals.forEach(sos => {
    let placed = false;
    for (const c of clusters) {
      if (haversineKm(sos.latitude, sos.longitude, c.lat, c.lng) < 1) {
        c.count++;
        placed = true;
        break;
      }
    }
    if (!placed) clusters.push({ lat: sos.latitude, lng: sos.longitude, count: 1 });
  });

  clusters.filter(c => c.count >= 2).forEach(c => {
    const circle = L.circle([c.lat, c.lng], {
      radius: 600, color: '#ff9800', weight: 2, fillColor: '#ff9800', fillOpacity: 0.12,
      dashArray: '6 6',
    }).bindTooltip(
      `⚠️ Danger Zone — ${c.count} SOS reports nearby. Proceed with caution.`,
      { permanent: false, direction: 'top' }
    ).addTo(navMap);
    navDangerCircles.push(circle);
  });
}

// ── Turn-by-Turn Step Display ─────────────────────────────────────────────────
function navRenderSteps(steps) {
  const list = document.getElementById('navStepsList');
  document.getElementById('navStepBadge').textContent = `${steps.length} steps`;
  list.innerHTML = '';
  steps.forEach((step, i) => {
    const el = document.createElement('div');
    el.className = 'nav-step-item';
    el.id = `navStep-${i}`;
    const icon = navStepIcon(step);
    const dist = step.distance > 0 ? fmtDist(step.distance) : '🎯 Arrived';
    el.innerHTML = `
      <div class="nav-step-num">${i + 1}</div>
      <span style="color:#ff4454;font-size:0.78rem;min-width:14px;">${icon}</span>
      <div style="flex:1;line-height:1.4;">${navStepText(step)}</div>
      <div style="font-size:0.65rem;color:#555;white-space:nowrap;">${dist}</div>`;
    list.appendChild(el);
  });
}

function navShowStep(idx) {
  if (!navSteps.length) return;
  idx = Math.min(idx, navSteps.length - 1);
  const step = navSteps[idx];
  const text = navStepText(step);
  const dist = step.distance > 0 ? `in ${fmtDist(step.distance)}` : '— Arrived';

  document.getElementById('navArrow').innerHTML  = navStepIcon(step);
  document.getElementById('navDirText').textContent = text;
  document.getElementById('navDirDist').textContent = dist;

  document.querySelectorAll('.nav-step-item').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i < idx) el.classList.add('done');
    if (i === idx) { el.classList.add('active'); el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  });

  if (navVoiceOn && idx !== navLastSpoken) {
    const announcement = step.distance > 0
      ? `In ${fmtDist(step.distance)}, ${text}`
      : text;
    navSpeak(announcement);
    navLastSpoken = idx;
  }
}

function navStepText(step) {
  const mod  = step.maneuver_modifier || '';
  const type = step.maneuver_type || '';
  const road = step.instruction || '';
  if (type === 'arrive') return `Arrive at victim — ${road || 'destination'}`;
  if (type === 'depart') return road ? `Head on ${road}` : 'Start navigation';
  if (type === 'turn' && mod) return `Turn ${mod}${road ? ` on ${road}` : ''}`;
  if (road) return `Continue on ${road}`;
  return `${type || 'Continue'} ${mod}`.trim() || 'Continue straight';
}

function navStepIcon(step) {
  const mod  = (step.maneuver_modifier || '').toLowerCase();
  const type = (step.maneuver_type || '').toLowerCase();
  if (type === 'arrive')          return '<i class="fa-solid fa-flag-checkered"></i>';
  if (type === 'depart')          return '<i class="fa-solid fa-play"></i>';
  if (mod.includes('right'))      return '<i class="fa-solid fa-turn-right"></i>';
  if (mod.includes('left'))       return '<i class="fa-solid fa-turn-left"></i>';
  if (mod.includes('uturn'))      return '<i class="fa-solid fa-arrow-rotate-left"></i>';
  return '<i class="fa-solid fa-arrow-up"></i>';
}

// Check if volunteer has passed current step based on GPS
function checkStepProgress(lat, lng) {
  if (!navSteps.length || navCurrentStep >= navSteps.length - 1) return;
  if (!navSOS) return;

  // Simple heuristic: advance step when remaining distance drops past step threshold
  const remaining = haversineKm(lat, lng, navSOS.latitude, navSOS.longitude) * 1000;

  // Calculate expected distance at current step
  let distAhead = 0;
  for (let i = navCurrentStep; i < navSteps.length; i++) {
    distAhead += navSteps[i].distance || 0;
  }

  // When remaining ≈ distAhead - current step distance → advance
  if (navCurrentStep < navSteps.length - 2 &&
      remaining < distAhead - (navSteps[navCurrentStep].distance || 0) + 30) {
    navCurrentStep++;
    navShowStep(navCurrentStep);
  }

  // Arrival detection
  if (remaining < 30) {
    navOnArrived();
  }
}

// ── ETA Refresh ───────────────────────────────────────────────────────────────
async function navRefreshETA() {
  if (!navSOS || !volunteerPos) return;
  try {
    const url = `/api/volunteer/route/osrm?vol_lat=${volunteerPos.latitude}&vol_lng=${volunteerPos.longitude}&vic_lat=${navSOS.latitude}&vic_lng=${navSOS.longitude}`;
    const res  = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    navEtaSeconds = data.duration_s;
    navDistM      = data.distance_m;
    navUpdateStats();
  } catch {}
}

function navUpdateStats() {
  document.getElementById('navDistLeft').textContent = fmtDist(navDistM);
  document.getElementById('navETA').textContent = fmtEta(navEtaSeconds);
}

// ── Arrival ───────────────────────────────────────────────────────────────────
function navOnArrived() {
  if (navEtaInterval) clearInterval(navEtaInterval);
  navShowStep(navSteps.length - 1);
  document.getElementById('navDistLeft').textContent = '0 m';
  document.getElementById('navETA').textContent = 'Arrived!';
  navSpeak('You have arrived at the rescue location. Mission complete!');
  setTimeout(() => alert('🎯 Mission Complete! You have reached the victim.'), 500);
}

// ── Controls ──────────────────────────────────────────────────────────────────
function navPauseResume() {
  // Click = re-center map on volunteer
  if (volunteerPos && navMap) {
    navMap.setView([volunteerPos.latitude, volunteerPos.longitude], 16, { animate: true });
  }
}
window.navPauseResume = navPauseResume;

function navRecalc() {
  if (!navSOS || !volunteerPos) return;
  document.getElementById('navOffRoute').style.display = 'inline';
  document.getElementById('navDirText').textContent = 'Recalculating…';
  navSpeak('Recalculating route. Please wait.');
  navFetchRoute(
    volunteerPos.latitude, volunteerPos.longitude,
    navSOS.latitude, navSOS.longitude,
    navSOS.severity_label
  ).then(() => {
    document.getElementById('navOffRoute').style.display = 'none';
  }).catch(() => {
    document.getElementById('navOffRoute').style.display = 'none';
  });
}
window.navRecalc = navRecalc;

function navToggleVoice() {
  navVoiceOn = !navVoiceOn;
  const btn = document.getElementById('navVoiceBtn');
  btn.textContent = navVoiceOn ? '🔊' : '🔇';
  btn.classList.toggle('muted', !navVoiceOn);
  if (!navVoiceOn) window.speechSynthesis?.cancel();
  else navSpeak('Voice guidance enabled.');
}
window.navToggleVoice = navToggleVoice;

function navSpeak(text) {
  if (!navVoiceOn || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.92; u.pitch = 1.0; u.volume = 1.0; u.lang = 'en-US';
  window.speechSynthesis.speak(u);
}

// ── Custom map markers ─────────────────────────────────────────────────────────
function navMakeVolIcon() {
  const s = document.createElement('style');
  if (!document.getElementById('navRipple')) {
    s.id = 'navRipple';
    s.textContent = '@keyframes navRipple{0%{transform:scale(0.9);opacity:.8}50%{transform:scale(1.35);opacity:.2}100%{transform:scale(0.9);opacity:.8}}';
    document.head.appendChild(s);
  }
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:44px;height:44px;">
      <div style="position:absolute;inset:-4px;border-radius:50%;background:rgba(255,68,84,.22);border:2px solid rgba(255,68,84,.4);animation:navRipple 1.4s ease infinite;"></div>
      <div style="position:absolute;inset:5px;border-radius:50%;background:linear-gradient(135deg,#ff4454,#b71c1c);border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 3px 12px rgba(0,0,0,.4);">🚑</div>
    </div>`,
    iconSize: [44, 44], iconAnchor: [22, 22]
  });
}

function navMakeVicIcon() {
  return L.divIcon({
    className: '',
    html: `<div style="position:relative;width:48px;height:58px;">
      <div style="position:absolute;top:0;left:6px;right:6px;height:44px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:linear-gradient(180deg,#ff4454,#b71c1c);border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 4px 16px rgba(0,0,0,.5);">🆘</div>
      <div style="position:absolute;bottom:2px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:14px solid #b71c1c;"></div>
    </div>`,
    iconSize: [48, 60], iconAnchor: [24, 60]
  });
}
