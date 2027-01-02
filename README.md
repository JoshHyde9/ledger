# Ledger

**Ledger** is a self-hosted bookkeeping and invoicing application built
with Australian sole traders in mind. It brings sales, purchases, GST
tracking and business reporting together in one place, with an emphasis
on a clean, responsive interface and straightforward record keeping.

> Ledger is an independent project, not an official accounting or tax
> service. Always verify figures and obligations with the ATO or a
> qualified tax professional.

## Features

### Sales & invoicing

- Create and manage sales invoices, including tax invoices.
- Add customer details, optional business details and ABN, invoice
  dates, and itemised line items.
- Calculate line amounts, GST and invoice totals in AUD.
- Edit invoices and track their status.
- Generate invoice PDFs.
- Email invoices to customers.

### Purchases & expenses

- Record business purchases and expenses.
- Categorise purchases for clearer reporting.
- Record purchase and due dates, supplier details and totals.
- Account for the Australian 10% GST component of purchases.
- Attach and retain receipts and other supporting documents.
- View purchases in a responsive, card-based interface.

### GST & BAS

- Configure whether the business is registered for GST.
- Track GST on sales and purchases.
- Calculate GST-inclusive and GST-exclusive amounts.
- View a GST summary and estimated GST position.
- Provide a BAS calculation view for GST-registered businesses.

### Tax Time

- View a dedicated Tax Time dashboard for a selected Australian financial year.
- Switch between available financial years.
- Review gross income, expenses, accounting profit and estimated taxable profit.
- View expense totals grouped by ATO tax categories.
- See tax-record readiness indicators, including missing categories and receipts.
- Track preparation progress with a persistent, financial-year-specific checklist.
- Mark checklist tasks complete and record notes against individual tasks.
- View GST collected and paid summaries when registered for GST.

### Dashboard & reporting

- View an at-a-glance business dashboard.
- Track financial-year profit, with GST treatment accounted for in
  purchase calculations.
- Review profit and loss and expense reports.
- See tax and superannuation set-aside estimates.

### Data & record keeping

- Import settings and supported data.
- Import CSV banking data and reconcile transactions.
- Export business records and supporting evidence in a ZIP archive.
- Include a README and SHA-256 manifest with exported records to help
  verify the archive contents.

### Interface & configuration

- Responsive layouts for desktop and mobile.
- Dark-mode interface.
- Business settings for details and tax-related configuration.
- Built with reusable UI components.

## Technology

- [Next.js](https://nextjs.org/) (App Router)
- [TypeScript](https://www.typescriptlang.org/)
- [Bun](https://bun.sh/)
- [Tailwind CSS](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [PostgreSQL](https://www.postgresql.org/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [Docker](https://www.docker.com/)
- [Resend](https://resend.com/) for production email delivery

## Development

### Prerequisites

- [Bun](https://bun.sh/) installed
- [Docker](https://www.docker.com/) and Docker Compose
- A PostgreSQL database (or use the provided Compose setup)

### Install dependencies

```bash
bun install
```

### Environment configuration

Configure the environment files used by your chosen workflow:

- `.env.dev` for the development Docker Compose setup
- `.env` for the production Docker Compose setup

Set the database connection and the required application/email
environment variables. Development email is intended to use Mailpit;
production email uses Resend. Keep secrets out of version control.

### Run with Docker

Start the development environment:

```bash
bun run dev:docker
```

Start the production environment:

```bash
bun run start:docker
```

Check `package.json` and the Compose files for the exact scripts and
available commands in your checkout.

### Run locally

```bash
bun run dev
```

## Roadmap

The following are potential future enhancements and should not be
considered available features unless implemented in your checkout:

- Quotes and quote-to-invoice conversion
- Customer statements and payment recording
- Cash-flow forecasting
- More complete BAS workflows and lodgement preparation
- Owner contributions and drawings
- Asset register and depreciation
- Home-office expense calculations
- PAYG instalment tracking
- Audit history
- Receipt OCR and automatic bank feeds
- Projects, time tracking and budgets

Payroll, inventory management, multi-currency accounting and
multi-entity consolidation are outside the current focus.

## Project status

Ledger is an actively developed personal project. Features and workflows
may change as development continues.
