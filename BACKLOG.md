# Backlog

Audited on 31 December 2026 against the V2.0 specification (sections 1 to 8; the copy received ends there) and the addendum.
A line moves to Done only when it is tested. "Blocked" names what is missing, and who can provide it.

## Done

| Area | What |
| --- | --- |
| Preservation | `legacy/v1.0.0` branch, verified identical to `main` |
| Search | Text in any script, month, days, budget, region, type, sorting, pages, suggestions, recent and saved searches, compare up to three places, 66 attractions |
| Destinations | 22 guides with months, costs, outline, transport; editable by staff |
| Packages | Drafts, publishing, day plans, inclusions; filters by kind, price and length |
| Enquiries and quotes | Reference, status, written quote with an end date, one-time answer by the customer, no change after acceptance |
| Trips | Draft from plain words with its assumptions stated, day editor, costs against budget, print, changes suggested by JaskAi and accepted by the customer |
| Accounts | Sign-in, two-step sign-in, name, password, travellers, saved places, data download, deletion |
| Email | Address confirmation, password reset, enquiry and quote messages. Built and tested; needs a mailbox to switch on |
| Owner and staff | One protected owner, administrators with separate permissions, activity log |
| JaskAi | Greeting, voice and text, page awareness, facts from this site only, control centre, limits, history |
| Mobile | Bottom navigation, sheets, no accessibility violations found by axe-core on the pages checked |
| Design 3.0 | Photo-first pages, floating search panel with five tabs, floating dock, voice stage for JaskAi, dark control room with daily charts from real records |
| Flights and stays | Requests answered by a person with a written quote. No fares are shown |
| Motion | Home slideshow, full-screen photos with pinch, double-tap and drag to close, photos that grow into the next page, left and right page movement, JaskAi's easing throughout, off for people who prefer less motion |
| Security | Same-site checks, rate limits, content security policy, encrypted authenticator secrets |

## Blocked

| What | Missing | Who |
| --- | --- | --- |
| All email | `SMTP_URL` | Owner, a mailbox app password |
| Live flight fares | Account and test key with a flight supplier | Owner |
| Hotels, transport, activities with live prices | Supplier accounts | Owner |
| Payments, refunds, invoices | Payment provider account, business and tax details | Owner |
| Photos for 18 destinations | Licensed images | Owner |
| Merge to `main` | `v1.0.0-legacy` tag on GitHub | Owner, one git command |
| Speed on real phones | Visits from real devices, then Admin, Health | Owner and testers |
| Rest of the specification | The file ends in section 8 | Owner |

## Next, nothing missing

1. Destination text in Hindi, Tamil and Telugu, then a review by someone who speaks each
2. Talking over JaskAi to interrupt it (now: tap to interrupt)
3. Promotions and supplier records, once there is something to sell through them

## Known limits

- Destination facts and costs are editorial and not yet reviewed by the owner.
- `script-src` allows inline scripts, which the framework needs without per-request nonces.
- Lab speeds come from Chrome with a slowed processor. Admin, Health shows what visitors' own screens report, frame rate included; 90 frames a second counts as proven only there.
