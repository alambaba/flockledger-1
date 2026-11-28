# FlockLedger (Web)

FlockLedger is a bilingual (**Sindhi RTL** & **English LTR**) sheep farming ledger, livestock inventory, shepherd advance/salary, medical expense, loan, monthly budget, and A4 report web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, and **Firebase (Authentication + Cloud Firestore)**.

## Features
- **Bilingual & Dual-Theme**: Instant Sindhi (`sd`, RTL) and English (`en`, LTR) switching plus Light and Dark pastoral themes.
- **Google Cloud Sync + Offline Mode**: Sign in with Google to sync farms, ledger entries, and report comments to Firestore in real time, or run offline with browser `localStorage` and automatic bidirectional merge upon sign-in.
- **Role-Based PIN Security**: Separate **Admin** (full access & approvals) and **Caretaker** (expense, medicine, livestock buy/sell, and shepherd salary submissions for approval, plus report correction comments) PINs hashed with Web Crypto SHA-256.
- **Financial & Flock Accounting**: Real-time cash balance, opening/current flock count, average purchase cost per sheep, inventory valuation, and accrual balance sheet (`Assets = Liabilities + Owner's Equity`).
- **Monthly Budgets & Alerts**: Feed and Medicine & Vet spending caps with customizable warning thresholds.
- **Reports & A4 Print**: Monthly, Yearly, Category, and Custom date filters with running cash balance, A4 print stylesheet, CSV export, and entry-linked correction comments.
- **Sheep Counter & Photo Marker**: Live flock tally vs book count comparison with interactive photo click-to-mark sheep counters and timestamped `.txt` report downloads.
- **Backups**: Auto-backup counter every 5 approved entries, full v2 `.json` backup export/restore, CSV export, Google Apps Script webhook sync, and Sia Storage (`renterd`) upload support.

## Development
```bash
npm install
npm run dev
```
The Vite development server runs on `http://0.0.0.0:3000`.
