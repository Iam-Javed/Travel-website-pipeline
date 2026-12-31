# Let's Travel

Find where to go by month, trip length and budget, then send an enquiry for a quote.

Version 2 is in development. The original website is kept, unchanged, on the `legacy/v1.0.0` branch.

## Run it on your computer

Needs Node 22. No database to install: an embedded PostgreSQL is used and stored in `.data/`.

```
npm ci
npm run dev
```

Set `APP_SECRET`, `OWNER_EMAIL` and `APP_ORIGIN` (see `.env.example`) to use the admin area.

## The platform owner

1. `npm run owner -- invite` prints a one-time link, valid for 24 hours. Send it to the owner's mailbox.
2. The owner registers with that email, sets up two-step sign-in, and opens the link.

All three are needed: the account, the mailed link and the authenticator. It works once. The database itself refuses to demote or delete the owner.
Other administrators are added by the owner under Admin, Team, each with only the areas they need.

Lost phone and recovery codes: `npm run owner -- reset-second-step`. It ends every session, and the owner sets up two-step sign-in again.

## Works today

- Destination search with month, days, budget, region, type, sorting and pages
- Destination pages with best months, outline and cost estimate
- Packages, managed in the admin area, with draft and published states
- Enquiries, written quotes and the customer's answer
- Trip planner that drafts from plain words, with costs against a budget
- Accounts with two-step sign-in, travellers, data download and deletion
- Owner and administrators with separate permissions, two-step sign-in, and an activity log
- JaskAi: greets after sign-in, talks and listens where the browser allows, answers from this site's own data, and has its own settings page
- Speed measured on real visits, under Admin, Health

What is done, blocked and next is kept in [BACKLOG.md](BACKLOG.md).

There are no flight, hotel or payment screens until real suppliers are connected.

## JaskAi

JaskAi is an outside service. `JASKAI_TOKEN` can only exchange text with it. This site looks up the facts a customer may see and sends those; JaskAi has no access to the database and can't change anything here.

## Checks

`npm run typecheck`, `npm run build`, then `npm test` (uses the built site).

## Release

`feature/*` → `develop` → `release/*` → `main`. A tag such as `v2.0.0` publishes a Docker image.
Deploying is a manual run of the Release workflow. 
The live site runs on Vercel (`vercel.json`): each build applies new migrations first, and stops if there is no database.
Settings are listed in `.env.example`.

Destination facts and cost ranges in `content/` are editorial and should be reviewed before launch.

## Pictures and letters made by scripts

- `npm run scenes` draws `public/scenes` for places that have no photo yet.
- `python3 scripts/name-fonts.py` cuts the script fonts down to the letters in `content/destinations.json`. Run it after changing a place name.
