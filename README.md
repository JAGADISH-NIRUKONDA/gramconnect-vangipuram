# GramConnect — Vangipuram Panchayat Management System

An independent community-support platform for **Vangipuram, Andhra Pradesh**, designed to help residents, field staff, and local administrators organize day-to-day Gram Panchayat workflows, service requests, and public information.

> **Disclaimer:** GramConnect is an independent community-support platform and is **not** an official government portal.

## Purpose & Planned Features

As outlined in [docs/architecture.md](docs/architecture.md), GramConnect is planned around a modular monolith architecture covering:

- **Identity & Access (`auth`)**: Role-based access for residents, field staff, and administrators.
- **Citizen & Household Registry (`citizens`)**: Resident profiles, household records, and ward mapping.
- **Grievances & Service Requests (`grievances`)**: Reporting, assignment, and status tracking for local issues (water, sanitation, streetlights, roads).
- **Certificates & Approvals (`certificates`)**: Intake, verification, and issuance workflows for local certificates and NOCs.
- **Welfare & Schemes (`schemes`)**: Scheme eligibility information and application/beneficiary tracking.
- **Announcements & Notices (`notices`)**: Gram Sabha schedules, public notices, and ward-level updates.

## Technology Stack (Planned)

- **Backend**: Node.js + TypeScript (modular monolith)
- **Web Portal**: React + TypeScript
- **Mobile App**: Expo / React Native + TypeScript

## Repository Structure

```text
gramconnect-vangipuram/
├── apps/
│   └── api/
│       ├── .env
│       └── .env.example
├── docs/
│   └── architecture.md
├── .gitignore
└── README.md
```

> **Note:** The repository is currently in its initial bootstrap phase. Application source code and `package.json` manifests have not been added yet.

## Local Setup

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd gramconnect-vangipuram
   ```
2. Configure environment variables for the API (when application code is added):
   ```bash
   cp apps/api/.env.example apps/api/.env
   ```
3. Refer to [docs/architecture.md](docs/architecture.md) for the planned system design and module boundaries.
