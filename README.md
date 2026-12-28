# Rokter Badhon Ghatail (রক্তের বাঁধন ঘাটাইল)

A React, TypeScript, Vite, and Tailwind CSS web application rewritten from the Flutter repository **Rokter Badhon Ghatail** (`Istiak00Sabit/rokter_badhon`).

It provides a Bangla-first (with English switch) community blood-donor management portal for **Ghatail, Tangail**, preserving the core features, role-based access rules, Ghatail union/municipality & village/mahalla dataset, and the official 51-member 2025–2027 committee roster.

## Features

- **Localization**: Bangla (`bn`) by default with an instant English (`en`) toggle across navigation, labels, blood groups, roles, positions, dates, and counts.
- **Role-Based Access Control**: Supports `developer_admin`, `leader`, `executive`, `committee`, and `member` permission scopes across screens and actions.
- **Donor Directory & Submissions**: Search/filter active donors by blood group, name, or normalized Bangladeshi phone number (supports Bengali digits `০-৯`), submit new donors to the approval queue, edit donor records (authorized roles), and approve/reject pending submissions with duplicate-phone checks and audit logging.
- **Emergency Blood Requests**: View active blood requests, post new requests, and review fulfilled/cancelled history (authorized roles).
- **Committee & Past Terms**: Official 51-member 2025–2027 executive roster (`src/data/committee_2025_2027.json`) and archived 2023–2025 committee view with gallery.
- **Member Directory & Ranklist**: Searchable public directory and top-donor ranking.
- **Events & Notices**: Published notices and active events with image galleries, plus hidden/draft/archived review sections for `developer_admin` and `leader`.
- **Donation History & Audit Log**: Role-guarded monthly donation history and immutable audit records for administrative actions.
- **Registration & Profile**: Self-registration form with cascading Ghatail unions/municipalities and villages/mahallas (`src/data/ghatail_locations.json`), application status lookup, pending review queue (click-to-copy UID), and editable profile synced with the directory.

## Local Persistence & Auth Note

This web rewrite runs completely client-side without connecting to live Firebase Authentication or Firestore. Application state, submissions, requests, profile updates, and audit logs are persisted in browser `localStorage` (`rokter_badhon_state_v1`), seeded with the bundled JSON datasets and five preview role accounts accessible directly from the sign-in screen.

The original Firestore security rules (`firestore.rules`), indexes (`firestore.indexes.json`), rule tests (`rules-tests/`), and operator scripts (`tools/`, `admin_script/`) are kept in the repository for reference.

## Development

```bash
npm install
npm run dev      # Starts Vite dev server on port 3000
npm run build    # Builds production bundle into dist/
npm run lint     # Type-checks with tsc --noEmit
npm run test:rules
```
