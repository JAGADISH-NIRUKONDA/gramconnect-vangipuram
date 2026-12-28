# GramConnect Architecture

## Overview

GramConnect is planned as a **modular monolith** serving the Vangipuram Gram Panchayat (Andhra Pradesh). A modular monolith keeps operations, local development, and deployment straightforward while enforcing clean boundaries between domain modules so individual modules can be extracted later if needed.

## System Components

- **Backend API (Node.js + TypeScript)**: Single deployable service organized into independent domain modules with explicit internal interfaces.
- **Admin & Staff Web Portal (React + TypeScript)**: Interface for Panchayat Secretary, Ward Members, and office staff to manage records, requests, and approvals.
- **Citizen & Field App (Expo / React Native + TypeScript)**: Mobile interface for residents to submit grievances, track service requests, and view Panchayat announcements.

## Planned Domain Modules

1. **Identity & Access (`auth`)**: Authentication, role-based access control (Citizen, Field Staff, Panchayat Secretary, Admin), and session management.
2. **Citizen & Household Registry (`citizens`)**: Resident profiles, household records, and ward mapping for Vangipuram.
3. **Grievances & Service Requests (`grievances`)**: Issue reporting (water, sanitation, streetlights, roads), assignment, status tracking, and resolution history.
4. **Certificates & Approvals (`certificates`)**: Intake, verification, and issuance workflows for local Panchayat certificates and NOCs.
5. **Welfare & Schemes (`schemes`)**: Scheme eligibility information, beneficiary tracking, and application status.
6. **Announcements & Notices (`notices`)**: Gram Sabha schedules, public notices, and ward-level broadcasts.

## Layering Within Each Module

Each domain module follows a consistent internal structure:

- **API / Transport**: HTTP route handlers, request validation, and response serialization.
- **Application**: Use cases, workflow orchestration, and permission checks.
- **Domain**: Core entities, business rules, and module-specific types.
- **Infrastructure**: Database repositories, file storage, and notification adapters.

Cross-module communication happens through well-defined module interfaces or in-process domain events rather than direct database table access across modules.
