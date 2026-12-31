# Let's Travel

Find where to go by month, trip length and budget, then send an enquiry for a quote.

Version 2 is in development. The original website is kept, unchanged, on the `legacy/v1.0.0` branch.

## Run it on your computer

Needs Node 22. No database to install: an embedded PostgreSQL is used and stored in `.data/`.

```
npm ci
npm run dev
```

To open the admin area, register on the site, stop the server, then run
`npm run admin:grant -- you@example.com` and start it again.

## Works today

- Destination search with month, days, budget, region, type, sorting and pages
- Destination pages with best months, outline and cost estimate
- Packages, managed in the admin area, with draft and published states
- Enquiries stored with a reference and tracked by status
- Accounts, saved places, enquiry history
- Admin area with an activity log

## Not built yet

| Version | Planned |
| --- | --- |
| 2.1 | Flights and stays through a real supplier API, bookings |
| 2.2 | JaskAi trip planner, through its own scoped API key |
| 2.3 | Payments, invoices, email verification and password reset |
| 2.4 | Wider admin tools |

There are no flight, hotel or payment screens until real suppliers are connected.

## Checks

`npm run typecheck`, `npm run build`, then `npm test` (uses the built site).

## Release

`feature/*` → `develop` → `release/*` → `main`. A tag such as `v2.0.0` publishes a Docker image.
Deploying is a manual run of the Release workflow. 
The live site runs on Vercel (`vercel.json`): each build applies new migrations first, and stops if there is no database.
Settings are listed in `.env.example`.

Destination facts and cost ranges in `content/` are editorial and should be reviewed before launch.
