# Report Focus News

A fast, modern news site with a built-in newsroom. Readers get an ABC News–style homepage, section fronts and article pages. Journalists and editors sign in to write, review and publish stories.

## What's inside

**Public site**

- Homepage: "Full coverage" topic chips, a headline stack, the lead story with a Report Focus Live strip, numbered Top Stories, a Trending videos band, section blocks and an Analysis & Opinion band
- Red breaking-news banner on every reader page (shows for 24 hours after an editor flags a story). Open pages check for a new one every minute, and readers can hide it
- Live updates: a live story gets a "Latest updates" box on the article and a full timeline at `/live/<slug>` with pinned posts and a "new updates" button; `/live` opens the current live story
- Video: video stories get a player page with Up next and autoplay; `/video` is the video hub
- Section pages (lead, river, most read, section newsletter), author pages, topic pages, a "Latest news" timeline, search that matches every word you type, with type tabs, sort, highlighting and pages, and a 404 page with search
- Article pages with breadcrumb, byline, share buttons, reading progress, "What to know" boxes, pull quotes, tags, author box, most read and more from the section
- Newsletters at `/newsletters`: The Morning Focus, breaking-news alerts and one per section. Readers confirm by email before they get anything, and every email has a one-click unsubscribe
- Standing pages linked from the footer (about, contact, standards, privacy and so on) live in `src/lib/site.ts`
- Pictures are resized and served as AVIF or WebP at the size each screen needs, and load only as they scroll into view
- Visitor stats with Plausible or Umami (no cookies): set `PLAUSIBLE_DOMAIN` or `UMAMI_WEBSITE_ID`. Reader pages only; the newsroom is never counted
- SEO built in: NewsArticle structured data, Open Graph and Twitter cards, canonical URLs, `sitemap.xml`, `news-sitemap.xml`, `robots.txt`, an RSS feed at `/feed.xml`, and `/llms.txt` and `/llms-full.txt` for AI assistants
- `npm run sections:review` lists stories that may be filed in the wrong section (writes `reports/section-review.csv`, changes nothing)
- Mobile-first layout, keyboard and screen-reader friendly, and respects reduced motion

**Newsroom (`/newsroom`)**

| Role | Can do |
| --- | --- |
| Writer | Write drafts, upload images, submit stories for review, edit their own story until it's published. Writers can't publish: an editor approves every story first |
| Editor | Everything above, plus edit any story, publish, schedule, unpublish, return a story to the writer with a note, archive, flag **Breaking** or **Top story**, manage sections |
| Admin | Everything above, plus add staff, change roles, deactivate people and make password reset links |

- Story editor with a "Ready to publish" checklist, headline counter, story type (news, analysis, opinion, explainer, live updates, video), lead image with required credit and alt text, tags, homepage placement, scheduling, and a search and social preview
- Markdown body with a formatting toolbar, live preview, word count, Ctrl/⌘+S to save and a warning before leaving with unsaved changes. Start a quote with `> **What to know**` to make a key-points box, and end a quote with `> — Name` to attribute it
- Live stories get a panel under the editor to post, pin and delete timeline updates
- Workflow: Draft → In review → Published (or Scheduled, if the publish time is in the future) → Archived
- Staff sign-in links: an admin adds someone on the Staff page and gets a link to send them. They choose their own password with it, so nobody else ever knows it. The same page makes a reset link for anyone who forgets their password. Links work once and last 7 days
- Image library with uploads (JPEG, PNG, WebP, GIF, AVIF up to 8 MB)
- Confidential tips from `/tips`. The message is encrypted with `TIPS_ENCRYPTION_KEY` before it is stored. Editors and admins read it under **Newsroom → Tips**. Writers cannot. The alert email says a tip is waiting and does not include the message. Generate a key with `openssl rand -base64 32`. Without a valid key, the form refuses the tip instead of storing it in plain text
- Newsletters page for editors: readers per newsletter, a "send today's edition" button and a log of every send. Admins can download the reader list as CSV
- Dashboard with the breaking banner switch, an "email this alert" button for breaking-news subscribers, stats, a story table with status tabs and a breaking switch on each published story, what's scheduled next and recent activity

## Tech stack

- [Next.js 15](https://nextjs.org) (App Router, React Server Components, Server Actions) and TypeScript
- Tailwind CSS 4
- [Drizzle ORM](https://orm.drizzle.team) on SQLite, through the [libSQL](https://github.com/tursodatabase/libsql) client. The database is one file.
- Password login with bcrypt and database-backed sessions in an http-only cookie

## Getting started

```bash
npm install
cp .env.example .env
npm run setup      # creates the database and loads sample content
npm run dev
```

Open http://localhost:3000 for the site and http://localhost:3000/login for the newsroom.

The seed creates these accounts, all with the password `newsroom-demo-2026` (set `SEED_PASSWORD` to choose another):

| Role | Email |
| --- | --- |
| Admin | admin@reportfocus.news |
| Editor | editor@reportfocus.news |
| Writer | daniel@reportfocus.news, grace@reportfocus.news, marcus@reportfocus.news |

**The sample stories are fictional placeholders.** Remove them, and change every password, before launch. `npm run db:seed -- --force` wipes and reseeds the database.

### Your own admin account

Create your admin account from the terminal. It asks for the password, so it's never typed into a file:

```bash
npm run admin:create -- --name "Your Name" --email you@example.com --replace-demo
```

`--replace-demo` moves the demo admin's stories to you and deletes `admin@reportfocus.news`. Leave it off to keep the demo account. Running the command again for the same email sets a new password. Add everyone else from the Staff page in the newsroom.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run db:generate` | Create a migration after editing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Load sample staff, sections and stories into an empty database |
| `npm run admin:create` | Create your own admin account (see above) |
| `npm run db:backup` | Save the whole database to `backups/*.sql` (and to `BACKUP_S3_BUCKET` when set) |
| `npm run uploads:move` | Copy images from `UPLOAD_DIR` to the S3/R2 bucket and point stories at the copies |
| `npm run import:wordpress -- <file or URL>` | Import posts from a WordPress site (see below) |
| `npm run typecheck` / `npm run lint` | Checks |

## Email

### Following stories and topics

Readers can follow an individual article (including its live timeline), a topic from `/tag/<topic>`, or a section. No reader account is needed: each follow requires email confirmation and has its own unsubscribe link.

Story and topic follows send a weekday digest only when public coverage has changed since the reader confirmed or the previous digest was sent. Live timeline posts count as changes. Drafts and future stories are excluded, and gaps between scheduled runs (including weekends) are carried forward. Following a section uses its existing daily section newsletter.

The existing `POST /api/newsletter/send` scheduler also sends follow digests. Editors can see their reader counts and send them from **Newsroom → Newsletters**. Production delivery requires the email provider and scheduler described below; the default console provider logs messages locally. At most one digest per list is sent each day. Delivery uses the existing newsletter batch sender; a provider failure after a partially completed batch can cause duplicates on retry.

`npm test` includes the isolated in-memory database integration check (`tests/following.test.ts`). It uses console email, never the configured production database or email provider.

Newsletters and breaking-news alerts go through the provider named in `EMAIL_PROVIDER`:

- `console` (the default) writes each email to the server log. Use it locally, or until you pick a service. Confirmation links show up in the log.
- `resend` sends through [Resend](https://resend.com). Set `RESEND_API_KEY` and an `EMAIL_FROM` address on a domain you have verified with Resend.

Another service can be added in `src/lib/email.ts` with one function.

Each newsletter edition holds the five top stories of the past 24 hours. Editors can send one from **Newsroom → Newsletters**, or a scheduler can send them every weekday morning:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://your-site/api/newsletter/send
```

An edition goes out at most once a day, and an alert at most once per story, so retries are safe.

## WhatsApp briefing

The morning briefing and breaking alerts are also prepared for a WhatsApp channel. Each item is a headline, one sentence, and a link to the story. Readers join with one tap. The site does not collect phone numbers.

Set `WHATSAPP_CHANNEL_URL` to the channel invite (`https://whatsapp.com/channel/…`). Editors copy today’s post from **Newsroom → WhatsApp**, paste it into the channel, and mark it posted. The same morning edition, and the same breaking story, can be marked once. The weekday email schedule does not post to WhatsApp.

`npm test` includes the in-memory check of the post text and the once-only mark (`tests/whatsapp.test.ts`).

## Moving posts over from WordPress

`npm run import:wordpress` copies an old WordPress site's posts into the newsroom. It brings over headlines, text, the excerpt as the summary, categories (as sections), tags, authors, featured and inline images, publish dates and slugs. Old WordPress addresses such as `/2024/03/14/my-story/` and `/?p=123` keep working: they redirect to the new story page. Category pages such as `/category/politics/` redirect to the matching section. A category that was only ever a post's second or third category becomes a tag, not a section, so its old category page isn't redirected.

```bash
# From an export file: WordPress dashboard → Tools → Export → All content → Download Export File
npm run import:wordpress -- ~/Downloads/oldsite.WordPress.2026-10-30.xml --dry-run   # preview first
npm run import:wordpress -- ~/Downloads/oldsite.WordPress.2026-10-30.xml

# Or straight from the live site (published posts only)
npm run import:wordpress -- https://old-site.com
```

| Option | What it does |
| --- | --- |
| `--dry-run` | Show what would be imported, and how the first story will look, without changing anything |
| `--update` | Refresh stories that were already imported (they're skipped otherwise) |
| `--no-images` | Leave images on the old site instead of copying them (to the S3/R2 bucket when `S3_BUCKET` is set, otherwise `UPLOAD_DIR`) |
| `--image-delay=1000` | Milliseconds between image downloads. If the old host answers "too many requests", the importer waits and retries; rerun with `--update` to fetch any that still failed |
| `--author=<email>` | Credit every story to one existing staff account |
| `--section-map=news:us,sport:sports` | Put a WordPress category into an existing section (by slug) |
| `--default-section=<slug>` | Section for posts that are only "Uncategorized" (otherwise they go under `/news/…`) |
| `--include-pages` | Also import WordPress pages such as About |
| `--since=2025-01-01` | Only import posts published on or after this date |
| `--limit=<n>` | Only import the first n posts |

Good to know:

- Running it twice is safe. Posts are matched by their WordPress ID.
- Published and scheduled posts arrive published with their original dates; drafts arrive as drafts and "pending" posts as In review. Private and password-protected posts are left out.
- Categories that don't match an existing section become new sections, hidden from the menu until you switch them on.
- Writers are matched to staff by email or name. Anyone new gets a switched-off journalist account: an admin turns it on and sets a password before they can sign in.
- Galleries, contact forms and page-builder shortcodes can't be carried over and are dropped. Embedded videos become their link.
- Imported lead images have no photo credit, so the editor asks for one the next time someone edits that story.

## Deploying

The app needs a database and somewhere to keep uploaded images.

- **Database:** a SQLite file on a persistent disk (`DATABASE_URL=file:/path/to/site.db`), on a single server. Back it up nightly with `npm run db:backup`. A remote libSQL server (`libsql://...` plus `DATABASE_AUTH_TOKEN`) also works.
- **Images:** set the `S3_*` settings in `.env.example` to store uploads in Cloudflare R2 or S3. Most hosts wipe the server's own disk on each deploy, so `UPLOAD_DIR` is only for local work or a server with a persistent volume. Moving later? Run `npm run uploads:move` once.
- **Order:** run `npm run db:migrate && npm run build && npm start`. The build reads the database to prepare the homepage, so `DATABASE_URL` must be set at build time too. If the build can't reach the real database, build against an empty one and run `node deploy/drop-prerendered.mjs` afterwards, as the `Dockerfile` does.

### Deploying on a server

`Dockerfile` and `docker-compose.yml` run the site on one Linux server with Docker, with the database as a SQLite file on the server's disk and an R2 bucket for images. One container runs everything (`deploy/start.sh`):

- the website. Keep it to one container: page caches and the view counter live in its memory, and the database file is written by that one process.
- the scheduled jobs in `deploy/cron.sh`. They send the day's newsletters each weekday at `NEWSLETTER_TIME` (default 06:30, in `SITE_TIMEZONE`) and, when `BACKUP_S3_BUCKET` is set, back up the database every night at 02:15.

Everything on the server lives in `/srv/report-focus`:

- `docker-compose.yml`: copied there by each deploy. Settings that aren't secret are in this file.
- `app.env`: the secrets, one `NAME=value` per line, readable by root only. It holds `CRON_SECRET`, `TIPS_ENCRYPTION_KEY`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` and `BACKUP_S3_BUCKET`. Add `RESEND_API_KEY` (and set `EMAIL_PROVIDER: resend` in `docker-compose.yml`) when email goes live. After changing it, run `docker compose up -d --force-recreate` with `IMAGE` set as below.
- `.env`: `APP_PORT=3001`, the port the website listens on. Only the server itself can reach it. Leave the file out to use 3000.
- `data/`: the database (`data/db/report-focus.db`) and the resized pictures (`data/image-cache`). Nothing else on the server needs backing up.

A web server on the same machine handles HTTPS and passes requests on to that port. With [Caddy](https://caddyserver.com), behind Cloudflare, add this to `/etc/caddy/Caddyfile` and run `systemctl reload caddy`:

```
http://reportfocusnews.com, https://reportfocusnews.com {
	tls {
		issuer acme
		issuer internal
	}
	encode zstd gzip
	reverse_proxy 127.0.0.1:3001 {
		header_up X-Real-IP {remote_host}
	}
}
```

Caddy asks Let's Encrypt for a certificate and falls back to one it issues itself, so the site answers Cloudflare before the domain points at the server. Cloudflare's SSL mode must be "Full" while the self-issued certificate is in use; "Full (strict)" works once the Let's Encrypt one has arrived.

First set-up:

1. Install Docker and Caddy. Create `/srv/report-focus` with `app.env`, `.env` and `data/db/`.
2. Moving an existing site: put its database file at `data/db/report-focus.db`. A new site skips this and the first start creates the file.
3. Add the site to the Caddyfile and reload Caddy.
4. Run a deploy (below), then point the domain at the server.

Every push to `main` deploys itself. `.github/workflows/deploy.yml` waits for CI to pass on the commit, builds the image and pushes it to the GitHub container registry, then over SSH: pulls the image on the server, checks the settings in a throwaway container (`scripts/check-env.ts`), swaps the container and waits for its health check, and runs `scripts/smoke.sh` inside it. The server is ARM, so the image is built on an ARM runner. The workflow needs four repository secrets:

- `DEPLOY_HOST` and `DEPLOY_USER`: the server's address and the user to sign in as (it must be allowed to run Docker).
- `DEPLOY_SSH_KEY`: a private key made only for deploys. Its public half goes in that user's `~/.ssh/authorized_keys`.
- `DEPLOY_KNOWN_HOSTS`: the server's host key, from `ssh-keyscan <host>`.

Run it by hand from the Actions tab (Deploy, then Run workflow). If the deploy or the smoke test fails, the workflow puts back the image and `docker-compose.yml` that were running before, and the run stays red. Tick "rehearse rollback" on a manual run to test this.

To start a particular image by hand on the server: `cd /srv/report-focus && IMAGE=<image> docker compose up -d --wait`. `docker inspect -f '{{.Config.Image}}' report-focus` prints the one running now.

To restore a backup:

1. Build the file on your computer: `sqlite3 restore.db < backups/<file>.sql`.
2. Upload it next to the live one: `scp restore.db <user>@<host>:/srv/report-focus/data/db/restore.db`.
3. On the server, swap it in with the site stopped: `docker stop report-focus && cd /srv/report-focus/data/db && rm -f report-focus.db-wal report-focus.db-shm && mv restore.db report-focus.db && docker start report-focus`.

Anything written between the backup and the swap is lost.

### Caching and traffic spikes

Reader pages are cached and rebuilt at most once a minute (live pages every 15 seconds). Publishing, editing or posting a live update refreshes them straight away. Each page is sent with `Cache-Control: s-maxage=…`, so a CDN can serve it too:

- Put [Cloudflare](https://www.cloudflare.com) (free plan) in front of the site, and add a Cache Rule that caches everything except `/newsroom*`, `/login*` and `/api/newsletter*`, respecting the origin's cache headers.
- Pages that read the address bar (`?page=2`, search, newsletter links) are still built for each visit.
- Story views are counted by a small request from the reader's browser to `/api/views/<id>` and written to the database in batches every 10 seconds.

### Monitoring and backups

- **Errors:** create a free project on [Sentry](https://sentry.io) and set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` (the second one before building). Nothing is sent while they are empty.
- **Uptime:** point an uptime checker (Better Stack, UptimeRobot) at `/api/health`. It answers 200 when the site can reach its database and 503 when it can't.
- **Backups:** schedule `npm run db:backup` nightly with `BACKUP_S3_BUCKET` set to a private bucket. Restore with `sqlite3 new.db < backups/<file>.sql`. Try a restore once before launch.

### Security

- Security headers (no framing by other sites, HSTS, no plugins, forms post only to this site) are set in `next.config.ts`.
- Sign-in allows 5 wrong passwords per account and 20 per IP address in 15 minutes. Counts are kept in the database, so they hold across restarts.

Set `SITE_URL` to your public address so RSS, sitemap and share links are correct.

In production the server checks its settings when it starts (`src/lib/env-check.ts`). If `SITE_URL` or `DATABASE_URL` is missing, a remote database has no `DATABASE_AUTH_TOKEN`, or an optional setting is set to a bad value, every request fails with the problem in the log, so the health check fails and the deploy stops instead of serving wrong pages.

Optional settings:

- `SITE_TIMEZONE` and `NEXT_PUBLIC_SITE_TIMEZONE`: the newsroom's time zone for dates and times on the site (default `America/New_York`)
- `NEXT_PUBLIC_SOCIAL_X`, `_FACEBOOK`, `_INSTAGRAM`, `_LINKEDIN`, `_YOUTUBE`, `_TIKTOK`: profile links for the footer icons. X (@reportfocus), Facebook, Instagram and LinkedIn (/reportfocusnews) are set by default in `src/lib/site.ts`; YouTube and TikTok only show once set
- `NEXT_PUBLIC_AD_SLOTS=on`: shows the 300 × 250 ad spaces on section and live pages

## Project layout

```
src/
  app/(site)/        public pages: home, [section], [section]/[slug], live, video, author, tag, latest, search
  app/newsroom/      the CMS
  app/login/         sign in
  actions/           server actions (articles, auth, admin)
  components/        site and newsroom UI
  db/                Drizzle schema and client
  lib/               auth, permissions, queries, markdown, storage
scripts/             migrate and seed
drizzle/             SQL migrations
```
