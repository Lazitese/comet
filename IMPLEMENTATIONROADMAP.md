# Implementation Roadmap

## Project Goal

Build the High-Integrity Group Meeting & Attendance Management Platform incrementally.

Do not attempt to build all features simultaneously.

Each phase must produce a working and testable system.

---

# PHASE 0 — Foundation

## Goal

Create the technical foundation.

### Tasks

* Initialize monorepo or project structure
* Configure TypeScript
* Configure backend
* Configure authentication
* Configure database
* Configure role-based access control
* Configure environment variables
* Configure logging
* Configure error monitoring

### Deliverable

Users can authenticate and access the system according to their role.

---

# PHASE 1 — Admin Organization Management

## Build

### Members

* Create member
* Edit member
* Suspend member
* Reactivate member
* Operationally remove member

### Groups

* Create group
* Edit group
* Activate/deactivate group
* Archive group

### Assignments

* Assign member to group
* Move member
* Temporary assignment
* Assignment history

### Leaders

* Assign leader
* Replace leader
* Leadership history

### Deliverable

Admin can fully construct and manage the establishment's groups and membership.

---

# PHASE 2 — Meeting Scheduling Engine

## Build

### Schedule Creation

Support:

* One-time schedules
* Weekly schedules
* Monthly schedules
* Custom recurring schedules

### Occurrence Generation

Automatically generate expected meetings.

### Meeting States

Implement:

```text
UPCOMING
DUE
OVERDUE
UNRECORDED
ACTIVE
COMPLETED
MISSED
CANCELLED
FLAGGED
```

### Deliverable

The system knows when every group is expected to meet.

---

# PHASE 3 — Leader Meeting Workflow

## Build

Leader dashboard:

```text
My Group
Upcoming Meeting
Start Meeting
Extra Meeting
Attendance
Meeting Summary
```

### Scheduled Meeting

Leader:

1. Selects expected meeting
2. Starts meeting
3. Confirms location
4. Activates attendance
5. Completes meeting

### Extra Meeting

Leader:

1. Creates extra meeting
2. Provides title
3. Provides agenda
4. Sets location
5. Starts meeting

### Deliverable

Leaders can operate real meetings.

---

# PHASE 4 — Smartphone Attendance

## Build

### Check-In

```text
Dynamic QR
+
GPS
+
Server Validation
```

### Check-Out

```text
Dynamic QR
+
GPS
+
Server Validation
```

### QR Requirements

QR tokens must:

* Be short-lived
* Be server validated
* Expire automatically
* Not be reusable
* Be associated with the active meeting

### Deliverable

Smartphone members can independently verify attendance.

---

# PHASE 5 — Assisted Face Verification

## Build

### Enrollment

* Capture identity reference
* Capture face enrollment
* Validate enrollment quality

### Verification

Leader:

1. Selects member
2. Opens verification camera
3. Member appears in camera
4. Liveness verification runs
5. Face comparison runs
6. Attendance is recorded

### Security

Record:

* Verification timestamp
* Leader device
* Meeting
* Success/failure
* Confidence/risk metadata

### Deliverable

Members without smartphones can be verified without relying solely on paper or signatures.

---

# PHASE 6 — Meeting Completion

## Build

Leader must provide:

* Summary
* Decisions
* Action items

Then:

```text
Activate Checkout
```

Members complete attendance.

The meeting becomes:

```text
COMPLETED
```

---

# PHASE 7 — Admin Monitoring Dashboard

## Build

### Overview

* Required meetings
* Completed meetings
* Unrecorded meetings
* Overdue meetings
* Overall compliance

### Group Compliance

```text
Required
Completed
Unrecorded
Attendance %
```

### Member Analytics

* Attendance percentage
* Missed meetings
* Incomplete attendance
* Verification failures

### Live Activity

Show important system events in chronological order.

---

# PHASE 8 — Reporting

## Build

### Meeting Report

Include:

* Meeting information
* Group
* Leader
* Agenda
* Summary
* Decisions
* Action items
* Attendance
* Check-in timestamps
* Check-out timestamps
* Verification methods

### Export

Generate PDF.

---

# PHASE 9 — Audit and Integrity

## Build

Append-only audit events.

Sensitive actions require:

* Actor
* Timestamp
* Previous value
* New value
* Reason

Audit:

* Member movement
* Suspension
* Group changes
* Leader replacement
* Meeting changes
* Schedule changes

---

# PHASE 10 — Notifications

## Leader Notifications

* Upcoming meeting reminder
* Meeting due
* Meeting not recorded
* Meeting summary incomplete

## Admin Alerts

Focus on:

* Overdue meetings
* Repeated inactivity
* Verification failures
* Very low attendance
* Incomplete meetings

Do not spam administrators with normal events.

---

# DEVELOPMENT RULES

## Rule 1

Do not build biometric verification before the core meeting lifecycle works.

## Rule 2

Expected meeting occurrences are mandatory.

A schedule without occurrences is insufficient.

## Rule 3

Never overwrite historical assignments.

Use effective dates.

## Rule 4

Never hard-delete important historical entities.

Use operational statuses.

## Rule 5

Attendance must support multiple verification methods.

## Rule 6

Every sensitive administrative change must create an audit event.

## Rule 7

Completed meetings should be treated as historical records.

Do not casually allow editing.

---

# Recommended Build Order

```text
Foundation
    ↓
Members + Groups
    ↓
Assignments + Leaders
    ↓
Schedules
    ↓
Expected Meeting Engine
    ↓
Leader Workflow
    ↓
QR Attendance
    ↓
Checkout
    ↓
Admin Analytics
    ↓
Reporting
    ↓
Face + Liveness
    ↓
Advanced Security
```

The system must remain usable and testable after every phase.
