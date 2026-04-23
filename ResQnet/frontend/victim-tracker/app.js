/**
 * ResQNet Victim Tracker — Live rescue tracking like Swiggy delivery
 * Shows volunteer location, ETA, route, and real-time updates
 */

// Get SOS ID from URL
const urlParams = new URLSearchParams(window.location.search);
const sosId = urlParams.get('sos_id');

// State
let state = {
  sosId: sosId,
  sosData: null,
  volunteer: null,
  mission: null,
  route: null,
  ws: null,
  map: null,
  markers: {},
  routeLine: null,
  updateInterval: null,
  victimLocation: null,
};

// DOM Elements
const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const mainContent = document.getElementById('main-content');
const statusBadge = document.getElementById('status-badge');
const etaDisplay = document.getElementById('eta-display');
const distanceText = document.getElementById('distance-text');
const volunteerAvatar = document.getElementById('volunteer-avatar');
const volunteerName = document.getElementById('volunteer-name');
const volunteerSpecialty = document.getElementById('volunteer-specialty');
const volunteerPhone = document.getElementById('volunteer-phone');
const volunteerDistance = document.getElementById('volunteer-distance');
const voiceSection = document.getElementById('voice-section');
const voicePlayer = document.getElementById('voice-player');
const progressLine = document.getElementById('progress-line');

// Initialize
async function init() {
  if (!sosId) {
    showError('No SOS ID provided. Please use the link from your SOS confirmation.');
    return;
  }
  
  // Get victim location
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.victimLocation = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        };
      },
      () => console.warn('Could not get victim location'),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }
  
  // Load initial data
  await loadTrackingData();
  
  // Initialize map
  initMap();
  
  // Connect WebSocket
  connectWebSocket();
  
  // Start polling for updates
  startPolling();
  
  // Show main content
  showMainContent();
}

// Load tracking data from API
async function loadTrackingData() {
  try {
    const resp = await fetch(`/api/sos/${sosId}/tracking`);
    if (!resp.ok) throw new Error('Failed to load tracking data');
    
    const data = await resp.json();
    state.sosData = data;
    state.volunteer = data.volunteer;
    state.mission = data.mission;
    state.route = data.route;
    
    updateUI();
    updateMap();
    
  } catch (err) {
    console.error('Error loading tracking data:', err);
    showError('Unable to load rescue tracking. Please try again later.');
  }
}

// Connect WebSocket for real-time updates
function connectWebSocket() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsUrl = `${protocol}//${window.location.host}/ws/victim/${sosId}`;
  
  state.ws = new WebSocket(wsUrl);
  
  state.ws.onopen = () => {
    console.log('Connected to victim tracking WebSocket');
  };
  
  state.ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    handleWebSocketMessage(msg);
  };
  
  state.ws.onerror = (err) => {
    console.error('WebSocket error:', err);
  };
  
  state.ws.onclose = () => {
    // Reconnect after 5 seconds
    setTimeout(connectWebSocket, 5000);
  };
}

// Handle WebSocket messages
function handleWebSocketMessage(msg) {
  if (msg.type === 'victim_update' || msg.type === 'volunteer_moved') {
    if (msg.data) {
      if (msg.data.volunteer) {
        state.volunteer = { ...state.volunteer, ...msg.data.volunteer };
      }
      if (msg.data.route) {
        state.route = msg.data.route;
      }
      if (msg.data.status) {
        state.mission = { ...state.mission, status: msg.data.status };
      }
      updateUI();
      updateMap();
    }
  }
}

// Start polling for updates
function startPolling() {
  if (state.updateInterval) clearInterval(state.updateInterval);
  
  state.updateInterval = setInterval(async () => {
    await loadTrackingData();
  }, 10000); // Poll every 10 seconds
}

// Update UI with current data
function updateUI() {
  if (!state.sosData) return;
  
  // Update status badge
  const status = state.mission?.status || state.sosData.status;
  statusBadge.textContent = status.replace('_', ' ').toUpperCase();
  statusBadge.className = `status-badge ${status}`;
  
  // Update ETA
  if (state.route?.eta_formatted) {
    etaDisplay.textContent = state.route.eta_formatted;
  } else if (state.route?.duration_seconds) {
    const mins = Math.ceil(state.route.duration_seconds / 60);
    etaDisplay.textContent = `${mins} min`;
  } else {
    etaDisplay.textContent = '--';
  }
  
  // Update distance
  if (state.route?.distance_formatted) {
    distanceText.textContent = state.route.distance_formatted;
    volunteerDistance.textContent = state.route.distance_formatted;
  } else if (state.route?.distance_meters) {
    const km = (state.route.distance_meters / 1000).toFixed(1);
    distanceText.textContent = `${km} km`;
    volunteerDistance.textContent = `${km} km`;
  }
  
  // Update volunteer info
  if (state.volunteer) {
    volunteerAvatar.textContent = getInitials(state.volunteer.name);
    volunteerName.textContent = state.volunteer.name;
    volunteerSpecialty.textContent = state.volunteer.specialty || 'General Responder';
    volunteerPhone.textContent = state.volunteer.phone || 'Phone not available';
    
    document.getElementById('call-volunteer-btn').disabled = !state.volunteer.phone;
  }
  
  // Update progress
  updateProgress(status);
  
  // Show voice message if available
  if (state.sosData.voice_note_b64 && !voiceSection.classList.contains('shown')) {
    voiceSection.classList.remove('hidden');
    voiceSection.classList.add('shown');
    voicePlayer.src = `data:audio/webm;base64,${state.sosData.voice_note_b64}`;
  }
}

// Update progress steps
function updateProgress(status) {
  const step1 = document.getElementById('step-1');
  const step2 = document.getElementById('step-2');
  const step3 = document.getElementById('step-3');
  
  // Reset all
  step1.className = 'step';
  step2.className = 'step';
  step3.className = 'step';
  
  if (status === 'active') {
    step1.classList.add('active');
    progressLine.style.width = '0%';
  } else if (status === 'claimed' || status === 'en_route') {
    step1.classList.add('completed');
    step2.classList.add('active');
    progressLine.style.width = '50%';
  } else if (status === 'on_scene') {
    step1.classList.add('completed');
    step2.classList.add('completed');
    step3.classList.add('active');
    progressLine.style.width = '100%';
  } else if (status === 'resolved' || status === 'completed') {
    step1.classList.add('completed');
    step2.classList.add('completed');
    step3.classList.add('completed');
    progressLine.style.width = '100%';
    etaDisplay.textContent = 'ARRIVED';
  }
}

// Initialize map
function initMap() {
  // Default center (will be updated with actual locations)
  const defaultCenter = [13.0827, 80.2707]; // Chennai
  
  state.map = L.map('map', {
    zoomControl: false,
    attributionControl: false,
  }).setView(defaultCenter, 13);
  
  // Dark theme tiles
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
  }).addTo(state.map);
}

// Update map with markers and route
function updateMap() {
  if (!state.map) return;
  
  // Clear existing markers
  Object.values(state.markers).forEach(m => state.map.removeLayer(m));
  state.markers = {};
  
  if (state.routeLine) {
    state.map.removeLayer(state.routeLine);
    state.routeLine = null;
  }
  
  const bounds = [];
  
  // Add victim marker
  if (state.sosData?.victim_location) {
    const victimIcon = L.divIcon({
      html: '<div style="width:40px;height:40px;background:#ff1744;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:20px;">🆘</div>',
      className: '',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });
    
    const victimLat = state.sosData.victim_location.latitude;
    const victimLon = state.sosData.victim_location.longitude;
    
    state.markers.victim = L.marker([victimLat, victimLon], { icon: victimIcon })
      .addTo(state.map)
      .bindPopup('<b>You are here</b>');
    
    bounds.push([victimLat, victimLon]);
  }
  
  // Add volunteer marker
  if (state.volunteer?.latitude && state.volunteer?.longitude) {
    const volIcon = L.divIcon({
      html: '<div style="width:44px;height:44px;background:#00e676;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 0 20px rgba(0,230,118,0.5);">🚁</div>',
      className: '',
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });
    
    state.markers.volunteer = L.marker(
      [state.volunteer.latitude, state.volunteer.longitude],
      { icon: volIcon }
    )
      .addTo(state.map)
      .bindPopup(`<b>${state.volunteer.name}</b><br>${state.volunteer.specialty || 'Responder'}`);
    
    bounds.push([state.volunteer.latitude, state.volunteer.longitude]);
  }
  
  // Draw route polyline
  if (state.route?.polyline) {
    try {
      // Decode polyline (simplified - in production use proper polyline decoding)
      const points = decodePolyline(state.route.polyline);
      if (points.length > 0) {
        state.routeLine = L.polyline(points, {
          color: '#448aff',
          weight: 5,
          opacity: 0.8,
          dashArray: '10, 10',
          lineCap: 'round',
        }).addTo(state.map);
      }
    } catch (e) {
      console.warn('Failed to decode polyline:', e);
    }
  }
  
  // Fit bounds to show all markers
  if (bounds.length > 0) {
    state.map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
  }
}

// Simple polyline decoder (Google polyline encoding)
function decodePolyline(encoded) {
  const points = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  
  while (index < encoded.length) {
    let shift = 0;
    let result = 0;
    let byte;
    
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;
    
    shift = 0;
    result = 0;
    
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;
    
    points.push([lat * 1e-5, lng * 1e-5]);
  }
  
  return points;
}

// Get initials from name
function getInitials(name) {
  if (!name) return '--';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

// Show main content
function showMainContent() {
  loadingState.classList.add('hidden');
  errorState.classList.add('hidden');
  mainContent.classList.remove('hidden');
}

// Show error
function showError(message) {
  loadingState.classList.add('hidden');
  mainContent.classList.add('hidden');
  errorState.classList.remove('hidden');
  errorMessage.textContent = message;
}

// Button handlers
document.getElementById('call-volunteer-btn')?.addEventListener('click', () => {
  if (state.volunteer?.phone) {
    window.location.href = `tel:${state.volunteer.phone}`;
  }
});

document.getElementById('share-location-btn')?.addEventListener('click', async () => {
  if (!state.victimLocation) {
    alert('Location not available');
    return;
  }
  
  const shareData = {
    title: 'My Location - ResQNet',
    text: `I need help! My location: https://maps.google.com/?q=${state.victimLocation.lat},${state.victimLocation.lon}`,
    url: `https://maps.google.com/?q=${state.victimLocation.lat},${state.victimLocation.lon}`,
  };
  
  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (e) {
      console.log('Share cancelled');
    }
  } else {
    // Fallback: copy to clipboard
    const url = `https://maps.google.com/?q=${state.victimLocation.lat},${state.victimLocation.lon}`;
    navigator.clipboard?.writeText(url);
    alert('Location link copied to clipboard!');
  }
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (state.updateInterval) clearInterval(state.updateInterval);
  if (state.ws) state.ws.close();
});

// Start
init();
