# SmartCivic 🏙️ AI-Powered Civic Issue Resolution Platform

<div align="center">

[![Vercel Deployment](https://img.shields.io/badge/Status-Live%20Deployment-success?style=for-the-badge&logo=vercel)](https://vercel.com)
[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Code-TypeScript-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?style=for-the-badge&logo=supabase)](https://supabase.com/)

*SmartCivic is an intelligent municipal middleware platform designed to eliminate duplicate reporting and automate the lifecycle of civic grievance redressal.*

</div>

---

## 📌 Overview

City authorities are frequently overwhelmed by dozens of citizens reporting the exact same issue (e.g., a massive pothole, a broken streetlamp, or a leaking pipe). This leads to operational inefficiencies, duplicate ticket creation, and frustrated citizens.

**SmartCivic** acts as an intelligent AI layer sitting between the public reporting portal and municipal department workflows. When a citizen submits a complaint, our AI middleware:
1. **Deduplicates** incoming reports by cross-referencing geographical coordinates and visual/textual data with existing active tickets.
2. **Categorizes & Routes** the complaint instantly to the appropriate municipal department (e.g., Roads & Infrastructure, Sanitation, Waterworks, Electricity).
3. **Prioritizes** tickets dynamically based on severity, frequency of citizen reports, and urgency metrics.

---

## ✨ Key Features

### 🏛️ For Citizens
* **Frictionless Reporting:** Easily submit civic issues with real-time location tagging, photo uploads, and detailed descriptions.
* **Live Ticket Tracking:** Monitor the real-time status of submitted complaints (Pending, In Progress, Resolved) with transparent update timelines.
* **Community Impact:** View issues reported around your ward and see aggregated community actions.

### ⚙️ For Municipal Officers & Administrators
* **Master Ticket Dashboard:** A comprehensive centralized view of all city issues with advanced filtering by department, status, and priority.
* **AI Grouping & Insights:** Automatically visualizes clustered complaints so teams can dispatch crews to root causes rather than isolated patches.
* **Status Updates & Communication:** Update ticket statuses and communicate resolution notes seamlessly.

---

## 🛠️ Tech Stack

* **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router
* **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Authentication, Edge Functions)
* **Hosting & Deployment:** Vercel

---

## 📂 Project Architecture

```text
Civic AI/
├── src/
│   ├── components/       # Reusable UI elements & layouts
│   ├── context/          # State management (AuthContext, etc.)
│   ├── lib/              # Supabase client & AI middleware logic
│   ├── pages/            # View components (Landing, Auth, Citizen & Officer portals)
│   ├── types/            # TypeScript interfaces & type definitions
│   ├── App.tsx           # Main application routing
│   └── main.tsx          # Application entry point
├── supabase/
│   ├── functions/        # Serverless backend functions
│   └── migrations/       # Database schema migrations & RLS policies
├── package.json
└── README.md
