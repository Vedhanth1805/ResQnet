let lastSOSId = null;
let map = null;
let victimMarker = null;
let volunteerMarker = null;

const statusLabel = document.getElementById('status-label');
const sosIdBadge = document.getElementById('sos-id-badge');
const statusBadge = document.getElementById('status-badge');
const locationCoords = document.getElementById('location-coords');
const sosStatus = document.getElementById('sos-status');
const sosMessage = document.getElementById('sos-message');
const sosTime = document.getElementById('sos-time');
const rescueDetails = document.getElementById('rescue-details');
const volunteerInfo = document.getElementById('volunteer-info');
const transcriptOriginal = document.getElementById('transcript-original');
const transcriptTranslated = document.getElementById('transcript-translated');
const refreshBtn = document.getElementById('refresh-btn');
const cancelBtn = document.getElementById('cancel-btn');
const emergencyBtn = document.getElementById('emergency-btn');

function initMap() {
  const mapContainer = document.getElementById('map-container');
  map = L.map(mapContainer).setView([20.5937, 78.9629], 5);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap',
    maxZoom: 18,
  }).addTo(map);
}

async function fetchAndDisplaySOS() {
  try {
    // Try to get the most recent SOS
    const res = await fetch('/api/sos?status=active,claimed&limit=1');
    if (!res.ok) throw new Error('Failed to fetch SOS');
    
    const sosList = await res.json();
    if (sosList.length === 0) {
      statusLabel.textContent = 'No active SOS signals';
      sosIdBadge.textContent = 'SOS: WAITING';
      return;
    }

    const sos = sosList[0];
    lastSOSId = sos.id;

    // Update header badges
    sosIdBadge.innerHTML = `SOS: <strong>#${sos.id}</strong>`;
    statusBadge.textContent = sos.status.toUpperCase();
    statusBadge.className = `badge ${sos.status === 'claimed' ? 'success' : 'pending'}`;

    // Update SOS details
    locationCoords.textContent = `${sos.latitude.toFixed(4)}, ${sos.longitude.toFixed(4)}`;
    statusLabel.textContent = `SOS Signal #${sos.id} - ${sos.language.toUpperCase()}`;
    sosMessage.textContent = sos.message || (sos.voice_transcript || 'No message provided');
    sosTime.textContent = new Date(sos.created_at).toLocaleTimeString();

    // Update status display
    if (sos.status === 'claimed') {
      sosStatus.textContent = 'RESCUE IN PROGRESS';
      sosStatus.className = 'value status-assigned';
    } else {
      sosStatus.textContent = 'WAITING FOR RESCUE';
      sosStatus.className = 'value status-pending';
    }

    // Fetch tracking info (volunteer details)
    const trackRes = await fetch(`/api/sos/${sos.id}/tracking`);
    if (trackRes.ok) {
      const tracking = await trackRes.json();
      updateVolunteerInfo(tracking);
      updateMap(sos, tracking);
    }

    // Update transcript
    transcriptOriginal.textContent = sos.voice_transcript || 'No voice message';
    transcriptTranslated.textContent = sos.voice_transcript_en || 'No translation available';

  } catch (error) {
    console.error(error);
    statusLabel.textContent = 'Error fetching SOS data';
  }
}

function updateVolunteerInfo(tracking) {
  if (!tracking.volunteer) {
    volunteerInfo.innerHTML = '<div class="no-data">⏳ Waiting for volunteer assignment...</div>';
    rescueDetails.innerHTML = '<div class="no-assignment"><p>⏳ Waiting for volunteer assignment...</p></div>';
    return;
  }

  const vol = tracking.volunteer;
  volunteerInfo.innerHTML = `
    <div class="volunteer-card">
      <div class="vol-name">✓ ${vol.name}</div>
      <div class="vol-spec">🎖️ ${vol.specialty.toUpperCase()}</div>
      <div class="vol-location">📍 ${vol.latitude?.toFixed(4) || 'N/A'}, ${vol.longitude?.toFixed(4) || 'N/A'}</div>
      <div class="vol-time">⏱️ Last update: ${new Date(vol.last_seen).toLocaleTimeString()}</div>
    </div>
  `;

  rescueDetails.innerHTML = `
    <div class="rescue-card">
      <div style="padding: 16px; background: rgba(0, 255, 0, 0.1); border-left: 3px solid #00ff00; border-radius: 6px;">
        <p style="color: #00ff00; font-weight: 700; margin-bottom: 8px;">✓ RESCUE ASSIGNED</p>
        <p style="color: #ffffff;">Volunteer <strong>${vol.name}</strong> has been assigned to your rescue.</p>
        <p style="color: #cccccc; font-size: 0.9rem; margin-top: 8px;">They are on their way to your location.</p>
      </div>
    </div>
  `;
}

function updateMap(sos, tracking) {
  if (!map) return;

  // Update victim marker
  if (victimMarker) map.removeLayer(victimMarker);
  victimMarker = L.circleMarker([sos.latitude, sos.longitude], {
    radius: 15,
    fillColor: '#ff0000',
    color: '#ffff00',
    weight: 3,
    fillOpacity: 0.9,
  }).addTo(map).bindPopup(`<strong>🆘 Your Location</strong><br>SOS #${sos.id}`);

  // Update volunteer marker if assigned
  if (tracking.volunteer) {
    if (volunteerMarker) map.removeLayer(volunteerMarker);
    const vol = tracking.volunteer;
    volunteerMarker = L.circleMarker([vol.latitude, vol.longitude], {
      radius: 12,
      fillColor: '#00ff00',
      color: '#ffffff',
      weight: 2,
      fillOpacity: 0.8,
    }).addTo(map).bindPopup(`<strong>🚑 ${vol.name}</strong><br>${vol.specialty}`);

    // Draw route line
    const route = L.polyline([
      [vol.latitude, vol.longitude],
      [sos.latitude, sos.longitude]
    ], {
      color: '#00ccff',
      weight: 3,
      dashArray: '8, 4',
      opacity: 0.7,
    }).addTo(map);

    // Fit bounds
    map.fitBounds(route.getBounds().pad(0.2));
  } else {
    map.setView([sos.latitude, sos.longitude], 12);
  }
}

function refreshStatus() {
  refreshBtn.textContent = '⟳ REFRESHING...';
  refreshBtn.disabled = true;
  fetchAndDisplaySOS().finally(() => {
    refreshBtn.textContent = '↻ REFRESH STATUS';
    refreshBtn.disabled = false;
  });
}

function cancelSOS() {
  if (!lastSOSId) return alert('No active SOS to cancel');
  if (!confirm('Are you sure you want to cancel this SOS?')) return;
  
  fetch(`/api/sos/${lastSOSId}/resolve`, { method: 'PATCH' })
    .then(res => res.ok ? fetchAndDisplaySOS() : alert('Failed to cancel'))
    .catch(err => alert('Error: ' + err.message));
}

function sendEmergencyAlert() {
  if (!lastSOSId) return alert('No active SOS');
  alert('🚨 Emergency alert sent to all nearby volunteers!');
  // In a real app, this would send an emergency broadcast
}

refreshBtn.addEventListener('click', refreshStatus);
cancelBtn.addEventListener('click', cancelSOS);
emergencyBtn.addEventListener('click', sendEmergencyAlert);

window.addEventListener('load', () => {
  initMap();
  fetchAndDisplaySOS();
  // Poll every 5 seconds
  setInterval(fetchAndDisplaySOS, 5000);
});
