# Ledger (Next.js)
Simple Xero-style accounting in TypeScript: invoices, bills, bank import and reconciliation, P&L and GST summary.

    npm install
    npm run dev      # http://localhost:3000

Data is stored in the browser (localStorage). Assumes AUD, 10% GST, July–June financial year.
Export a CSV from the Reports page to back up. Swap the load/save effects in `lib/ledger.js` for an API or database to go multi-device.

## UI
Styled with Tailwind CSS v4 and shadcn/ui (new-york style). Components live in `components/ui` and the theme tokens in `app/globals.css`; `components.json` is set up so you can add more with `npx shadcn@latest add <component>`. Dark mode follows the system setting.
