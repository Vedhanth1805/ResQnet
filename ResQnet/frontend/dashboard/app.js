/* ── ResQNet Dashboard App ── */

const feedList = document.getElementById('feed-list');
const feedCount = document.getElementById('feed-count');
const statActive = document.getElementById('stat-active');
const statClaimed = document.getElementById('stat-claimed');
const statResolved = document.getElementById('stat-resolved');
const statVols = document.getElementById('stat-vols');
const chartTotal = document.getElementById('chart-total');
const chartActive = document.getElementById('chart-active');
const chartClaimed = document.getElementById('chart-claimed');
const chartResolved = document.getElementById('chart-resolved');
const barActive = document.getElementById('bar-active');
const barClaimed = document.getElementById('bar-claimed');
const barResolved = document.getElementById('bar-resolved');
const volNameInput = document.getElementById('vol-name');
const volSpecialty = document.getElementById('vol-specialty');
const registerVolButton = document.getElementById('register-vol');
const detectVolLocButton = document.getElementById('detect-vol-loc');
const volInfo = document.getElementById('vol-info');

let signals = [];
let volunteer = null;
let volunteerPosition = null;
let map, markersLayer, heatLayer, routeLayer;

function formatDate(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function severityClass(label) {
  if (!label) return 'severity-medium';
  const l = label.toLowerCase();
  if (l === 'critical') return 'severity-critical';
  if (l === 'high') return 'severity-high';
  if (l === 'low') return 'severity-low';
  return 'severity-medium';
}

function buildSOSItem(sos) {
  const item = document.createElement('div');
  item.className = 'feed-item';
  item.id = `sos-${sos.id}`;

  let audioHtml = '';
  if (sos.voice_note_b64) {
    audioHtml = `<audio controls src="data:audio/webm;base64,${sos.voice_note_b64}" style="width:100%;height:32px;margin-top:8px;border-radius:6px;"></audio>`;
  }

  const langTag = (sos.language || 'en').toUpperCase();
  const typeTag = (sos.voice_note_b64 || sos.has_voice) ? 'Voice' : 'Text';
  const sevLabel = sos.severity_label || 'medium';

  item.innerHTML = `
    <div class="feed-header">
      <div class="feed-meta">
        <span class="${severityClass(sevLabel)} severity-badge">${sevLabel.toUpperCase()}</span>
        <span>${sos.status.toUpperCase()}</span>
        <span>${langTag}</span>
        <span>${typeTag}</span>
      </div>
      <span class="feed-coords">${formatDate(sos.created_at)}</span>
    </div>
    <div class="feed-title">SOS #${sos.id}</div>
    <div class="feed-message">${sos.message || '(Voice recording / GPS SOS)'}</div>
    ${audioHtml}
    <div class="feed-coords">${sos.latitude.toFixed(5)}, ${sos.longitude.toFixed(5)}</div>
    <div class="feed-actions"></div>
  `;

  const actions = item.querySelector('.feed-actions');

  // Translate button
  const translateBtn = document.createElement('button');
  translateBtn.className = 'btn-small btn-translate';
  translateBtn.textContent = 'Translate';
  translateBtn.disabled = sos.language && sos.language.startsWith('en');
  translateBtn.addEventListener('click', async () => {
    translateBtn.textContent = 'Translating...';
    translateBtn.disabled = true;
    try {
      const res = await fetch(`/api/sos/${sos.id}/translate`, { method: 'POST' });
      const result = await res.json();
      if (res.ok) {
        sos.voice_transcript_en = result.translated_text;
        item.querySelector('.feed-message').textContent = `${sos.message || ''}\n\n[English Translation]:\n${result.translated_text}`;
        translateBtn.textContent = 'Translated';
      } else {
        translateBtn.textContent = 'Translate';
        translateBtn.disabled = false;
      }
    } catch {
      translateBtn.textContent = 'Translate';
      translateBtn.disabled = false;
    }
  });

  // Claim button
  const claimBtn = document.createElement('button');
  claimBtn.className = 'btn-small btn-claim';
  claimBtn.textContent = 'Claim Rescue';
  claimBtn.disabled = !volunteer || sos.status !== 'active';
  claimBtn.addEventListener('click', async () => {
    if (!volunteer) return alert('Register as a volunteer first.');
    claimBtn.textContent = 'Claiming...';
    claimBtn.disabled = true;
    try {
      const params = new URLSearchParams({ volunteer_id: volunteer.id });
      if (volunteerPosition) {
        params.set('volunteer_lat', volunteerPosition.latitude);
        params.set('volunteer_lon', volunteerPosition.longitude);
      }
      const res = await fetch(`/api/rescue/claim/${sos.id}?${params}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.detail || 'Unable to claim.');
        claimBtn.textContent = 'Claim Rescue';
        claimBtn.disabled = false;
        return;
      }
      sos.status = 'claimed';
      claimBtn.textContent = 'Claimed';
      updateStatsFromServer();
      highlightRoute(sos);
    } catch {
      claimBtn.textContent = 'Claim Rescue';
      claimBtn.disabled = false;
    }
  });

  actions.appendChild(translateBtn);
  actions.appendChild(claimBtn);
  return item;
}

async function updateStatsFromServer() {
  try {
    const res = await fetch('/api/sos/stats');
    const stats = await res.json();
    statActive.textContent = stats.active;
    statClaimed.textContent = stats.claimed;
    statResolved.textContent = stats.resolved;
    statVols.textContent = stats.volunteers;
    chartTotal.textContent = stats.total;
    chartActive.textContent = stats.active;
    chartClaimed.textContent = stats.claimed;
    chartResolved.textContent = stats.resolved;

    const total = Math.max(1, stats.total);
    barActive.style.width = `${Math.round((stats.active / total) * 100)}%`;
    barClaimed.style.width = `${Math.round((stats.claimed / total) * 100)}%`;
    barResolved.style.width = `${Math.round((stats.resolved / total) * 100)}%`;
  } catch (e) { console.warn('Stats fetch failed:', e); }
}

function refreshFeed() {
  feedList.innerHTML = '';
  signals.sort((a, b) => b.priority_score - a.priority_score);
  signals.forEach(sos => feedList.appendChild(buildSOSItem(sos)));
  feedCount.textContent = `${signals.length} signal${signals.length !== 1 ? 's' : ''}`;
}

function addOrUpdateSignal(sos) {
  const idx = signals.findIndex(s => s.id === sos.id);
  if (idx >= 0) signals[idx] = sos;
  else signals.push(sos);
  refreshFeed();
  addMapMarker(sos);
}

/* ── Map ── */
function initMap() {
  map = L.map('map', { zoomControl: true }).setView([13.08, 80.27], 12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 18,
  }).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
  routeLayer = L.layerGroup().addTo(map);
  setTimeout(() => map.invalidateSize(), 300);
}

function addMapMarker(sos) {
  if (!map || !sos) return;
  const existing = markersLayer.getLayers().find(l => l.options.id === sos.id);
  if (existing) { existing.setLatLng([sos.latitude, sos.longitude]); return; }
  const color = sos.status === 'active' ? '#ef4444' : sos.status === 'claimed' ? '#f59e0b' : '#10b981';
  const marker = L.circleMarker([sos.latitude, sos.longitude], {
    radius: 8,
    fillColor: color,
    color: '#fff',
    weight: 1.5,
    fillOpacity: 0.9,
  });
  marker.options.id = sos.id;
  marker.bindPopup(`<strong>SOS #${sos.id}</strong><br>${sos.message || 'No details'}<br><em>${sos.status}</em>`);
  marker.addTo(markersLayer);
}

async function loadHeatmap() {
  try {
    const res = await fetch('/api/analytics/heatmap');
    const payload = await res.json();
    const points = (payload.heatmap || payload).map(p => [p.lat, p.lon, p.intensity || 0.65]);
    if (heatLayer) map.removeLayer(heatLayer);
    heatLayer = L.heatLayer(points, {
      radius: 36, blur: 25, maxZoom: 15,
      gradient: { 0.1: '#6366f1', 0.4: '#f43f5e', 0.7: '#f59e0b', 1.0: '#ef4444' }
    }).addTo(map);
  } catch (e) { console.warn('Heatmap failed:', e); }
}

async function loadSignals() {
  try {
    const res = await fetch('/api/sos/?limit=100');
    signals = await res.json();
    refreshFeed();
    signals.forEach(addMapMarker);
    // Fit map to markers
    if (signals.length > 0) {
      const bounds = L.latLngBounds(signals.map(s => [s.latitude, s.longitude]));
      map.fitBounds(bounds.pad(0.2));
    }
  } catch (e) { console.warn('Load signals failed:', e); }
}

async function loadAll() {
  await Promise.all([updateStatsFromServer(), loadSignals(), loadHeatmap()]);
}

/* ── WebSocket ── */
const wsProtocol = 'wss';
const socket = new WebSocket(`${wsProtocol}://${location.hostname}:8000/ws`);

socket.addEventListener('message', event => {
  const payload = JSON.parse(event.data);
  if (payload.type === 'new_sos') {
    addOrUpdateSignal(payload.data);
    updateStatsFromServer();
  }
  if (['sos_update', 'sos_claimed', 'mission_update'].includes(payload.type)) {
    if (payload.data?.sos) addOrUpdateSignal(payload.data.sos);
    updateStatsFromServer();
  }
});

socket.addEventListener('close', () => {
  setTimeout(() => location.reload(), 5000);
});

/* ── Volunteer Registration ── */
async function registerVolunteer() {
  const name = volNameInput.value.trim();
  if (!name) return alert('Enter your volunteer name.');
  const payload = { name, specialty: volSpecialty.value };
  if (volunteerPosition) {
    payload.latitude = volunteerPosition.latitude;
    payload.longitude = volunteerPosition.longitude;
  }
  try {
    const res = await fetch('/api/volunteer/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Registration failed');
    volunteer = data;
    volInfo.innerHTML = `<strong>${volunteer.name}</strong> — ID #${volunteer.id}<br><span style="color:var(--success)">Active</span> · ${volunteer.specialty}`;
    updateStatsFromServer();
    // Re-enable claim buttons
    document.querySelectorAll('.btn-claim').forEach(btn => {
      const item = btn.closest('.feed-item');
      if (item) {
        const id = parseInt(item.id.replace('sos-', ''));
        const sos = signals.find(s => s.id === id);
        if (sos && sos.status === 'active') btn.disabled = false;
      }
    });
  } catch (e) {
    alert('Registration failed: ' + e.message);
  }
}

function highlightRoute(sos) {
  routeLayer.clearLayers();
  if (!volunteerPosition) return;
  const victim = [sos.latitude, sos.longitude];
  const vol = [volunteerPosition.latitude, volunteerPosition.longitude];
  const line = L.polyline([vol, victim], { color: '#22d3ee', weight: 3, dashArray: '8 10' }).addTo(routeLayer);
  L.circleMarker(vol, { radius: 7, fillColor: '#10b981', color: '#fff', weight: 2, fillOpacity: 1 })
    .bindTooltip('You', { permanent: true, direction: 'right' }).addTo(routeLayer);
  map.fitBounds(line.getBounds().pad(0.3));
}

function getVolunteerLocation() {
  if (!navigator.geolocation) return alert('Geolocation not available.');
  navigator.geolocation.getCurrentPosition(
    pos => {
      volunteerPosition = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      volInfo.textContent = `GPS: ${volunteerPosition.latitude.toFixed(4)}, ${volunteerPosition.longitude.toFixed(4)}`;
    },
    () => { console.warn('Location access denied'); },
    { enableHighAccuracy: true, timeout: 12000 }
  );
}

registerVolButton.addEventListener('click', registerVolunteer);
detectVolLocButton.addEventListener('click', getVolunteerLocation);

/* ── Tab Switching ── */
function showSection(sectionId) {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.section === sectionId);
  });

  const grid = document.querySelector('.grid-2');
  if (sectionId === 'map') {
    grid.classList.add('map-full-view');
  } else {
    grid.classList.remove('map-full-view');
  }

  // Ensure map resizes correctly
  setTimeout(() => {
    if (map) map.invalidateSize();
  }, 300);
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => showSection(item.dataset.section));
});

window.addEventListener('load', () => {
  initMap();
  loadAll();
  setInterval(loadHeatmap, 30000);
  setInterval(updateStatsFromServer, 15000);
});
