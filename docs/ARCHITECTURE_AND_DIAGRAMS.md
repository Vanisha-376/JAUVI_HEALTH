# JAUVI HEALTH — System Architecture & UML/Mermaid Diagrams

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + TypeScript + Tailwind + Recharts)"]
        UI["10 Integrated Modules\nSimple / Pro Mode\nEN / TA / HI"]
        CAM["WebRTC Camera\n& Upload API"]
        VOICE["Web Speech API\n(STT + TTS)"]
    end

    subgraph API["Backend (FastAPI + Pydantic v2 + RBAC)"]
        AUTH["Auth & RBAC\nscrypt + PyJWT + Sessions"]
        ROUTERS["10 REST Routers\n/api/auth, info, patients,\ncamera, reports, assessments,\nmonitoring, assistant,\nresearch, admin"]
    end

    subgraph Services["Core Intelligence Pipelines"]
        CV["OpenCV Multi-Region\nIQA & ROI Pipeline"]
        OCR["PDF/Image Extractor\n& Verification Pipeline"]
        AI["Age-Specific AI Engine\nAdult ML + AAP 2022 Ref\n+ Reliability Scorecard"]
        RAG["Multilingual Grounded\nHealth Assistant"]
        PDF["Pure-Python PDF 1.4\n& CSV Generator"]
    end

    subgraph Storage["Persistence Layer"]
        DB[("SQLAlchemy ORM\nSQLite (dev) / PostgreSQL (prod)\n15 Normalized Tables")]
        FS[("Validated File Storage\nMagic-byte + SHA-256")]
        ML[("ML Artifacts\njoblib + evaluation_report.json")]
    end

    UI <-->|HTTPS JSON / JWT| ROUTERS
    CAM --> ROUTERS
    VOICE <--> UI
    ROUTERS --> AUTH
    ROUTERS --> CV
    ROUTERS --> OCR
    ROUTERS --> AI
    ROUTERS --> RAG
    ROUTERS --> PDF
    ROUTERS --> DB
    OCR --> FS
    CV --> FS
    AI --> ML
```

## 2. Data-Flow Diagram (DFD Level 1)

```mermaid
flowchart TD
    U[User / Caregiver / Clinician] -->|Credentials| P1((1. Auth & RBAC))
    P1 -->|JWT + Session| D1[(users / sessions / audit_logs)]
    U -->|Adult/Child/Newborn Details| P2((2. Profile Manager))
    P2 --> D2[(patient_profiles)]
    U -->|Camera Frame / Photo| P3((3. OpenCV IQA & ROI))
    P3 -->|Annotated Preview + Quality Metrics| U
    P3 --> D3[(camera_observations)]
    U -->|PDF / Image Lab Report| P4((4. Report Extractor))
    P4 -->|Unverified Markers + Confidence| U
    U -->|Confirmed / Edited Values| P4
    P4 --> D4[(medical_reports / lab_values)]
    D2 --> P5((5. Age-Specific AI & Reliability Scorecard))
    D3 --> P5
    D4 --> P5
    P5 --> D5[(assessments)]
    P5 -->|Tier + Explanations + Scorecard| U
    D5 --> P6((6. Monitoring & PDF/CSV Export))
    P6 -->|Summary PDF / Trend Chart| U
```

## 3. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o{ USER_SESSIONS : holds
    USERS ||--o{ PATIENT_PROFILES : owns
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : generates
    USERS ||--o{ ASSISTANT_MESSAGES : sends
    PATIENT_PROFILES ||--o{ MEDICAL_REPORTS : has
    MEDICAL_REPORTS ||--o{ LAB_VALUES : contains
    PATIENT_PROFILES ||--o{ CAMERA_OBSERVATIONS : records
    PATIENT_PROFILES ||--o{ ASSESSMENTS : undergoes
    PATIENT_PROFILES ||--o{ MONITORING_RECORDS : tracks
    PATIENT_PROFILES ||--o{ APPOINTMENTS : schedules
    PATIENT_PROFILES ||--o{ CAREGIVER_LINKS : shares
```

## 4. Use-Case Diagram (Role Matrix)

```mermaid
flowchart LR
    P["Patient / Caregiver"] --> UC1["Manage Adult/Child/Newborn Profiles"]
    P --> UC2["Capture Camera Check & View IQA"]
    P --> UC3["Upload & Verify Lab Reports"]
    P --> UC4["Run Assessment & View Reliability Scorecard"]
    P --> UC5["Ask Multilingual Assistant (EN/TA/HI)"]
    P --> UC6["Export PDF / CSV Summary"]

    D["Doctor / Nurse"] --> UC4
    D --> UC7["Acknowledge Assessments & Monitoring Logs"]
    D --> UC8["Inspect System Summary & Research Analytics"]

    R["Researcher"] --> UC8
    R --> UC9["Audit Fairness, Lighting & Missing-Data Curves"]

    A["Administrator"] --> UC10["Manage User Roles & Account Status"]
    A --> UC11["Review Security Audit Logs"]
```

## 5. Activity Diagram — Camera Screening Workflow

```mermaid
flowchart TD
    S([Start]) --> A[Select Region: Sclera / Face / Skin / Palm]
    A --> B[Request Camera Permission or Choose Image]
    B --> C{Permission Granted?}
    C -->|No| D[Show Upload Fallback & Instructions]
    C -->|Yes| E[Live Preview with Framing Guide]
    D --> F[Image Selected]
    E --> F[Capture Frame]
    F --> G[OpenCV IQA: Blur, Brightness, Glare, Cast, ROI]
    G --> H{Quality Status?}
    H -->|Retake| I[Display Specific Issues & Advice]
    I --> E
    H -->|Warn / Pass| J[Display Annotated ROI + Chromatic Observation + Limitations]
    J --> K[Save Observation to Patient History]
    K --> Z([End])
```

## 6. Sequence Diagram — Assessment & Reliability Scorecard

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI /api/assessments/run
    participant DB as SQLAlchemy DB
    participant AI as AI Pipeline
    participant SC as Reliability Scorecard

    User->>FE: Click "Run Assessment"
    FE->>API: POST /api/assessments/run (JWT)
    API->>DB: Load Patient Profile, Latest Labs, Camera Obs
    alt Patient is Newborn
        API->>AI: assess_newborn() (AAP 2022–aligned reference)
    else Patient is Adult or Child
        API->>AI: assess_adult_or_child() (ML Pipeline + Marginal Attribution)
    end
    AI->>SC: compute_reliability_scorecard()
    SC-->>AI: Reliability Score (0–100, NOT Disease Risk)
    AI-->>API: Tier + Uncertainty + Explanations + Scorecard
    API->>DB: Persist Assessment + Optional Notification + Audit Log
    API-->>FE: 201 Created (JSON)
    FE-->>User: Render Result, Scorecard & Attribution Chart
```
