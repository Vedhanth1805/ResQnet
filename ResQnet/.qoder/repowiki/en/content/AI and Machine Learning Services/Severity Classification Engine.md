# Severity Classification Engine

<cite>
**Referenced Files in This Document**
- [severity_ai.py](file://backend/services/severity_ai.py)
- [sos.py](file://backend/models/sos.py)
- [sos.py](file://backend/routers/sos.py)
- [priority_engine.py](file://backend/services/priority_engine.py)
- [main.py](file://backend/main.py)
- [config.py](file://backend/config.py)
- [database.py](file://backend/database.py)
- [seed.py](file://backend/seed.py)
- [README.md](file://README.md)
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
10. [Appendices](#appendices)

## Introduction
This document describes the Severity Classification Engine that powers the ResQNet SOS messaging system. It classifies incoming SOS messages into severity levels from 1 (low) to 5 (critical) using a multilingual keyword-based NLP approach. The system supports English, Hindi, Tamil, Telugu, Kannada, and Malayalam keywords organized by severity tiers. It includes text normalization, keyword matching, confidence calculation, and special-case handling for exclamation marks and uppercase text. The SeverityResult dataclass encapsulates the classification outcome, and the system integrates with the broader SOS pipeline to compute priority scores and broadcast updates.

## Project Structure
The severity classification is implemented as a standalone service module integrated into the SOS submission flow. The SOS router orchestrates classification, persistence, priority scoring, and notifications.

```mermaid
graph TB
subgraph "Backend"
A["severity_ai.py<br/>Keyword-based classifier"]
B["sos.py (model)<br/>SOSSignal ORM"]
C["sos.py (router)<br/>SOS endpoints"]
D["priority_engine.py<br/>Priority scoring"]
E["main.py<br/>FastAPI app"]
F["config.py<br/>Config & languages"]
G["database.py<br/>Async DB session"]
H["seed.py<br/>Demo data seeding"]
end
C --> A
C --> B
C --> D
C --> E
A --> F
B --> G
D --> G
E --> C
E --> B
E --> A
E --> D
H --> A
H --> D
```

**Diagram sources**
- [severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [main.py:1-136](file://backend/main.py#L1-L136)
- [config.py:1-38](file://backend/config.py#L1-L38)
- [database.py:1-57](file://backend/database.py#L1-L57)
- [seed.py:1-134](file://backend/seed.py#L1-L134)

**Section sources**
- [main.py:76-99](file://backend/main.py#L76-L99)
- [README.md:30-45](file://README.md#L30-L45)

## Core Components
- SeverityResult dataclass: Holds classification output with score, label, confidence, and matched keywords.
- Keyword banks: English, Hindi, Tamil, Telugu, Kannada, and Malayalam keywords grouped by severity tiers (critical, high, medium, low).
- Normalization and matching: Lowercase normalization and substring matching for keywords.
- Confidence scoring: Tier-based formulas with additive boosts for exclamation marks and uppercase text.
- Special-case handling: Unknown messages default to medium severity with conservative confidence.

**Section sources**
- [severity_ai.py:13-19](file://backend/services/severity_ai.py#L13-L19)
- [severity_ai.py:25-87](file://backend/services/severity_ai.py#L25-L87)
- [severity_ai.py:90-139](file://backend/services/severity_ai.py#L90-L139)

## Architecture Overview
The SOS submission flow integrates severity classification, persistence, priority scoring, and real-time broadcasting.

```mermaid
sequenceDiagram
participant Client as "Victim App / SMS"
participant Router as "SOS Router"
participant Severity as "Severity AI"
participant Model as "SOSSignal Model"
participant Priority as "Priority Engine"
participant DB as "Database"
participant WS as "WebSocket Hub"
Client->>Router : POST /api/sos/
Router->>Severity : classify(message)
Severity-->>Router : SeverityResult(score, label, confidence, keywords)
Router->>Model : Create SOSSignal with severity fields
Router->>DB : Persist SOS
Router->>Priority : calculate(severity, location, time, volunteers)
Priority-->>Router : priority_score
Router->>DB : Update priority_score
Router->>WS : Broadcast new_sos event
Router-->>Client : SOS payload
```

**Diagram sources**
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)

## Detailed Component Analysis

### SeverityResult Dataclass
SeverityResult captures the classification outcome with four fields:
- score: integer severity from 1 to 5
- label: human-readable label ("low", "medium", "high", "critical")
- confidence: normalized confidence from 0.0 to 1.0
- keywords_found: list of matched keywords

```mermaid
classDiagram
class SeverityResult {
+int score
+string label
+float confidence
+string[] keywords_found
}
```

**Diagram sources**
- [severity_ai.py:13-19](file://backend/services/severity_ai.py#L13-L19)

**Section sources**
- [severity_ai.py:13-19](file://backend/services/severity_ai.py#L13-L19)

### Keyword Bank Architecture
The system organizes keywords by severity tier and locale:
- Critical: life-threatening conditions (e.g., dying, unconscious, cardiac arrest, drowning)
- High: serious but non-life-threatening (e.g., trapped, broken bones, floods, landslides)
- Medium: requests for assistance (e.g., help, need assistance, stranded)
- Low: minor conditions or reassurance (e.g., fine, small cut, precaution)

Keywords are provided in English plus six regional languages: Hindi, Tamil, Telugu, Kannada, Malayalam, and Urdu/Marathi/French/Arabic for UI support.

```mermaid
flowchart TD
Start(["Message Input"]) --> Normalize["Normalize to lowercase"]
Normalize --> MatchCritical["Match Critical Keywords"]
Normalize --> MatchHigh["Match High Keywords"]
Normalize --> MatchMedium["Match Medium Keywords"]
Normalize --> MatchLow["Match Low Keywords"]
MatchCritical --> Decision{"Any Critical?"}
Decision --> |Yes| CriticalConf["Compute Critical Confidence"]
Decision --> |No| DecisionHigh{"Any High?"}
DecisionHigh --> |Yes| HighConf["Compute High Confidence"]
DecisionHigh --> |No| DecisionMedium{"Any Medium?"}
DecisionMedium --> |Yes| MediumConf["Compute Medium Confidence"]
DecisionMedium --> |No| DecisionLow{"Any Low?"}
DecisionLow --> |Yes| LowConf["Set Low Severity"]
DecisionLow --> |No| Default["Default to Medium Severity"]
CriticalConf --> Output["SeverityResult"]
HighConf --> Output
MediumConf --> Output
LowConf --> Output
Default --> Output
```

**Diagram sources**
- [severity_ai.py:90-139](file://backend/services/severity_ai.py#L90-L139)

**Section sources**
- [severity_ai.py:25-87](file://backend/services/severity_ai.py#L25-L87)
- [config.py:25-37](file://backend/config.py#L25-L37)
- [README.md:227-236](file://README.md#L227-L236)

### Classification Algorithm
- Text normalization: Converts input to lowercase and strips whitespace.
- Keyword matching: Counts occurrences of keywords per tier and records matched terms.
- Confidence calculation:
  - Critical: min(0.6 + count * 0.1 + exclamation_boost + caps_boost, 1.0)
  - High: min(0.55 + count * 0.08 + exclamation_boost + caps_boost, 0.95)
  - Medium: min(0.5 + count * 0.06 + exclamation_boost, 0.85)
  - Low: fixed confidence of 0.6
  - Unknown: default to medium severity with confidence 0.3
- Special cases:
  - Exclamation mark boost: up to 0.3 based on count of "!"
  - Uppercase boost: 0.2 if the original message is all uppercase and longer than 3 characters

```mermaid
flowchart TD
A["classify(message)"] --> B{"Empty or blank?"}
B --> |Yes| C["Return default SeverityResult(3, 'medium', 0.4, [])"]
B --> |No| D["text = normalize(message)"]
D --> E["Count matches per tier"]
E --> F["Compute exclamation_boost = min(count('!') * 0.1, 0.3)"]
E --> G["caps_boost = 0.2 if message.isupper() and len(message) > 3 else 0"]
F --> H{"Tier thresholds"}
G --> H
H --> |Critical| I["confidence = min(0.6 + c*0.1 + exclamation + caps, 1.0)"]
H --> |High| J["confidence = min(0.55 + h*0.08 + exclamation + caps, 0.95)"]
H --> |Medium| K["confidence = min(0.5 + m*0.06 + exclamation, 0.85)"]
H --> |Low| L["confidence = 0.6"]
H --> |None| M["Default to medium (score=3, conf=0.3)"]
I --> N["Return SeverityResult(5, 'critical', ...)"]
J --> O["Return SeverityResult(4, 'high', ...)"]
K --> P["Return SeverityResult(3, 'medium', ...)"]
L --> Q["Return SeverityResult(2, 'low', ...)"]
M --> R["Return SeverityResult(3, 'medium', 0.3, [])"]
```

**Diagram sources**
- [severity_ai.py:90-139](file://backend/services/severity_ai.py#L90-L139)

**Section sources**
- [severity_ai.py:90-139](file://backend/services/severity_ai.py#L90-L139)

### Implementation Examples
- Message processing pipeline:
  - Router receives SOSCreate payload, calls severity_ai.classify, persists SOSSignal, computes priority, and broadcasts updates.
  - Example endpoints: POST /api/sos/, GET /api/sos/, PATCH /api/sos/{id}/resolve, POST /api/sos/sms-webhook.

- Keyword matching demonstration:
  - Input: "I am trapped in flood, need help!"
  - Normalized: "i am trapped in flood, need help!"
  - Matches: high-tier "trapped", medium-tier "help"
  - Confidence: min(0.55 + 1*0.08 + 0.1(exclamation) + 0(caps), 0.95) = 0.73

- Default classification:
  - Input: "" or null
  - Output: SeverityResult(3, "medium", 0.4, [])

**Section sources**
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [severity_ai.py:102-139](file://backend/services/severity_ai.py#L102-L139)

### Confidence Scoring Mechanism
- Critical tier: starts at 0.6 and adds 0.1 per keyword match, capped at 1.0; boosted by exclamation and uppercase indicators.
- High tier: starts at 0.55 and adds 0.08 per keyword match, capped at 0.95; boosted similarly.
- Medium tier: starts at 0.5 and adds 0.06 per keyword match, capped at 0.85; boosted by exclamation.
- Low tier: fixed confidence of 0.6.
- Unknown messages: default to medium severity with confidence 0.3.

These formulas ensure monotonicity with keyword count while preventing overconfidence.

**Section sources**
- [severity_ai.py:119-139](file://backend/services/severity_ai.py#L119-L139)

### Integration with SOS Pipeline
- The router invokes severity_ai.classify during SOS creation and stores the result in SOSSignal.
- Priority scoring uses the computed severity alongside time decay, proximity to volunteers, and risk zones.
- The system broadcasts new SOS events over WebSocket for real-time dashboards.

```mermaid
sequenceDiagram
participant Router as "SOS Router"
participant Severity as "Severity AI"
participant Model as "SOSSignal"
participant Priority as "Priority Engine"
participant WS as "WebSocket"
Router->>Severity : classify(message)
Severity-->>Router : SeverityResult
Router->>Model : persist SOSSignal(severity, label)
Router->>Priority : calculate(severity, time, location, volunteers)
Priority-->>Router : priority_score
Router->>WS : broadcast new_sos
```

**Diagram sources**
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)
- [sos.py:8-42](file://backend/models/sos.py#L8-L42)

**Section sources**
- [sos.py:92-145](file://backend/routers/sos.py#L92-L145)
- [priority_engine.py:99-117](file://backend/services/priority_engine.py#L99-L117)

## Dependency Analysis
- severity_ai depends on Python built-ins and defines SeverityResult and keyword lists.
- sos router depends on severity_ai for classification and priority_engine for scoring.
- models.sos defines the SOSSignal schema persisted to the database.
- config provides supported languages and environment settings.
- database manages async sessions and safe migrations.

```mermaid
graph LR
Severity["severity_ai.py"] --> Config["config.py"]
Router["routers/sos.py"] --> Severity
Router --> Priority["priority_engine.py"]
Router --> Model["models/sos.py"]
Model --> DB["database.py"]
Seed["seed.py"] --> Severity
Seed --> Priority
```

**Diagram sources**
- [severity_ai.py:1-149](file://backend/services/severity_ai.py#L1-L149)
- [sos.py:1-407](file://backend/routers/sos.py#L1-L407)
- [priority_engine.py:1-128](file://backend/services/priority_engine.py#L1-L128)
- [sos.py:1-77](file://backend/models/sos.py#L1-L77)
- [config.py:1-38](file://backend/config.py#L1-L38)
- [database.py:1-57](file://backend/database.py#L1-L57)
- [seed.py:1-134](file://backend/seed.py#L1-L134)

**Section sources**
- [config.py:25-37](file://backend/config.py#L25-L37)
- [database.py:33-57](file://backend/database.py#L33-L57)

## Performance Considerations
- Keyword matching is linear in message length and number of keywords per tier; complexity is O(N + K) where N is message length and K is total keywords.
- Current implementation uses substring matching; for larger vocabularies, consider:
  - Preprocessing: normalize once, lowercase once, tokenize once.
  - Indexing: hash-based lookup for keywords to reduce substring scans.
  - Early exit: stop matching once a higher severity threshold is met.
- Confidence computation is constant-time per tier.
- Future transition to BERT/distilBERT models will improve accuracy but increase latency; batch processing and caching can mitigate overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Empty or blank messages: defaults to medium severity with confidence 0.4 and no matched keywords.
- Unknown messages: classified as medium severity with confidence 0.3 and empty keyword list.
- Excessive exclamation marks: capped at 0.3 confidence boost.
- All-caps messages: adds 0.2 confidence boost only if longer than 3 characters.
- Translation flow: voice transcripts are translated to English in the background for non-English SOS submissions.

**Section sources**
- [severity_ai.py:104-110](file://backend/services/severity_ai.py#L104-L110)
- [severity_ai.py:137-138](file://backend/services/severity_ai.py#L137-L138)
- [severity_ai.py:119-123](file://backend/services/severity_ai.py#L119-L123)
- [sos.py:57-87](file://backend/routers/sos.py#L57-L87)

## Conclusion
The Severity Classification Engine provides a robust, multilingual keyword-based classifier that integrates seamlessly into the SOS pipeline. It offers interpretable confidence scores, handles special cases, and defaults conservatively for unknown inputs. The documented architecture and formulas enable future enhancements, including the planned transition to BERT/distilBERT models for improved accuracy.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### SeverityResult Field Definitions
- score: integer severity (1=low, 2=low, 3=medium, 4=high, 5=critical)
- label: string label ("low", "medium", "high", "critical")
- confidence: float confidence (0.0 to 1.0)
- keywords_found: list of matched keywords

**Section sources**
- [severity_ai.py:13-19](file://backend/services/severity_ai.py#L13-L19)

### Planned Transition to BERT/distilBERT
- The severity_ai module includes a note indicating that classify() should be swapped with a fine-tuned BERT/distilBERT model in production.
- Benefits: contextual understanding, polysemy resolution, and cross-lingual generalization.
- Considerations: latency, cost, training data, and deployment strategy.

**Section sources**
- [severity_ai.py:5](file://backend/services/severity_ai.py#L5)