// =====================================================================
// ResQNet — Module 7: Real-World Navigation
// app.js — Leaflet + OSRM Routing, Live Simulation, Voice Guidance
// Theme: Black & Red | Dynamic Turn-by-Turn Navigation
// =====================================================================

'use strict';

// ── Configuration ─────────────────────────────────────────────────────
const CONFIG = {
  simulationInterval: 1800,    // ms between position updates
  offRouteThreshold: 60,       // metres to trigger reroute
  rerouteDelay: 2000,          // ms before rerouting after deviation
  voiceEnabled: true,
  speedKmh: 35,                // average navigation speed km/h for ETA
  waypointReachedRadius: 12,   // metres to mark a step as completed
};

// ── State ─────────────────────────────────────────────────────────────
let map, routeControl;
let volunteerMarker, victimMarker;
let volunteerLatLng = null;
let victimLatLng   = null;
let routeCoords    = [];       // full route polyline coords
let currentSegIdx  = 0;       // which interpolated point we're on
let simInterval    = null;
let isTracking     = false;
let voiceOn        = true;
let lastSpokenStep = -1;
let allSteps       = [];
let currentStepIdx = 0;
let isRerouting    = false;
let totalDistM     = 0;
let accumulatedDistM = 0;

// ── Custom Markers ─────────────────────────────────────────────────────
function makeVolunteerIcon() {
  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;width:46px;height:46px;">
        <!-- Ripple outer ring -->
        <div style="
          position:absolute;inset:-4px;border-radius:50%;
          background:rgba(229,57,53,0.22);
          border:2px solid rgba(229,57,53,0.4);
          animation:ripple 1.4s ease infinite;"></div>
        <!-- Main circle -->
        <div style="
          position:absolute;inset:5px;border-radius:50%;
          background:linear-gradient(135deg,#e53935,#b71c1c);
          border:3px solid white;
          display:flex;align-items:center;justify-content:center;
          color:white;font-size:14px;
          box-shadow:0 3px 12px rgba(0,0,0,0.45), 0 0 0 3px rgba(229,57,53,0.4);">
          🚑
        </div>
      </div>`,
    iconSize: [46, 46],
    iconAnchor: [23, 23]
  });
}

function makeVictimIcon() {
  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;width:50px;height:60px;">
        <!-- Pulse glow -->
        <div style="
          position:absolute;top:0;left:0;right:0;height:50px;
          border-radius:50%;
          background:rgba(229,57,53,0.2);
          animation:ripple 1s ease infinite;"></div>
        <!-- Pin body -->
        <div style="
          position:absolute;top:0;left:6px;right:6px;
          height:44px;border-radius:50% 50% 50% 50% / 60% 60% 40% 40%;
          background:linear-gradient(180deg,#e53935 0%,#b71c1c 100%);
          border:3px solid white;
          display:flex;align-items:center;justify-content:center;
          font-size:18px;
          box-shadow:0 4px 16px rgba(0,0,0,0.5), 0 0 0 3px rgba(229,57,53,0.35);">
          🆘
        </div>
        <!-- Pin tail -->
        <div style="
          position:absolute;bottom:2px;left:50%;transform:translateX(-50%);
          width:0;height:0;
          border-left:7px solid transparent;
          border-right:7px solid transparent;
          border-top:14px solid #b71c1c;
          filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));"></div>
      </div>`,
    iconSize: [50, 62],
    iconAnchor: [25, 62]
  });
}

// ── Geolocation — Get volunteer's real position or fallback ───────────
function initLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(getFallbackLocation());
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);
        document.getElementById('currentCoords').textContent =
          `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
        document.getElementById('gpsAccuracy').textContent =
          `GPS: ±${Math.round(pos.coords.accuracy)}m`;
        resolve(latlng);
      },
      () => resolve(getFallbackLocation()),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
    );
  });
}

function getFallbackLocation() {
  // Default to Chennai, India (good demo area with OSRM coverage)
  document.getElementById('gpsAccuracy').textContent = 'GPS: Demo Mode';
  document.getElementById('currentCoords').textContent = 'Simulated Location';
  return L.latLng(13.0827, 80.2707); // Chennai Central
}

// ── Map Initialisation ─────────────────────────────────────────────────
async function initMap() {
  const volunteer = await initLocation();
  volunteerLatLng = volunteer;

  // Victim is placed ~1.5km north-east of volunteer for demo
  victimLatLng = L.latLng(
    volunteer.lat + 0.013,
    volunteer.lng + 0.010
  );

  map = L.map('map', {
    center: volunteer,
    zoom: 16,
    zoomControl: false,
    attributionControl: true
  });

  // Real-world Google Maps-style street map tile (Esri World Street Map)
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Sources: Esri, HERE, Garmin, USGS, EPA, NPS',
    maxZoom: 20
  }).addTo(map);

  // Zoom control (bottom-right)
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  // Place markers
  volunteerMarker = L.marker(volunteer, { icon: makeVolunteerIcon(), zIndexOffset: 1000 })
    .addTo(map)
    .bindPopup('<b style="color:#e53935">🚑 YOU (Volunteer)</b><br>Real-time position');

  victimMarker = L.marker(victimLatLng, { icon: makeVictimIcon(), zIndexOffset: 900 })
    .addTo(map)
    .bindPopup('<b style="color:#ffd600">🆘 VICTIM</b><br>SOS #7731 — Critical');

  victimMarker.openPopup();

  // Start routing
  buildRoute(volunteer, victimLatLng);
}

// ── Route Building ─────────────────────────────────────────────────────
function buildRoute(from, to) {
  setNavStatus('Calculating Route...', 'yellow');

  // Remove old route if exists
  if (routeControl) {
    try { map.removeControl(routeControl); } catch(_) {}
    routeControl = null;
  }

  routeControl = L.Routing.control({
    waypoints: [from, to],
    router: L.Routing.osrmv1({
      serviceUrl: 'https://router.project-osrm.org/route/v1',
      profile: 'driving'
    }),
    lineOptions: {
      styles: [
        { color: '#ffffff', weight: 10, opacity: 1 },       // white outline
        { color: '#e53935', weight: 7,  opacity: 1 },       // bold red route
        { color: '#ff1744', weight: 4,  opacity: 0.85 }     // bright inner line
      ],
      addWaypoints: false
    },
    addWaypoints: false,
    createMarker: () => null,   // We draw our own markers
    show: false,
    fitSelectedRoutes: true,
    showAlternatives: false
  });

  routeControl.on('routesfound', onRoutesFound);
  routeControl.on('routingerror', onRoutingError);
  routeControl.addTo(map);
}

// ── Route Found Handler ────────────────────────────────────────────────
function onRoutesFound(e) {
  const route = e.routes[0];
  allSteps      = route.instructions;
  routeCoords   = route.coordinates; // array of LatLng
  totalDistM    = route.summary.totalDistance;
  currentSegIdx = 0;
  accumulatedDistM = 0;
  currentStepIdx = 0;
  lastSpokenStep = -1;

  // Update stats
  document.getElementById('totalDistance').textContent = formatDist(totalDistM);
  updateStats(totalDistM, totalDistM);

  // Build step list in sidebar
  renderStepList(allSteps);

  // Show first instruction
  showInstruction(0);

  setNavStatus('Navigation Active', 'green');

  map.fitBounds(routeControl.getBounds(), { padding: [60, 60] });

  console.log(`✅ Route loaded: ${allSteps.length} steps, ${formatDist(totalDistM)} total`);
}

function onRoutingError(e) {
  console.warn('Routing error, using straight-line fallback:', e);
  // Fallback: generate synthetic steps
  allSteps = [
    { text: 'Head toward the victim', distance: totalDistM || 1200, type: 'Straight', maneuver:{type:'depart'} },
    { text: 'Arrive at victim location', distance: 0, type: 'DestinationReached', maneuver:{type:'arrive'} }
  ];
  routeCoords = interpolateLine(volunteerLatLng, victimLatLng, 80);
  totalDistM = volunteerLatLng.distanceTo(victimLatLng);
  document.getElementById('totalDistance').textContent = formatDist(totalDistM);
  updateStats(totalDistM, totalDistM);
  renderStepList(allSteps);
  showInstruction(0);
  setNavStatus('Navigation Active (Offline)', 'orange');

  // Draw fallback polyline — white outline + red inner for visibility on bright map
  L.polyline(routeCoords, { color: '#ffffff', weight: 10, opacity: 1 }).addTo(map);
  L.polyline(routeCoords, { color: '#e53935', weight: 6,  opacity: 1 }).addTo(map);
  map.fitBounds(L.latLngBounds([volunteerLatLng, victimLatLng]), { padding: [60, 60] });
}

// ── Interpolate a straight line into N points ─────────────────────────
function interpolateLine(a, b, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(L.latLng(
      a.lat + (b.lat - a.lat) * t,
      a.lng + (b.lng - a.lng) * t
    ));
  }
  return pts;
}

// ── Render Step List ───────────────────────────────────────────────────
function renderStepList(steps) {
  const list = document.getElementById('stepsList');
  document.getElementById('stepBadge').textContent = `${steps.length} steps`;
  list.innerHTML = '';

  steps.forEach((step, i) => {
    const item = document.createElement('div');
    item.className = 'step-item';
    item.id = `step-${i}`;
    item.innerHTML = `
      <div class="step-num">${i + 1}</div>
      <div class="step-icon">${getStepIcon(step)}</div>
      <div class="step-text">${cleanInstruction(step.text)}</div>
      <div class="step-dist">${step.distance > 0 ? formatDist(step.distance) : '🎯'}</div>
    `;
    list.appendChild(item);
  });
}

function getStepIcon(step) {
  const t = (step.type || step.maneuver?.type || '').toLowerCase();
  if (t.includes('right')) return '<i class="fa-solid fa-turn-right" style="color:#e53935"></i>';
  if (t.includes('left'))  return '<i class="fa-solid fa-turn-left"  style="color:#e53935"></i>';
  if (t.includes('arrive') || t.includes('destination')) return '<i class="fa-solid fa-flag-checkered" style="color:#ffd600"></i>';
  if (t.includes('depart') || t.includes('start')) return '<i class="fa-solid fa-play" style="color:#00e676"></i>';
  return '<i class="fa-solid fa-arrow-up" style="color:#e53935"></i>';
}

function getArrowIcon(step) {
  const t = (step.type || step.maneuver?.type || '').toLowerCase();
  if (t.includes('right'))  return '<i class="fa-solid fa-turn-right"></i>';
  if (t.includes('left'))   return '<i class="fa-solid fa-turn-left"></i>';
  if (t.includes('arrive') || t.includes('destination'))  return '<i class="fa-solid fa-flag-checkered"></i>';
  if (t.includes('uturn'))  return '<i class="fa-solid fa-arrow-rotate-left"></i>';
  return '<i class="fa-solid fa-arrow-up"></i>';
}

function cleanInstruction(text) {
  return (text || 'Continue')
    .replace(/<[^>]*>/g, '')
    .replace(/\(.*?\)/g, '')
    .trim();
}

// ── Show Instruction ───────────────────────────────────────────────────
function showInstruction(idx) {
  if (!allSteps.length) return;
  idx = Math.min(idx, allSteps.length - 1);

  const step = allSteps[idx];
  const text = cleanInstruction(step.text);
  const dist = step.distance > 0 ? `in ${formatDist(step.distance)}` : '— Arrived';

  document.getElementById('instructionArrow').innerHTML = getArrowIcon(step);
  document.getElementById('instructionText').textContent = text;
  document.getElementById('instructionDistance').textContent = dist;

  // Highlight active step
  document.querySelectorAll('.step-item').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i < idx) el.classList.add('done');
    if (i === idx) {
      el.classList.add('active');
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });

  // Voice
  if (voiceOn && idx !== lastSpokenStep) {
    speak(`${text} ${dist}`);
    lastSpokenStep = idx;
  }
}

// ── Live Simulation ────────────────────────────────────────────────────
function startTracking() {
  if (!routeCoords.length) {
    alert('Route not loaded yet. Please wait...');
    return;
  }
  isTracking = true;
  document.getElementById('trackingBtn').innerHTML = '<i class="fa-solid fa-pause"></i>';
  document.getElementById('trackingBtn').classList.add('active');

  simInterval = setInterval(simulateMove, CONFIG.simulationInterval);
}

function pauseTracking() {
  isTracking = false;
  clearInterval(simInterval);
  simInterval = null;
  document.getElementById('trackingBtn').innerHTML = '<i class="fa-solid fa-play"></i>';
  document.getElementById('trackingBtn').classList.remove('active');
}

function toggleTracking() {
  if (isTracking) pauseTracking();
  else startTracking();
}

function simulateMove() {
  if (!routeCoords.length || isRerouting) return;

  // Move ~2 points per tick (vary based on config speed)
  const step = Math.max(1, Math.floor(routeCoords.length / 60));
  currentSegIdx = Math.min(currentSegIdx + step, routeCoords.length - 1);
  const pos = routeCoords[currentSegIdx];

  // Move volunteer marker
  volunteerMarker.setLatLng(pos);
  volunteerLatLng = pos;
  map.panTo(pos, { animate: true, duration: 0.8 });

  // Update coordinate display
  document.getElementById('currentCoords').textContent =
    `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`;

  // Update speed display
  const speedDisplay = CONFIG.speedKmh + Math.round((Math.random() - 0.5) * 8);
  document.getElementById('speedValue').textContent = `${speedDisplay} km/h`;

  // Update accumulated distance
  const distFromStart = getDistAlongRoute(currentSegIdx);
  accumulatedDistM = distFromStart;
  const remaining = Math.max(0, totalDistM - accumulatedDistM);

  // Update stats
  updateStats(remaining, totalDistM);

  // Update step
  const newStep = getCurrentStepForProgress(currentSegIdx / routeCoords.length);
  if (newStep !== currentStepIdx) {
    currentStepIdx = newStep;
    showInstruction(currentStepIdx);
  }

  // Check arrival
  if (currentSegIdx >= routeCoords.length - 1) {
    onArrived();
    return;
  }

  // Off-route check (random deviation for demo — 5% chance)
  if (!isRerouting && Math.random() < 0.05) {
    triggerOffRoute();
  }
}

// ── Distance Along Route ───────────────────────────────────────────────
function getDistAlongRoute(idx) {
  let d = 0;
  for (let i = 1; i <= idx && i < routeCoords.length; i++) {
    d += routeCoords[i - 1].distanceTo(routeCoords[i]);
  }
  return d;
}

// ── Map step index to instruction ─────────────────────────────────────
function getCurrentStepForProgress(progress) {
  // Spread steps evenly across the route
  const idx = Math.floor(progress * allSteps.length);
  return Math.min(idx, allSteps.length - 2); // -2 so arrival step triggers only at end
}

// ── Stats Update ───────────────────────────────────────────────────────
function updateStats(remainingM, total) {
  document.getElementById('distanceRemaining').textContent = formatDist(remainingM);
  const etaMin = Math.max(0, (remainingM / 1000) / CONFIG.speedKmh * 60);
  document.getElementById('etaValue').textContent = formatETA(etaMin);
  document.getElementById('stepCount').textContent = currentStepIdx;
}

// ── Off Route / Reroute ────────────────────────────────────────────────
function triggerOffRoute() {
  isRerouting = true;
  pauseTracking();

  document.getElementById('offRouteIndicator').style.display = 'flex';
  document.getElementById('rerouteModal').classList.add('show');
  document.getElementById('navStatusText').textContent = 'Off Route — Rerouting';
  setNavStatus('Rerouting...', 'orange');
  speak('Off route. Recalculating. Please wait.');

  setTimeout(() => {
    document.getElementById('rerouteModal').classList.remove('show');
    document.getElementById('offRouteIndicator').style.display = 'none';
    isRerouting = false;

    // Rebuild route from current position
    buildRoute(volunteerLatLng, victimLatLng);
    setTimeout(() => {
      startTracking();
    }, 2000);
  }, CONFIG.rerouteDelay);
}

function recalculateRoute() {
  if (isRerouting) return;
  triggerOffRoute();
}

// ── Arrived ────────────────────────────────────────────────────────────
function onArrived() {
  pauseTracking();
  showInstruction(allSteps.length - 1);
  setNavStatus('Arrived!', 'green');
  speak('You have arrived at the victim location. Mission complete.');
  document.getElementById('distanceRemaining').textContent = '0 m';
  document.getElementById('etaValue').textContent = '0 min';
  document.getElementById('completeModal').style.display = 'flex';
}

// ── Formatting Helpers ─────────────────────────────────────────────────
function formatDist(metres) {
  if (metres >= 1000) return `${(metres / 1000).toFixed(1)} km`;
  return `${Math.round(metres)} m`;
}

function formatETA(minutes) {
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${m}m`;
}

// ── Voice Guidance ─────────────────────────────────────────────────────
function speak(text) {
  if (!voiceOn || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  u.pitch = 1.0;
  u.volume = 1.0;
  u.lang = 'en-US';
  window.speechSynthesis.speak(u);
}

function toggleVoice() {
  voiceOn = !voiceOn;
  const icon = document.getElementById('voiceIcon');
  const btn  = document.getElementById('voiceToggle');
  if (voiceOn) {
    icon.className = 'fa-solid fa-volume-high';
    btn.classList.remove('muted');
    speak('Voice guidance enabled.');
  } else {
    icon.className = 'fa-solid fa-volume-xmark';
    btn.classList.add('muted');
    window.speechSynthesis.cancel();
  }
}

// ── Nav Status Badge ───────────────────────────────────────────────────
function setNavStatus(text, color) {
  const badge = document.getElementById('navStatusBadge');
  const label = document.getElementById('navStatusText');
  label.textContent = text;

  // Reset classes
  badge.style.background = '';
  badge.style.borderColor = '';
  badge.style.color = '';
  badge.style.boxShadow = '';

  const colors = {
    green:  { bg:'rgba(0,230,118,0.1)', border:'rgba(0,230,118,0.35)', text:'#00e676', glow:'rgba(0,230,118,0.3)' },
    yellow: { bg:'rgba(255,214,0,0.1)', border:'rgba(255,214,0,0.35)', text:'#ffd600', glow:'rgba(255,214,0,0.3)' },
    orange: { bg:'rgba(255,152,0,0.12)', border:'rgba(255,152,0,0.35)', text:'#ff9800', glow:'rgba(255,152,0,0.3)' }
  };
  const c = colors[color] || colors.green;
  badge.style.background   = c.bg;
  badge.style.borderColor  = c.border;
  badge.style.color        = c.text;
  badge.style.boxShadow    = `0 0 12px ${c.glow}`;
}

// ── Map Utility Buttons ────────────────────────────────────────────────
function recenterMap() {
  if (volunteerLatLng) {
    map.setView(volunteerLatLng, 16, { animate: true, duration: 1 });
  }
}

function toggleSidePanel() {
  const panel = document.getElementById('sidePanel');
  panel.classList.toggle('collapsed');
}

function triggerEmergencyStop() {
  if (!confirm('Abort mission and end navigation?')) return;
  pauseTracking();
  speak('Navigation aborted. Stay safe.');
  setNavStatus('Mission Aborted', 'orange');
  document.getElementById('navStatusBadge').style.background = 'rgba(229,57,53,0.15)';
  document.getElementById('navStatusBadge').style.borderColor = 'rgba(229,57,53,0.4)';
  document.getElementById('navStatusBadge').style.color = '#e53935';
}

function closeCompleteModal() {
  document.getElementById('completeModal').style.display = 'none';
}

// ── CSS Ripple Animation (inject into head) ───────────────────────────
function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes ripple {
      0%   { transform: scale(0.95); opacity: 0.8; }
      50%  { transform: scale(1.25); opacity: 0.3; }
      100% { transform: scale(0.95); opacity: 0.8; }
    }
  `;
  document.head.appendChild(style);
}

// ── Real GPS Tracking (if browser supports) ────────────────────────────
let gpsWatchId = null;

function startGPSWatch() {
  if (!navigator.geolocation) return;

  gpsWatchId = navigator.geolocation.watchPosition(
    (pos) => {
      const latlng = L.latLng(pos.coords.latitude, pos.coords.longitude);

      // Update display
      document.getElementById('currentCoords').textContent =
        `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`;
      document.getElementById('gpsAccuracy').textContent =
        `GPS: ±${Math.round(pos.coords.accuracy)}m`;

      // If we are NOT in simulation mode, move the marker with real GPS
      if (!isTracking) {
        volunteerMarker.setLatLng(latlng);
        volunteerLatLng = latlng;

        // Check off-route
        if (routeCoords.length > 0) {
          const minDist = Math.min(...routeCoords.map(c => latlng.distanceTo(c)));
          if (minDist > CONFIG.offRouteThreshold && !isRerouting) {
            triggerOffRoute();
          }
        }
      }
    },
    () => {},
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 8000 }
  );
}

// ── Boot ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  injectStyles();
  initMap().then(() => {
    startGPSWatch();
    // Auto-start simulation after 3s
    setTimeout(() => {
      if (routeCoords.length > 0) startTracking();
    }, 3000);
  });
});
