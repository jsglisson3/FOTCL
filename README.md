# Friends of The Colony Public Library website

A volunteer-built redesign of fotcpl.org. Plain HTML, CSS and a little JavaScript, hosted free on Cloudflare Pages (the code lives in a private GitHub repository).

## Files

| File | What it is |
| --- | --- |
| `index.html` | Home page |
| `about.html`, `join.html`, `newsletters.html`, `gallery.html`, `contact.html`, `privacy.html`, `accessibility.html` | The other pages |
| `404.html` | "Page not found" page. It also sends old fotcpl.org addresses to the new pages |
| `styleguide.html` | Colors, type, buttons and writing rules for anyone editing the site. Not in the menu, and hidden from search engines |
| `style.css` | All the styling. Brand colors are at the top in `:root`, followed by a table of contents |
| `script.js` | Phone menu, header shadow, gallery viewer, video players, copy buttons, membership tabs, the library's "Open now" notes and the Business Friends logos |
| `analytics.js` | Google Analytics 4, switched off until launch day (see the launch checklist). Nothing loads from Google while its Measurement ID is empty |
| `sponsors.js` | The list of Business Friends. The home, About and Join pages all show their logos from this one list |
| `site-notes.js`, `site-notes-app.js`, `portal/` | The Client Portal, Stray Wolf's private page for the Friends at `/portal/`: their website's numbers, the library hours (which they can change themselves, holidays included), messages from the contact form, change requests with photos, and Edit mode, where they tap any part of the website and say what they'd like changed. Visitors never see any of it. `site-notes.js` is only the hidden way in and stays small; it loads `site-notes-app.js` when the portal is opened. Holding the Friends logo (header or footer), the moon or the "Powered by Stray Wolf" wolf in the footer for a little over a second opens it (`notes/` just forwards there, the first address it had). These files are the same on every Stray Wolf client site: copy new versions over, never edit them here |
| `info.js`, `info-editor.js`, `info-editor.css` | Library hours and holiday closings saved in Stray Wolf Admin or the portal, shown on the Contact page and in the "Open now" notes (`info.js`), and the portal's hours editor (the other two). Same on every client site |
| `version.json` | The site's version and its latest changes, newest first. The Stray Wolf admin reads it from the live site. Add a line with every change; it is public, so keep the notes to what a visitor could see |
| `images/` | Logo, smiling book drawing, tab and home-screen icons, and the share image |
| `images/photo-originals/` | The full-size photos (the gallery viewer shows these) |
| `images/photos/` | Smaller copies of each photo, 400, 800 and 1200 pixels wide, so phones download only what they need |
| `images/partners/` | Partner and business logos |
| `files/` | The bylaws PDF |
| `fonts/` | Public Sans (text) and Literata (headings), hosted with the site. Both are free under the SIL Open Font License (license files included) |
| `sitemap.xml`, `robots.txt` | Help search engines find the pages once the site is live |
| `ROADMAP.md` | Everything left to improve, in chunks |
| `.github/workflows/checks.yml`, `tools/check-site.mjs` | The automatic checks (see below) |
| `package.json`, `package-lock.json`, `.htmlvalidate.json` | The checking tools and their settings |
| `tools/get-photos.ps1` | One-time script that copied the photos, logos and bylaws from the old GoDaddy site. Already run; kept as a record of where they came from |
| `_headers` | Security settings Cloudflare Pages sends with every page, and keeps the `.pages.dev` preview address out of search results |
| `.nojekyll` | Left from GitHub Pages hosting; harmless |
| `.gitignore` | Keeps the `node_modules` tools folder off GitHub |

## Automatic checks

Every time you Commit and Sync, GitHub tests every page: links, HTML errors, JavaScript errors, sideways scrolling on phones, and accessibility (WCAG 2.2 AA). It also checks `sponsors.js` for typos and missing logos, and says which line to fix.

- **See the results** on the repository's **Actions** tab. A green check means everything passed. A red X means something needs fixing; click it to see what. GitHub also emails you when a check fails.
- **Run them yourself (optional):** install Node.js, then in the VS Code terminal run `npm install` once, and `npm run check` whenever you like.

## Keeping it up to date

- **Library hours and holiday closings** come from the Business info saved in Stray Wolf Admin, so the Contact page, the "Open now" notes and the holiday list update without a code change. The typed backup copy is the hours list on `contact.html` plus `LIBRARY_HOURS` in `script.js`; if the regular hours change, change both (the automatic checks fail if they don't match).
- **A new newsletter:** add it at the top of the list on `newsletters.html` and update the "Current Edition" card there. On the home page, update the edition name and the "Read the Latest Edition" link, then add it at the top of "Recent Editions" (move the "Latest" tag to it) and remove the oldest line there, so the list stays at three.
- **A new Business Friend:** open `sponsors.js` and follow the three steps at the top. Add a business's `level` (like `"Patron"`) and Partners and Patrons get bigger spots up front. The logos show in a new random order on every visit, and the home page row starts scrolling by itself once there are more logos than fit on one line.
- **A new photo:** save it about 1600 pixels wide in `images/photo-originals/`, then save 400, 800 and 1200-pixel-wide copies in `images/photos/`, named like the others (the free Squoosh.app can resize them). Save a WebP copy of each one too, with the same name ending in `.webp` (Squoosh does that as well); browsers that can use WebP download that smaller copy. Copy an existing `<picture>` block and change the names. Give it a short description in its `alt` text.
- **The menu and footer** are repeated on every page. To change them everywhere at once, use VS Code's Replace in Files (Ctrl+Shift+H). The automatic checks fail if one page's menu or footer ends up different from the others.
- **Colors, type and writing rules** are on `styleguide.html`.

## Launch checklist (only after the board approves)

1. **Remove the draft banner.** Delete the `<aside class="draft-banner">` block from every page.
2. **Let search engines in.** Delete `<meta name="robots" content="noindex, nofollow">` from every page except `styleguide.html`, which stays hidden.
3. **Confirm the details.** Prices, emails, the phone number, and the Privacy and Accessibility page wording.
4. **Connect the domain.** In Cloudflare: Workers & Pages → the `fotcl` project → Custom domains → Set up a custom domain → `fotcpl.org`, then the same for `www.fotcpl.org`. Cloudflare shows the DNS records to add (easiest if fotcpl.org's DNS moves to a free Cloudflare account; GoDaddy can keep the domain registration and email).
5. **Check the secure address.** Once the site loads at https://fotcpl.org, change the client's website address in Stray Wolf Admin to `https://fotcpl.org` so the contact form and site check follow it.
6. **Tell Google.** Add the site in Google Search Console and submit `https://fotcpl.org/sitemap.xml`.
7. **Turn on Google Analytics.** In Google Analytics, make a GA4 property with a web data stream for `https://fotcpl.org` and copy its Measurement ID (it starts with `G-`). Paste it between the quotes on the `GA_MEASUREMENT_ID` line in `analytics.js`. Then, in `privacy.html`, replace the "doesn't use cookies, analytics" paragraph with the Google Analytics wording saved in the LAUNCH DAY comments right below it, and add the "Visit counts" line from the other LAUNCH DAY comment. Do both in the same commit, so the Privacy page is never wrong. Phone taps, email taps and Donorbox join taps show up in GA4 as `phone_call_click`, `email_click` and `generate_lead`.
8. **Test the old links.** `404.html` already sends old addresses like `/what-we-do` and `/become-a-friend-%2F-renew` to the new pages. Try a few once the site is live. Then change the links in `404.html` to start with `/` (like `/style.css`), so the page keeps its look at any address.
9. **Cancel the GoDaddy website plan last,** once the new site works at fotcpl.org. Nothing on the new site loads from GoDaddy anymore. If the domain name or the fotcpl.org email addresses are also with GoDaddy, keep those; only the website plan goes.

## Keeping the accounts safe

The site itself has no passwords or databases. Its one form, on the Contact page, goes through Stray Wolf's service (SW Core at https://straywolftech.com/core, or its backup address https://site-notes.jsglisson.workers.dev when that can't be reached), which blocks robots and limits how often it can be used. So the real risks are the accounts around it.

- **Turn on two-step sign-in** (2FA) for GitHub, Cloudflare, Donorbox, Google Drive, GoDaddy (domain and email), Facebook and Instagram.
- **Have a second person with access** to each account, chosen by the board, so the Friends never get locked out if one volunteer steps away.
- **Email spoofing:** fotcpl.org's email protection (DMARC) is set to watch only (`p=none`), so scammers can still send email that looks like it's from fotcpl.org. Whoever manages the domain can change it to `p=quarantine` once they've checked the reports.

## Checked so far

- Accessibility: the axe-core checker (WCAG 2.2 A and AA plus best practices) passes on every page at laptop and phone sizes. Keyboard navigation, zoom and text spacing tested.
- Lighthouse: accessibility 100 on every page; speed 94 to 96 with the real photos. (The search score stays low on purpose until launch, because of the noindex tag.)
- Works at phone, tablet and desktop widths (tested from 320 to 1440 pixels).
- All internal links, page anchors and images checked, now automatically on every push.
