# Smart Attendance Guard ERP

A next-generation Attendance Management System designed to eliminate proxy attendance using hardware-backed biometrics and real-time geofencing.

## 🚀 Implemented Features

### 🔐 Hardware-Backed Biometrics
- **WebAuthn Integration**: Uses device biometrics (FaceID/TouchID/Windows Hello) for secure student login and attendance verification.
- **Asymmetric Cryptography**: Ensures that attendance records are signed by the student's personal hardware, making them non-transferable.

### 📍 Intelligent Geofencing
- **Proximity Enforcement**: Restricts attendance scanning to a **50-meter radius** from the classroom.
- **Dynamic QR Tokens**: QR codes refresh every few seconds with a unique cryptographic token to prevent "screenshot sharing."

### 🏛️ Official Academic Integration
- **Deterministic Timetable**: Pre-configured schedule for **CSE, ECE, EEE, MECH, and CIVIL** branches.
- **Workload Balance**: Automated assignment logic ensuring exactly 3 teaching slots per day per teacher.
- **Administrative Overrides**: Ability to bulk-cancel or restore classes for specific branches and dates with automatic notifications.

### 📊 Real-time Auditing & Analytics
- **Live Scanning Dashboard**: Teachers see students appear on their screen the moment they scan.
- **Admin Audit Portal**: Weekly grid-based timetable viewer with live status indicators (Cancelled/Completed).
- **Attendance Windows**: Implements a strict **24-hour edit window** for teachers to ensure academic integrity.

## 🛠️ Technology Stack

- **Frontend**: React 18 (Vite), Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express.js
- **Database**: SQLite (via Better-SQLite3)
- **Real-time**: Socket.io
- **Security**: WebAuthn (@simplewebauthn), JWT, BcryptJS

## 🚦 Setup Instructions

1. **Install Dependencies**:
   ```bash
   npm install
   cd client && npm install
   cd ../server && npm install
   ```

2. **Initialize Database**:
   Restores the official college timetable and generates demo history.
   ```bash
   cd server
   node seed_sqlite.js
   ```

3. **Run Application**:
   ```bash
   # From root
   npm run dev
   ```

## 🔑 Demo Credentials

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin1` | `admin123` |
| **Teacher** | `teacher.cse.1` | `teacher123` |
| **Student** | `student.cse.1` | `student123` |

---
**Secure. Reliable. Ethical.**
