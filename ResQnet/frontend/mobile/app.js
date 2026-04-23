/* ── ResQNet Victim Mobile App ── */

const statusHeading = document.getElementById('status-heading');
const statusText = document.getElementById('status-text');
const statusIcon = document.getElementById('status-icon');
const gpsStatus = document.getElementById('gps-status');
const networkStatus = document.getElementById('network-status');
const connectionDot = document.getElementById('connection-dot');
const recordButton = document.getElementById('record-button');
const stopButton = document.getElementById('stop-button');
const recordingIndicator = document.getElementById('recording-indicator');
const sosButton = document.getElementById('sos-button');
const textMessage = document.getElementById('text-message');
const voiceTranscript = document.getElementById('voice-transcript');
const languageSelect = document.getElementById('language');

let locationData = null;
let mediaRecorder = null;
let audioChunks = [];
let voiceBlobBase64 = null;
let recognition = null;
let isRecording = false;
let lastSOSId = null;
let ws = null;
let trackingInterval = null;

const trackButton = document.getElementById('track-button');
const liveTrackButton = document.getElementById('live-track-button');
const sosIdLabel = document.getElementById('sos-id');
const trackInfo = document.getElementById('track-info');
const volunteerInfo = document.getElementById('volunteer-info');
const volunteerNameEl = document.getElementById('volunteer-name');
const volunteerSpecialtyEl = document.getElementById('volunteer-specialty');
const etaDisplay = document.getElementById('eta-display');
const etaTimeEl = document.getElementById('eta-time');
const distanceDisplay = document.getElementById('distance-display');
const liveMapContainer = document.getElementById('live-map-container');
let trackMap = null, trackVictimMarker = null, trackVolMarker = null, trackRoute = null;

function setStatus(heading, sub, icon) {
  statusHeading.textContent = heading;
  statusText.textContent = sub;
  if (icon) statusIcon.textContent = icon;
}

function setOnline(online) {
  networkStatus.textContent = online ? 'Online' : 'Offline';
  networkStatus.className = online ? 'tag online' : 'tag dim';
  connectionDot.className = online ? 'connection-dot online' : 'connection-dot';
}

async function fetchLocation() {
  if (!navigator.geolocation) {
    setStatus('Location unavailable', 'This device does not support GPS', '&#10060;');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      locationData = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      gpsStatus.textContent = `GPS ${locationData.latitude.toFixed(4)}, ${locationData.longitude.toFixed(4)}`;
      gpsStatus.className = 'tag online';
      setStatus('Ready', 'Press SOS to send distress signal', '&#9989;');
      setOnline(true);
    },
    () => {
      gpsStatus.textContent = 'GPS unavailable';
      setStatus('Allow location access', 'GPS is required for rescue', '&#128205;');
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
  );
}

async function setupRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const r = new SR();
  r.lang = languageSelect.value || 'en-US';
  r.interimResults = true;
  r.maxAlternatives = 1;
  r.continuous = false;
  r.onresult = e => {
    voiceTranscript.value = Array.from(e.results).map(r => r[0].transcript).join(' ');
  };
  r.onerror = e => console.warn('Speech error:', e.error);
  return r;
}

async function startRecording() {
  if (!navigator.mediaDevices || isRecording) return;
  isRecording = true;
  recordButton.disabled = true;
  stopButton.disabled = false;
  recordingIndicator.style.display = 'flex';
  audioChunks = [];
  voiceBlobBase64 = null;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    mediaRecorder.onstop = async () => {
      const blob = new Blob(audioChunks, { type: 'audio/webm' });
      const buf = await blob.arrayBuffer();
      voiceBlobBase64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
      setStatus('Voice captured', 'Ready to send SOS', '&#127908;');
    };
    mediaRecorder.start();
    if (!recognition) recognition = await setupRecognition();
    if (recognition) { recognition.lang = languageSelect.value || 'en-US'; recognition.start(); }
    setStatus('Recording...', 'Speak clearly into your microphone', '&#127908;');
  } catch (e) {
    console.error(e);
    setStatus('Mic access denied', 'Grant microphone permission', '&#10060;');
    recordButton.disabled = false;
    stopButton.disabled = true;
    recordingIndicator.style.display = 'none';
    isRecording = false;
  }
}

function stopRecording() {
  if (!isRecording) return;
  isRecording = false;
  recordButton.disabled = false;
  stopButton.disabled = true;
  recordingIndicator.style.display = 'none';
  if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
  if (recognition) recognition.stop();
}

async function submitSOS() {
  if (!locationData) {
    setStatus('GPS required', 'Grant location access first', '&#128205;');
    return;
  }

  sosButton.disabled = true;
  sosButton.innerHTML = '<span class="sos-icon">&#8987;</span> Sending...';

  try {
    const res = await fetch('/api/sos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        message: textMessage.value.trim(),
        language: languageSelect.value,
        voice_transcript: voiceTranscript.value.trim() || null,
        voice_note_b64: voiceBlobBase64 || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'SOS failed');

    lastSOSId = data.id;
    sosIdLabel.textContent = `SOS #${lastSOSId}`;
    trackButton.disabled = false;
    setStatus('SOS Sent!', 'Rescuers have been notified', '&#9989;');
    sosButton.innerHTML = '<span class="sos-icon">&#9989;</span> SOS SENT';
    textMessage.value = '';
    voiceTranscript.value = '';
    voiceBlobBase64 = null;

    setTimeout(() => {
      sosButton.innerHTML = '<span class="sos-icon">&#128680;</span> SEND SOS NOW';
      sosButton.disabled = false;
    }, 2000);
  } catch (e) {
    console.error(e);
    setStatus('Send failed', 'Try again', '&#10060;');
    sosButton.innerHTML = '<span class="sos-icon">&#128680;</span> SEND SOS NOW';
    sosButton.disabled = false;
  }
}

recordButton.addEventListener('click', startRecording);
stopButton.addEventListener('click', stopRecording);
sosButton.addEventListener('click', submitSOS);
trackButton.addEventListener('click', trackRescue);
if (liveTrackButton) {
  liveTrackButton.addEventListener('click', () => {
    if (lastSOSId) window.open(`/victim-tracker/?sos_id=${lastSOSId}`, '_blank');
  });
}
languageSelect.addEventListener('change', () => {
  if (recognition) recognition.lang = languageSelect.value;
});

async function trackRescue() {
  if (!lastSOSId) return;
  trackButton.disabled = true;
  trackButton.textContent = 'Checking...';
  try {
    const res = await fetch(`/api/sos/${lastSOSId}/tracking`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Tracking failed');

    if (data.volunteer) {
      volunteerInfo.style.display = 'flex';
      volunteerNameEl.textContent = data.volunteer.name;
      volunteerSpecialtyEl.textContent = data.volunteer.specialty || 'General Responder';

      if (data.route?.eta_formatted) {
        etaDisplay.style.display = 'block';
        etaTimeEl.textContent = data.route.eta_formatted;
        distanceDisplay.textContent = data.route.distance_formatted || '';
        liveTrackButton.style.display = 'block';
      }

      if (data.route?.polyline) {
        liveMapContainer.style.display = 'block';
        drawRouteMap(data);
      }

      trackInfo.textContent = 'Volunteer is on the way! Live tracking active.';
      connectVictimWebSocket(lastSOSId);
      startLiveTracking();
    } else {
      trackInfo.textContent = 'Rescue pending — volunteers have been notified.';
      volunteerInfo.style.display = 'none';
      etaDisplay.style.display = 'none';
      liveMapContainer.style.display = 'none';
    }
  } catch (e) {
    trackInfo.textContent = 'Unable to fetch status. Try again.';
  } finally {
    trackButton.textContent = 'Track';
    trackButton.disabled = false;
  }
}

function connectVictimWebSocket(sosId) {
  if (ws) ws.close();
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${location.host}/ws/victim/${sosId}`);
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.type === 'victim_update' || msg.type === 'volunteer_moved') handleLiveUpdate(msg.data);
  };
  ws.onclose = () => setTimeout(() => connectVictimWebSocket(sosId), 5000);
}

function handleLiveUpdate(data) {
  if (data.volunteer) {
    volunteerInfo.style.display = 'flex';
    volunteerNameEl.textContent = data.volunteer.name;
    volunteerSpecialtyEl.textContent = data.volunteer.specialty || 'General Responder';
  }
  if (data.route) {
    etaDisplay.style.display = 'block';
    etaTimeEl.textContent = data.route.eta_formatted || '--';
    distanceDisplay.textContent = data.route.distance_formatted || '';
    if (data.route.polyline && locationData) drawRouteMap({ route: data.route, volunteer: data.volunteer });
  }
}

function startLiveTracking() {
  if (trackingInterval) clearInterval(trackingInterval);
  trackingInterval = setInterval(async () => {
    if (!lastSOSId) return;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        locationData = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        fetch(`/api/sos/${lastSOSId}/location`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(locationData)
        }).catch(() => {});
      }, () => {}, { enableHighAccuracy: true, timeout: 5000 });
    }
    try {
      const res = await fetch(`/api/sos/${lastSOSId}/tracking`);
      const data = await res.json();
      if (data.volunteer && data.route) handleLiveUpdate(data);
    } catch (e) { console.warn('Tracking poll failed:', e); }
  }, 10000);
}

function drawRouteMap(data) {
  const vicLat = locationData?.latitude || 13.08;
  const vicLon = locationData?.longitude || 80.27;
  const volLat = data.volunteer?.latitude || vicLat;
  const volLon = data.volunteer?.longitude || vicLon;

  if (!trackMap) {
    trackMap = L.map('rt-map', { zoomControl: false }).setView([vicLat, vicLon], 14);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OSM'
    }).addTo(trackMap);
    trackVictimMarker = L.circleMarker([vicLat, vicLon], { radius: 8, fillColor: '#ef4444', color: '#fff', weight: 2, fillOpacity: 1 }).bindPopup('YOU').addTo(trackMap);
    trackVolMarker = L.circleMarker([volLat, volLon], { radius: 8, fillColor: '#10b981', color: '#fff', weight: 2, fillOpacity: 1 }).bindPopup('RESCUER').addTo(trackMap);
    trackRoute = L.polyline([[volLat, volLon], [vicLat, vicLon]], { color: '#22d3ee', weight: 3, dashArray: '6 8' }).addTo(trackMap);
    trackMap.fitBounds(trackRoute.getBounds().pad(0.3));
  } else {
    trackVolMarker.setLatLng([volLat, volLon]);
    trackRoute.setLatLngs([[volLat, volLon], [vicLat, vicLon]]);
    trackMap.fitBounds(trackRoute.getBounds().pad(0.2));
  }
}

window.addEventListener('load', () => {
  fetchLocation();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/mobile/sw.js').catch(console.error);
  }
});
