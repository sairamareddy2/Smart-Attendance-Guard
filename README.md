# Smart Attendance Guard ERP

A secure and intelligent Attendance Management & Academic ERP System built to eliminate proxy attendance using biometric authentication, geofencing, and real-time monitoring technologies.

The platform combines modern authentication standards with academic workflow automation to provide a reliable, scalable, and secure attendance ecosystem for educational institutions.

---

## Overview

Smart Attendance Guard ERP is designed to modernize classroom attendance management by integrating:

- Hardware-backed biometric authentication
- Real-time geofencing
- Dynamic QR verification
- Academic timetable automation
- Real-time analytics and monitoring

The system ensures attendance authenticity while simplifying institutional management processes for administrators, faculty, and students.

---

## Key Features

### Secure Biometric Authentication
- WebAuthn-based authentication
- Support for Face ID, Touch ID, and Windows Hello
- Hardware-level credential protection
- Device-bound attendance verification

### Intelligent Geofencing
- Attendance restricted within classroom proximity
- Dynamic QR code generation with rotating tokens
- Protection against screenshot-based proxy attendance
- GPS-based location verification

### Academic ERP Integration
- Branch-wise timetable management
- Faculty workload balancing
- Automated attendance workflows
- Administrative override controls

### Real-Time Monitoring
- Live attendance scanning dashboard
- Real-time student visibility for faculty
- Attendance audit tracking
- Weekly analytics and reporting

### Security & Integrity
- JWT-based authentication
- Role-Based Access Control (RBAC)
- Encrypted credential handling
- Secure attendance edit window
- Audit logging for administrative actions

---

## Technology Stack

| Category | Technologies |
|----------|--------------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | SQLite (Better-SQLite3) |
| Real-Time Communication | Socket.io |
| Authentication | WebAuthn, JWT |
| Security | BcryptJS |
| UI Components | Lucide React |

---

## System Architecture

```text
Client (React)
       │
       ▼
Express API Server
       │
 ┌───────────────┐
 │ Authentication│
 │ Geofencing    │
 │ QR Validation │
 │ Attendance    │
 └───────────────┘
       │
       ▼
SQLite Database
```

---

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd smart-attendance-guard-erp
```

### 2. Install Dependencies

```bash
npm install

cd client
npm install

cd ../server
npm install
```

### 3. Initialize Database

```bash
cd server
node seed_sqlite.js
```

### 4. Run the Application

```bash
npm run dev
```

---

## Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | admin1 | admin123 |
| Teacher | teacher.cse.1 | teacher123 |
| Student | student.cse.1 | student123 |

---

## Project Modules

### Admin Module
- Timetable management
- Attendance audit controls
- Branch-wise monitoring
- Class cancellation management
- Analytics dashboard

### Faculty Module
- Attendance session control
- Real-time attendance monitoring
- Attendance modification window
- Student attendance analytics

### Student Module
- Secure attendance marking
- Attendance history tracking
- Subject-wise attendance percentage
- Timetable access

---

## Security Features

- Hardware-backed authentication
- Asymmetric cryptographic verification
- Dynamic session validation
- Secure QR token rotation
- Role-based access restrictions
- Protected API endpoints

---

## Future Enhancements

- AI-powered face recognition
- Mobile application support
- Cloud deployment support
- Push notification system
- Advanced predictive analytics
- Multi-campus support

---

## Folder Structure

```text
smart-attendance-guard-erp/
│
├── client/        # Frontend application
├── server/        # Backend services
├── database/      # SQLite database files
├── public/        # Static assets
├── docs/          # Project documentation
└── README.md
```

---

## Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Push to your branch
5. Create a Pull Request

---

## License

This project is licensed under the MIT License.

---

## Author
### Developed by:
- Mallidi Sscvv Ramakrishna Reddy
- M Samruth Reddy
- M Arun Sai
- M Hema Kishore

Developed as a secure and scalable academic attendance management solution focused on integrity, automation, and institutional efficiency.
