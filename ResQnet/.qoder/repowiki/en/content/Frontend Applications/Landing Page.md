# Landing Page

<cite>
**Referenced Files in This Document**
- [index.html](file://frontend/landing/index.html)
- [README.md](file://README.md)
- [main.py](file://backend/main.py)
- [config.py](file://backend/config.py)
- [manifest.json](file://frontend/victim-app/manifest.json)
- [sw.js](file://frontend/victim-app/sw.js)
- [index.html](file://frontend/victim-app/index.html)
- [index.html](file://frontend/dashboard/index.html)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)

## Introduction
This document describes the ResQnet Landing Page that serves as the initial onboarding and system introduction interface. It presents a unified overview of the emergency response platform, highlights key features, and provides a clear role-based navigation to the victim and volunteer dashboards. The landing page is designed to be lightweight, responsive, and SEO-friendly, optimized for quick loading and minimal bandwidth usage across diverse devices and network conditions.

## Project Structure
The landing page is part of the frontend module and integrates with the backend server that mounts multiple frontend applications. The backend routes requests to the appropriate SPA based on the URL path.

```mermaid
graph TB
subgraph "Backend"
A["FastAPI App<br/>main.py"]
B["Static Mounts<br/>/dashboard, /victim, /mobile, /mission"]
C["Root Redirect<br/>/ → /dashboard or /victim"]
end
subgraph "Frontend"
L["Landing Page<br/>frontend/landing/index.html"]
D["Volunteer Dashboard<br/>frontend/dashboard/index.html"]
V["Victim App<br/>frontend/victim-app/index.html"]
M["Mobile App<br/>frontend/mobile/index.html"]
end
A --> B
A --> C
L --> D
L --> V
L --> M
```

**Diagram sources**
- [main.py:100-123](file://backend/main.py#L100-L123)
- [index.html](file://frontend/landing/index.html)
- [index.html](file://frontend/dashboard/index.html)
- [index.html](file://frontend/victim-app/index.html)
- [index.html](file://frontend/mobile/index.html)

**Section sources**
- [main.py:100-123](file://backend/main.py#L100-L123)
- [README.md:20-27](file://README.md#L20-L27)

## Core Components
- Landing Page Container: A centered layout with animated header and dual portal cards for victim and volunteer roles.
- Victim Portal Card: Presents SOS capabilities, offline-first features, and low-bandwidth transmission.
- Volunteer Portal Card: Highlights real-time SOS feed, analytics, and mission control features.
- Responsive Design: Adapts layout for mobile screens with a single-column card stack.
- Minimal JavaScript: Uses native links for navigation without client-side routing.
- Lightweight Implementation: Inline CSS, external fonts via CDN, and minimal DOM structure.

Key structural elements:
- Header with gradient title and subtitle.
- Two portal cards with icons, descriptions, feature lists, and call-to-action buttons.
- CSS animations for entrance effects.
- Media query for mobile responsiveness.

**Section sources**
- [index.html:197-234](file://frontend/landing/index.html#L197-L234)
- [index.html:191-195](file://frontend/landing/index.html#L191-L195)

## Architecture Overview
The landing page acts as the entry point and redirects users to the appropriate application based on their selected role. The backend serves static files for each SPA and handles root redirection.

```mermaid
sequenceDiagram
participant U as "User"
participant L as "Landing Page<br/>frontend/landing/index.html"
participant B as "Backend<br/>backend/main.py"
participant V as "Victim App<br/>frontend/victim-app/index.html"
participant D as "Volunteer Dashboard<br/>frontend/dashboard/index.html"
U->>L : Open /
L-->>U : Present role selection
U->>L : Click "Open SOS Portal"
L->>B : GET /victim
B-->>U : Serve victim-app/index.html
U->>L : Click "Mission Control"
L->>B : GET /dashboard
B-->>U : Serve dashboard/index.html
```

**Diagram sources**
- [index.html](file://frontend/landing/index.html)
- [main.py:100-123](file://backend/main.py#L100-L123)
- [index.html](file://frontend/victim-app/index.html)
- [index.html](file://frontend/dashboard/index.html)

## Detailed Component Analysis

### HTML/CSS Structure and Styling
- Typography and Theme: Uses Inter font from Google Fonts and a dark theme with blue accents.
- Background Effects: Subtle grid overlay and radial glow behind the content for depth.
- Cards: Glass-morphism inspired with backdrop blur, borders, and hover animations.
- Animations: Fade-in effects for header and cards to improve perceived performance.
- Responsiveness: Single-column layout on small screens; maintains spacing and readability.

Implementation details:
- Inline styles keep the page self-contained and reduce HTTP requests.
- CSS variables define glow colors per card type for consistent theming.
- Hover states enhance interactivity without heavy scripts.

**Section sources**
- [index.html:7-195](file://frontend/landing/index.html#L7-L195)

### Role Selection and Navigation
- Victim Portal: Links to the victim app (/victim) with a prominent button and feature list emphasizing offline capabilities.
- Volunteer Portal: Links to the volunteer dashboard (/dashboard) with analytics and real-time features.
- Root Behavior: Backend root redirect prioritizes dashboard if present, otherwise victim app.

Integration points:
- Links use absolute paths to ensure correct routing regardless of deployment base path.
- Backend mounts each SPA under distinct paths (/dashboard, /victim, /mobile, /mission).

**Section sources**
- [index.html:206-230](file://frontend/landing/index.html#L206-L230)
- [main.py:113-123](file://backend/main.py#L113-L123)
- [main.py:100-111](file://backend/main.py#L100-L111)

### Responsive Design Implementation
- Viewport Meta Tag: Ensures correct scaling on mobile devices.
- Media Query: On screens smaller than 768px, the two cards stack vertically to improve usability.
- Typography Scaling: Title reduces size for better fit on small screens.
- Spacing Adjustments: Padding and margins adapt to narrow widths.

Optimization rationale:
- Mobile-first layout avoids complex layouts on small screens.
- Maintains readability and touch-friendly targets for interactive elements.

**Section sources**
- [index.html:5](file://frontend/landing/index.html#L5)
- [index.html:191-195](file://frontend/landing/index.html#L191-L195)

### Lightweight Implementation and Performance
- Minimal Assets: Single HTML file with inline CSS; no external frameworks or bundling.
- Font Loading: Google Fonts loaded once via CDN; consider preloading for critical rendering.
- No JavaScript: Navigation relies on anchor tags; reduces bundle size and runtime overhead.
- DOM Simplicity: Few elements minimize rendering cost and memory footprint.

Bandwidth considerations:
- Inline CSS eliminates an extra stylesheet request.
- External font is cached by the browser; subsequent visits are faster.
- No images or heavy assets keep the payload small.

**Section sources**
- [index.html:7-195](file://frontend/landing/index.html#L7-L195)

### SEO and Discovery
- Title and Description: Clear page title and meta description aid search engine indexing.
- Semantic Headings: Proper heading hierarchy improves accessibility and SEO.
- Canonical Paths: Links to SPA routes help crawlers discover application sections.

Recommendations:
- Add structured data for emergency services.
- Implement robots.txt and sitemap if deploying publicly.
- Consider adding Open Graph and Twitter Card meta tags for social sharing.

**Section sources**
- [index.html:6](file://frontend/landing/index.html#L6)

### Branding and System Status Indicators
- Branding Elements: Consistent color palette (blues and reds), typography, and layout.
- Status Indicators: While the landing page itself does not show live system status, downstream SPAs include status chips and offline indicators.

Integration with downstream apps:
- Victim App displays network and GPS status, offline queue indicator, and PWA installation prompts.
- Volunteer Dashboard shows live stats and WebSocket connectivity hints.

**Section sources**
- [index.html:59-72](file://frontend/victim-app/index.html#L59-L72)
- [index.html:35-40](file://frontend/dashboard/index.html#L35-L40)

### User Guidance Elements
- Feature Lists: Each card enumerates capabilities to inform users quickly.
- Call-to-Action Buttons: Prominent buttons guide users to the next step.
- Visual Feedback: Hover animations and transitions communicate interactivity.

**Section sources**
- [index.html:211-229](file://frontend/landing/index.html#L211-L229)

## Dependency Analysis
The landing page depends on:
- Backend static mounts for SPA delivery.
- External font provider for typography.
- Browser-native features for navigation.

```mermaid
graph LR
L["Landing Page<br/>frontend/landing/index.html"]
B["Backend<br/>backend/main.py"]
F["Google Fonts CDN"]
V["Victim App SPA<br/>frontend/victim-app/index.html"]
D["Volunteer Dashboard SPA<br/>frontend/dashboard/index.html"]
L --> B
L --> F
B --> V
B --> D
```

**Diagram sources**
- [index.html](file://frontend/landing/index.html)
- [main.py:100-111](file://backend/main.py#L100-L111)
- [index.html](file://frontend/victim-app/index.html)
- [index.html](file://frontend/dashboard/index.html)

**Section sources**
- [main.py:100-111](file://backend/main.py#L100-L111)

## Performance Considerations
- Load Time: Single HTML file with inline CSS minimizes requests and render-blocking resources.
- Rendering: Simple DOM and CSS animations keep CPU usage low on older devices.
- Bandwidth: No images or third-party scripts reduce payload size.
- Caching: External font and static assets benefit from browser caching.
- Recommendations:
  - Preload the Inter font to reduce render delay.
  - Consider lazy-loading the font if the page is extremely time-critical.
  - Keep inline CSS minimal and avoid unnecessary animations for very constrained networks.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Fonts Not Loading:
  - Cause: Network restrictions blocking external CDNs.
  - Resolution: Host font files locally or configure a reliable CDN proxy.
- Links Not Working:
  - Cause: Incorrect base path or missing backend mounts.
  - Resolution: Verify backend static mounts and ensure SPA directories exist.
- Mobile Layout Problems:
  - Cause: Missing viewport meta tag or media query misconfiguration.
  - Resolution: Confirm viewport meta tag and media query are present.

**Section sources**
- [index.html:5](file://frontend/landing/index.html#L5)
- [index.html:191-195](file://frontend/landing/index.html#L191-L195)
- [main.py:100-111](file://backend/main.py#L100-L111)

## Conclusion
The ResQnet Landing Page provides a clean, lightweight entry point that introduces the platform’s capabilities and directs users to the appropriate role-based interface. Its responsive design, minimal asset footprint, and clear navigation make it suitable for emergency scenarios where speed and reliability are paramount. Combined with the backend’s SPA mounting and the downstream victim and volunteer applications’ robust offline-first features, the landing page forms a cohesive onboarding experience optimized for diverse devices and network conditions.