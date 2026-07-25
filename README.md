# 🏙️ SmartCivic – AI-Powered Civic Issue Resolution Platform

<div align="center">

# SmartCivic 🏙️

**An Intelligent AI Middleware for Smarter Civic Complaint Management**

[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Code-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployment-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com)

**SmartCivic is an AI-powered municipal middleware platform that eliminates duplicate civic complaints, automatically classifies issues, intelligently routes them to the correct department, and prioritizes them based on urgency—making grievance redressal faster and more efficient.**

</div>

---

# 📖 Table of Contents

- [Problem Statement](#-problem-statement)
- [Our Solution](#-our-solution)
- [How It Works](#-how-it-works)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Running the Project](#-running-the-project)
- [Future Enhancements](#-future-enhancements)
- [Team](#-team)

---

# 🚨 Problem Statement

Municipal corporations receive thousands of citizen complaints every day. A major challenge is that **multiple citizens often report the exact same issue**, such as:

- 🕳️ Potholes
- 💡 Broken streetlights
- 🚰 Water leakage
- 🗑️ Garbage accumulation
- 🌳 Fallen trees

Current systems create **new tickets for every complaint**, forcing officials to manually:

- Identify duplicate reports
- Verify locations
- Determine the responsible department
- Assign priorities

This results in:

- Duplicate work
- Slower issue resolution
- Increased operational costs
- Poor citizen experience

---

# 💡 Our Solution

**SmartCivic** acts as an intelligent AI layer between citizens and municipal departments.

Instead of simply creating another ticket, SmartCivic analyzes every complaint before it reaches government officials.

Our platform:

- 🧠 Detects duplicate complaints
- 📍 Matches issues using location and content
- 🏢 Routes issues to the correct department
- ⚡ Prioritizes tickets automatically
- 📊 Gives authorities cleaner, smarter dashboards

This dramatically reduces manual effort while improving response times.

---

# ⚙️ How It Works

### Step 1 — Citizen Reports an Issue

A citizen submits:

- Description
- Photo (optional)
- Location

↓

### Step 2 — AI Analysis

SmartCivic analyzes:

- Text description
- Geographic coordinates
- Existing active complaints

↓

### Step 3 — Duplicate Detection

If the issue already exists:

- Citizen is linked to the existing ticket
- No duplicate ticket is created

Otherwise:

- A brand-new ticket is generated

↓

### Step 4 — Intelligent Classification

The complaint is automatically categorized into departments such as:

- Roads & Infrastructure
- Water Works
- Electricity
- Sanitation
- Public Safety

↓

### Step 5 — Smart Prioritization

Priority is calculated using factors like:

- Number of citizen reports
- Severity
- Public impact
- Urgency

↓

### Step 6 — Municipal Dashboard

Authorities receive:

- Clean ticket list
- No duplicate reports
- Prioritized issues
- Department-wise segregation

---

# ✨ Key Features

### 🤖 AI-Based Duplicate Detection

Prevents creation of duplicate civic complaints.

---

### 📍 Location-Based Matching

Uses geographical coordinates to identify complaints referring to the same issue.

---

### 🏢 Automatic Department Routing

Routes complaints to the correct municipal department instantly.

---

### ⚡ Smart Priority Assignment

Ranks complaints using:

- Severity
- Frequency
- Citizen impact
- Urgency

---

### 📊 Cleaner Municipal Workflow

Reduces manual verification work for officials.

---

### 🚀 Scalable Architecture

Designed to integrate as middleware with existing government grievance portals.

---

# 🛠️ Technology Stack

## Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide Icons

## Backend

- Supabase

### Supabase Services Used

- PostgreSQL Database
- Authentication
- Row Level Security (RLS)
- Edge Functions

## Deployment

- Vercel

---

# 📂 Project Structure

```
SmartCivic/
│
├── public/
├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── styles/
│   └── assets/
│
├── supabase/
│
├── package.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

---

# 💻 Installation

## 1. Clone the Repository

```bash
git clone https://github.com/abhivarun1/civic.ai.git
```

---

## 2. Navigate into the Project

```bash
cd civic.ai
```

---

## 3. Install Dependencies

```bash
npm install
```

---

# 🔑 Environment Variables

Create a file named:

```
.env
```

Add the following variables:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co

VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

You can obtain these values from:

**Supabase Dashboard → Settings → API**

---

# 🚀 Running the Project

Start the development server:

```bash
npm run dev
```

The application will be available at:

```
http://localhost:5173
```

---

# 🌐 Deployment

The project is deployed using **Vercel**.

To deploy:

```bash
npm run build
```

Then connect the repository to Vercel for automatic deployments.

---

# 🚀 Future Enhancements

- 🔍 AI-based image similarity detection
- 🤖 Large Language Model powered complaint summarization
- 📱 Citizen mobile application
- 📊 Real-time analytics dashboard
- 📈 Predictive maintenance using historical complaint data
- 🌐 Multilingual complaint support
- 🔔 Live status notifications
- 🛰️ GIS-based city visualization
- 📷 Automatic issue detection from CCTV and drone feeds

---

# 🎯 Impact

SmartCivic aims to:

- ✅ Reduce duplicate complaint tickets
- ✅ Decrease manual workload for government officials
- ✅ Improve response time
- ✅ Increase transparency
- ✅ Enhance citizen satisfaction
- ✅ Make municipalities smarter using AI

---

# 👥 Team

**Hackathon Project**

Developed with ❤️ to improve civic governance through Artificial Intelligence.

---

## ⭐ If you like this project, consider giving it a Star!

```
⭐ Star this repository if you found it useful!
```
