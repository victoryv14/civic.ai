# 🏙️ SmartCivic – Intelligent Civic Issue Resolution Platform

<div align="center">

# SmartCivic 🏙️

**An Intelligent Automation Platform for Smarter Civic Complaint Management**

[![React](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Code-TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Deployment-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com)

**SmartCivic is an intelligent municipal automation platform that eliminates duplicate civic complaints, automatically classifies issues, routes them to the correct department, and prioritizes them based on urgency—making grievance redressal faster, smarter, and more efficient.**

</div>

---

# 🚨 Problem Statement

Municipal corporations receive thousands of citizen complaints every day. A major challenge is that **multiple citizens often report the exact same issue**, such as:

- 🕳️ Potholes
- 💡 Broken streetlights
- 🚰 Water leakage
- 🗑️ Garbage accumulation
- 🌳 Fallen trees

Current systems create **a new ticket for every complaint**, forcing officials to manually:

- Verify duplicate reports
- Identify the responsible department
- Review complaint authenticity
- Assign priorities

This results in:

- Duplicate work
- Slower issue resolution
- Increased operational costs
- Poor citizen experience

---

# 🔑 Demo Credentials

> **Note:** For the purposes of this hackathon demonstration, new user registration has been temporarily disabled. Please use the demo accounts below.

## 👨‍💼 Admin Login

| Email | Password |
|--------|----------|
| `abhi@civic.ai` | `demo123` |

### Admin Features

- View all complaints
- Manage complaint statuses
- Monitor department-wise issues
- Access the administrative dashboard

---

## 👤 Citizen Login

| Email | Password |
|--------|----------|
| `demo@gmail.com` | `demo123` |

### Citizen Features

- Submit civic complaints
- Track complaint status
- View complaint history
- Monitor issue progress

---

# 💡 Our Solution

**SmartCivic** acts as an intelligent automation layer between citizens and municipal departments.

Instead of simply creating another ticket, SmartCivic analyzes every complaint before it reaches government officials.

The platform automatically:

- 🧠 Detects duplicate complaints
- 📍 Matches issues using location and complaint details
- 🏢 Routes issues to the correct municipal department
- ⚡ Prioritizes complaints based on urgency and impact
- 📊 Provides authorities with cleaner and smarter workflows

This significantly reduces manual effort while improving response time and operational efficiency.

---

# ⚙️ How It Works

### 1️⃣ Citizen Reports an Issue

A citizen submits:

- Complaint description
- Photo (optional)
- Location

↓

### 2️⃣ Intelligent Analysis

SmartCivic analyzes:

- Complaint description
- Geographic location
- Existing active complaints

↓

### 3️⃣ Duplicate Detection

If the issue already exists:

- The citizen is linked to the existing complaint.
- No duplicate ticket is created.

Otherwise:

- A new complaint ticket is generated.

↓

### 4️⃣ Automatic Classification

The complaint is categorized into the appropriate department, such as:

- Roads & Infrastructure
- Water Works
- Electricity
- Sanitation
- Public Safety

↓

### 5️⃣ Smart Prioritization

Complaints are prioritized using factors like:

- Severity
- Number of citizen reports
- Public impact
- Urgency

↓

### 6️⃣ Municipal Dashboard

Officials receive:

- Organized complaints
- No duplicate tickets
- Department-wise segregation
- Priority-based workflow

---

# ✨ Key Features

### 🧠 Duplicate Complaint Detection

Automatically detects and prevents duplicate complaint tickets.

---

### 📍 Location-Based Matching

Matches complaints referring to the same issue using geographic coordinates.

---

### 🏢 Automatic Department Routing

Instantly routes complaints to the correct municipal department.

---

### ⚡ Smart Priority Assignment

Ranks complaints using:

- Severity
- Frequency
- Citizen impact
- Urgency

---

### 📊 Streamlined Municipal Workflow

Reduces manual verification and improves operational efficiency.

---

### 🚀 Scalable Architecture

Designed to integrate seamlessly with existing government grievance portals as an automation layer.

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

### Supabase Services

- PostgreSQL Database
- Authentication
- Row Level Security (RLS)
- Edge Functions

## Deployment

- Vercel

---

# 📂 Project Structure

```text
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

## Clone the Repository

```bash
git clone https://github.com/abhivarun1/civic.ai.git
```

---

## Navigate into the Project

```bash
cd civic.ai
```

---

## Install Dependencies

```bash
npm install
```

---

# 🔑 Environment Variables

Create a file named `.env` in the project root and add:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

You can obtain these values from:

**Supabase Dashboard → Settings → API**

---

# ▶️ Running the Project

Start the development server:

```bash
npm run dev
```

The application will be available at:

```text
http://localhost:5173
```

---

# 🌐 Deployment

The project is deployed using **Vercel**.

To build the project:

```bash
npm run build
```

Then connect the repository to Vercel for automatic deployments.

---

# 🔮 Future Enhancements

- Image similarity-based duplicate detection
- Advanced complaint summarization using Large Language Models
- Citizen mobile application
- Real-time analytics dashboard
- Predictive maintenance using historical complaint data
- Multilingual complaint support
- Live complaint status notifications
- GIS-based city visualization
- Automatic issue detection using CCTV and drone feeds

---

# 🎯 Expected Impact

SmartCivic aims to:

- Reduce duplicate complaint tickets
- Minimize manual workload for government officials
- Improve complaint resolution time
- Increase transparency in grievance management
- Enhance citizen satisfaction
- Enable smarter municipalities through intelligent automation
