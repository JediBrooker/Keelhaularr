# Keelhaularr

Keelhaularr is a self-hosted cargo-control deck for Radarr and Sonarr. It finds
tracked media files above a configured MB/min limit plus an absolute oversize
tolerance, and it can compare real library folders with both *arr databases to
find orphaned media.

Scan findings are never acted on automatically. File actions are selected in
the interface, confirmed, and revalidated on the server before they run.
Oversized files can be checked against live indexers for a compliant replacement
before anything is removed, and can be moved to the recoverable Brig instead of
being deleted outright.
Optional Brig retention can purge already-quarantined files, and the separate
qBittorrent recovery policy can remove eligible partial torrents through Arr.
The download automations - failed-import cleanup, the content blocker, seeding
cleanup and unlinked-torrent cleanup - take over what Cleanuparr did. Every
destructive automation is opt-in, disabled by default, and starts in dry run.

## Features

- Multiple Radarr and Sonarr instances, each with independent settings and size rules
- Oversized movie and episode scanning
- Multi-episode Sonarr runtime calculations
- Fresh Radarr/Sonarr searches after tracked files are removed
- Replacement availability checks against Radarr/Sonarr interactive search before removal
- Optional policy that refuses to remove an oversized file with no compliant replacement
- Recoverable Brig quarantine for oversized files as well as untracked files
- Filesystem orphan scanning against the files actually tracked by each app
- Every scan says whether each untracked file is a spare copy or the only copy of something the library is missing
- Content checks that tell a second copy of one release apart from a different release of the same film
- One-press re-link that collapses a proven duplicate into a single file, reclaiming the space without removing anything or interrupting seeding
- One-press import that hands a missing file back to Radarr/Sonarr to hardlink or move per their own settings
- Inode-based hardlink integrity checks for completed torrent/download folders
- Import auditing that reports a copy-instead-of-hardlink misconfiguration on the first import rather than after terabytes
- A check of each application's own "Use Hardlinks instead of Copy" setting against whether the storage could hardlink at all
- Optional qBittorrent guard that withholds every incomplete torrent from orphan actions
- Opt-in automatic recovery for continuously slow, stalled, or metadata-stuck qBittorrent downloads, paused for slow downloads while qBittorrent's alternative speed limits are on
- Opt-in failed-import cleanup: forced import first, then strikes, then removal, blocklisting and a fresh search
- Opt-in content blocker that sets executables, shortcuts, archives and samples in new torrents to "do not download", using Cleanuparr's blocklist by default
- Opt-in seeding cleanup with per-category ratio, seed-time, inactivity and swarm-size rules
- Opt-in unlinked-torrent cleanup that removes finished torrents no longer hardlinked into any library
- Strikes shared by the download automations, with an inactivity window so problems that cleared themselves are forgotten
- A global ignore list (categories, tags, hashes) honoured by every download automation, plus one per feature
- Dry-run mode and a read-only preview for every download automation, with the reason and strike count for each decision
- Optional blocklist sync into qBittorrent's own excluded file names
- ntfy notifications for removals and blocked content, and optionally for scan reports
- Recoverable orphan quarantine or confirmed permanent deletion per selected batch
- Built-in login with the password stored as a salted scrypt hash, never in the clear
- HttpOnly, SameSite=Strict signed sessions, all of which end the moment the password changes
- Failed logins slowed progressively rather than locked out, so nobody can lock you out of your own server
- Content-Security-Policy, nosniff and referrer headers, plus HSTS once the deployment declares HTTPS
- Optional TRUST_PROXY so a reverse-proxied deployment still sees real client addresses
- Optional single sign-on through any OpenID Connect provider (Authelia, Authentik, Keycloak), restricted to an allow list, with the password form switchable off
- API keys kept server-side
- Authenticated GUI settings with immediate apply and durable, atomic storage
- Server-side folder autocomplete for library, completed-download, and quarantine paths
- Setup that fills itself in from Radarr, Sonarr, qBittorrent and the media server, including path mappings
- Durable background jobs, restart recovery, cancellation, retries, and item history
- Replacement search/download status tracking
- Per-tag, per-folder and per-quality size rules with their own limits
- Optional per-quality size limits read directly from Radarr and Sonarr
- Search, sorting, minimum-overage filters, predicate batch selection, and a persistent ignore list
- Per-file explanation of why a file exceeds its limit, and where that limit came from
- Card layout so the manifest is usable on a phone
- Brig interface for restoring or purging quarantined files
- Optional automatic quarantine retention
- Scheduled scan reports with generic, Discord, or Gotify webhooks
- Optional Plex/Jellyfin/Emby watch guard that withholds media recently played by any account, or playing now
- Dry run that evaluates every safety gate per file and changes nothing
- Reclaimed-space history that separates freed bytes from bytes still held in quarantine
- Storage access, free-space, and filesystem compatibility checks
- Installer checks that block normal updates during active file jobs

## Quick start with Docker Compose

### One-command Debian/Proxmox LXC installer

Inside a fresh Debian 11, 12, or 13 LXC, paste:

```bash
apt-get update && apt-get install -y ca-certificates curl && curl -fsSL "https://raw.githubusercontent.com/JediBrooker/Keelhaularr/main/install.sh?v=$(date +%s)" -o /tmp/install-keelhaularr.sh && bash /tmp/install-keelhaularr.sh
```

The installer uses Docker's official Debian repository, installs Docker Engine
and the Compose plugin when needed, and asks only for a login username and
password. It automatically exposes conventional storage roots such as `/data`,
`/mnt`, `/media`, `/storage`, `/torrents`, `/usenet`, and `/downloads`, plus
non-system mount points detected inside the LXC. It then starts Keelhaularr and
verifies its health endpoint.

Sign in at the printed URL and the **First voyage setup** screen opens
automatically. Radarr/Sonarr URLs, API keys, qBittorrent credentials,
independent size limits, media and download roots, path mappings, quarantine,
and all scanner controls are entered there, and most of it fills itself in:

1. Enter the Radarr and Sonarr URLs and API keys and test each. Keelhaularr
   finds their library folders inside the LXC, adding a path mapping when
   Radarr calls a folder something else, and fills in the qBittorrent and
   Plex/Jellyfin/Emby addresses they already use.
2. Type the qBittorrent Web UI password and test qBittorrent. That fills in each
   application's completed-download folder and the path mappings to reach it.
3. Type the media server's token and test it. That fills in its path mapping.

Passwords, API keys and tokens are never read from another application and
always have to be typed. A mistake in the GUI can simply be corrected and
saved; the terminal installer does not need to be restarted.

The installer is safe to rerun for updates and preserves existing settings. If
a new storage mount is added to the LXC later, rerun the installer once and it
will expose the newly detected mount without repeating application setup.

### Update an existing installation

Run the same installer command inside the LXC:

```bash
curl -fsSL "https://raw.githubusercontent.com/JediBrooker/Keelhaularr/main/install.sh?v=$(date +%s)" -o /tmp/install-keelhaularr.sh && bash /tmp/install-keelhaularr.sh
```

Existing settings and the `/config` data are preserved. From version 1.1 onward,
the installer checks for active file jobs before updating and again after the
build, before restarting the container. Let those jobs finish, or use
**Operations → Jobs → Cancel remaining** and wait until cancellation finishes.
Do not start new jobs while running an update. `FORCE_UPDATE=1` bypasses the
guard for emergency recovery; unfinished durable jobs resume after restart.

The installer keeps the `/config` and media mounts in `compose.settings.yml`, and
sets `COMPOSE_FILE` in `.env` so that a plain `docker compose up -d --build` in the
install directory loads it along with `compose.yml`. If you name files yourself with
`-f`, name both. Starting without that file leaves Keelhaularr without your media.

Older versions did not persist in-flight actions. Let any old-version deletion
finish before installing this release for the first time.

### Automatic updates with Watchtower

Every merge to `main` that passes its tests is published as
`ghcr.io/jedibrooker/keelhaularr:latest`. To follow it instead of building on the
server, replace `build: .` with `image: ghcr.io/jedibrooker/keelhaularr:latest` in
`compose.yml` and let [Watchtower](https://watchtower.nickfedor.com/) update the
container.

Set `WATCHTOWER_LIFECYCLE_HOOKS=true` on the Watchtower container as well. The image
then answers Watchtower's question "may I update you now?" itself: while a file job
is queued, running or being cancelled it says no, and Watchtower tries again at its
next check. Without that setting Watchtower restarts the container whenever a new
image appears, job or no job. Each image is also tagged with its commit, so a server
can be pinned to, or put back on, an exact build.

Two changes in this release are worth knowing about before you update:

- **Everyone is signed out once.** Sessions are now tied to the stored password,
  and a password still held in the clear is rehashed on first start. Both change
  the signing key, so every existing session ends. Sign in again and it is done.
- **A quarantine folder inside a library or completed-download root is now
  refused.** Nothing tracks a quarantined file, so a Brig inside a scanned root
  meant the next scan found everything in it and offered it again as a fresh
  find. Scans skip such a folder and say so, and Settings will not save one -
  move the Brig somewhere outside every scan root.

For a Proxmox LXC, enable the required features on the Proxmox host before
running the installer:

```bash
pct set <CTID> -features nesting=1,keyctl=1
```

Restart the LXC afterward and ensure the movie, TV, and completed-download mount
points are visible and writable inside it. Placing them beneath `/data` or
`/mnt` gives the simplest browser setup because the paths remain identical
inside Keelhaularr.

### Manual Compose installation

1. Copy the settings template:

   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and set at least:

   - `APP_PASSWORD`
   - `APP_SESSION_SECRET`
   - `RADARR_URL` and `RADARR_API_KEY`
   - `SONARR_URL` and `SONARR_API_KEY`
   - `RADARR_MEDIA_ROOTS` and `SONARR_MEDIA_ROOTS`

   To check completed downloads for broken or stale hardlinks, also set
   `RADARR_DOWNLOAD_ROOTS` and `SONARR_DOWNLOAD_ROOTS`. Add
   `QBITTORRENT_URL`, `QBITTORRENT_USERNAME`, and `QBITTORRENT_PASSWORD` to
   guarantee that incomplete torrents are withheld. Automatic recovery remains
   off unless its separate destructive policy is explicitly enabled.

3. Copy and edit the Compose example:

   ```bash
   cp compose.example.yml compose.yml
   ```

   Change the host-side volume paths. Mount the libraries using the same paths
   that Radarr and Sonarr report where possible. Otherwise configure
   `RADARR_PATH_MAPS` or `SONARR_PATH_MAPS`.

4. Protect the settings and start the app:

   ```bash
   mkdir -p config
   chmod 700 config
   chmod 600 .env
   docker compose up -d --build
   ```

5. Open `http://your-server:8787` and sign in with `APP_USERNAME` and
   `APP_PASSWORD`.

### Single sign-on (OpenID Connect)

Keelhaularr can hand sign-in to an OpenID Connect provider such as Authelia, so the
provider's two-factor login protects it. Register Keelhaularr with the provider as a
confidential client that uses the authorization code flow with PKCE, the redirect URI
`https://<keelhaularr address>/api/auth/oidc/callback`, the scopes `openid email profile`,
and `client_secret_post` for the token request. Then set, in `.env`:

```bash
OIDC_ISSUER=https://auth.example.com
OIDC_CLIENT_ID=keelhaularr
OIDC_CLIENT_SECRET=the-client-secret
OIDC_REDIRECT_URI=https://keelhaularr.example.com/api/auth/oidc/callback
OIDC_ALLOWED_EMAILS=you@example.com
OIDC_NAME=Authelia
```

The login page gains a **Sign in with Authelia** button. Only the listed verified email
addresses (or `OIDC_ALLOWED_SUBJECTS`, the provider's subject identifiers) get in: an
account at the provider is not enough on its own. Once single sign-on works, set
`OIDC_PASSWORD_LOGIN=false` to remove the password form; `APP_PASSWORD` and
`APP_SESSION_SECRET` are still required because they sign the session cookie, so set
them to long random values. To get back in if the provider is ever down, set
`OIDC_PASSWORD_LOGIN=true` and restart. Use HTTPS (`APP_COOKIE_SECURE=true`) for any
address that reaches the provider over the internet.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main`, every pull request, and on
demand. Two independent jobs, then a third that publishes:

- **Typecheck, build and test** - `npm ci`, then `npm run build` (`tsc --noEmit &&
  vite build`), then `npm test`. The suite needs no services and no secrets: it spawns
  real servers on ephemeral ports and exercises file actions against temporary
  directories.
- **Docker image builds** - builds the `Dockerfile` exactly as a deployment would, so a
  change that works locally but breaks the container build is caught here rather than
  on your server.

- **Publish image** - on `main` only, and only after the two jobs above pass: pushes
  the image to `ghcr.io/jedibrooker/keelhaularr` as `latest` and under the commit's
  hash. It is the only job with write access, and only to the package.

The runner is a non-root user, unlike the container, so the two permission tests in
`server/directories.test.mjs` that skip themselves under uid 0 do run in CI. A local
run as root reports 100 passing and 2 skipped; CI reports 102 passing.

## Run directly with Node

Node.js 22.13 or later is required.

```bash
cp .env.example .env
npm install
npm run build
npm start
```

For local development:

```bash
npm run dev
```

The development interface is on port 3000. The production interface and API
are both served on `PORT`, which defaults to 8787.

## GUI settings

On a fresh installation, **First voyage setup** opens immediately after login.
Later, open **Settings** in the top bar. The interface manages login
credentials and sessions, shared and per-app size rules, Radarr/Sonarr URLs and
API keys, the qBittorrent safety and recovery connection, unmonitored-media
behavior, media roots, completed-download roots, hardlink minimum age, path
mappings, quarantine, the require-a-replacement policy, ignored directories,
scan limits, and media extensions. Connection tests are available before
saving and fill in what they can find; a field is only filled when it is empty
or still holds what an earlier test put there, so nothing typed by hand is
replaced:

- **Radarr/Sonarr** fill their library folders, finding each one inside the LXC
  even under a different name (confirmed against the application's recent
  imports), and the qBittorrent address and username and media-server address
  from their own Download Clients and Connect settings. An address Radarr
  reaches as `localhost` or by a Docker name is tried on Radarr's host instead.
  When the quarantine folder is still the installer's `/config/quarantine` on
  the LXC's system disk, it is moved beside the library, where quarantining is
  a rename rather than a copy.
- **qBittorrent** fills each application's completed-download folder from
  where the torrents in its categories actually are. A folder that also holds
  other categories' torrents is refused with the reason, because every file in
  it without a library hardlink would be offered for removal.
- **The media server** fills the path mapping for each library folder it reads,
  confirmed against items in that library.

The qBittorrent test also discovers exact category names for recovery
exclusions; saved connections refresh that list whenever Settings opens.
Missing categories already selected as exclusions remain visible until
explicitly removed. Folders use individual add/remove rows; path mapping is
kept in a collapsed section, which the tests fill in when an application and
Keelhaularr see a folder under different paths.

Library, completed-download, and quarantine fields discover folders as you
type. Start with `/data/` (or another mounted path), click a suggestion to look
inside, then choose **Use this folder**. An empty field suggests available
storage roots. Arrow keys and Enter navigate suggestions; Tab accepts a
highlighted folder, and Escape closes the list. Read-only folders and missing
paths are indicated before saving. You may still enter a new quarantine path;
browsing itself never creates directories.

Suggestions come from the Keelhaularr server/container, not your browser's
computer. A host folder must be mounted into Docker/LXC before it can appear.
The authenticated browser lists only one directory level at a time, never file
contents, and does not suggest symbolic links or device/process directories.

Passwords and API keys are write-only: the browser receives only a flag saying
whether each secret exists. Saved values take effect immediately and are
written atomically to `config/settings.json` with mode `0600`. They override
the bootstrap `.env` and survive container rebuilds through the `/config`
volume. The externally published web port remains a Docker Compose deployment
setting and is therefore shown with instructions rather than edited at runtime.

## Multiple Radarr and Sonarr instances

A separate 4K instance is common, and one instance handles it badly: point the 1080p
Radarr at the 4K library so it gets scanned, and every 4K file looks untracked - a
mass false positive on files you very much want to keep.

List extra instances as `id:kind` pairs:

```dotenv
ARR_INSTANCES=radarr:radarr,radarr4k:radarr,sonarr:sonarr
RADARR4K_URL=http://radarr4k:7878
RADARR4K_API_KEY=your-key
RADARR4K_MEDIA_ROOTS=/movies-4k
RADARR4K_LABEL=Radarr 4K
```

The default is `radarr:radarr,sonarr:sonarr`, which reads exactly the `RADARR_*` and
`SONARR_*` variables it always did. Each additional instance reads its own prefix
derived from its id, and supports every per-app setting, including its own size rules.

Existing installations are unaffected. The first instance of each kind keeps the ids
`radarr` and `sonarr`, and those ids are what candidate ids, ignore-list entries,
quarantine records and durable jobs are built from - so everything already stored
stays valid.

Each instance is scanned independently and owns only its own media roots, so a file
tracked by one instance is never reported as untracked merely because another
instance does not know about it. If one application is unreachable, only its own roots
are withheld; the others carry on. Scan results are labelled and filterable per
instance.

Additional instances are configured through the environment for now; the Settings
screen still edits the two primary connections.

## Size rules

For each file, Keelhaularr calculates:

```text
configured limit = runtime in minutes × maximum MiB/min
effective limit  = configured limit + oversize tolerance in GiB
```

Only files larger than the effective limit are shown. A file exactly equal to
the effective limit is kept.

The default values are:

```dotenv
MAX_MB_PER_MIN=85
OVERSIZE_TOLERANCE_GIB=1
```

These can be overridden independently:

```dotenv
RADARR_MAX_MB_PER_MIN=85
RADARR_OVERSIZE_TOLERANCE_GIB=1
SONARR_MAX_MB_PER_MIN=85
SONARR_OVERSIZE_TOLERANCE_GIB=1
```

### Different limits for different media

One MB/min rarely fits a whole library. Under each application's connection,
**Size rules** lets you give tagged, foldered, or specific-quality media its own
limit:

```dotenv
RADARR_SIZE_RULES_JSON=[{"label":"4K exempt","tag":"4k","maxMbPerMinute":900},{"label":"Anime","tag":"anime","maxMbPerMinute":40,"toleranceGib":0.5}]
SONARR_SIZE_RULES_JSON=[{"label":"Anime","tag":"anime","maxMbPerMinute":40}]
```

Each rule matches on any combination of a Radarr/Sonarr **tag**, a **library
folder**, and a **quality** name, and carries its own MB/min and tolerance. A rule
applies only when *every* field it fills in matches, so a narrow rule placed above a
broad one carves out an exception. Rules are checked in order and the first match
wins.

A file that matches no rule is judged exactly as it was before rules existed - the
application's own limit, unchanged - so adding rules can never alter how untouched
media is treated. A matching rule outranks the quality definition below; where no
rule matches, quality definitions still apply as usual.

Tag and quality names are matched exactly but ignore capitalisation. Tags are only
fetched from the application when a rule actually matches on one, and if that request
fails the scan still completes, warns, and falls back to the application's limit
rather than misapplying a rule. A rule that would produce a zero or negative limit is
rejected when settings are saved, not silently applied to a whole library.

Each result row names the rule that set its limit, so it is obvious which one fired.

Each application also has a **Use quality-definition limits** toggle in Settings:

```dotenv
RADARR_USE_ARR_QUALITY_DEFINITIONS=true
SONARR_USE_ARR_QUALITY_DEFINITIONS=true
```

When enabled, each file is checked against the maximum MB/min for its actual
quality in that application's quality definitions. The per-app tolerance still
applies. If there is no usable matching maximum, Keelhaularr uses its configured
MB/min fallback; a failed quality-definition request also produces a warning.
This does not create or modify custom formats, quality profiles, or definitions.

When a selected tracked file is removed, Keelhaularr queues `MoviesSearch` in
Radarr or `EpisodeSearch` in Sonarr. The replacement is evaluated using the
quality profiles and definitions already configured in that application.

## Checking for a replacement before removing anything

Removing an oversized file and then searching is a gamble: the indexers may have
nothing smaller, or may only offer the same bloated release again. **Check
replacements** beside the batch controls asks each application's interactive
search what it could actually get right now, and reports the verdict per row:

- **Replacement found** with the size and quality of the best fitting release
- **No compliant replacement** when nothing offered fits
- **Replacement check failed** when the search errored or timed out

A release only counts when it fits the same effective limit that flagged the file
**and** is smaller than the file already on disk, and when the application has not
already rejected it for its own profile or custom-format reasons. The largest
release that still fits is preferred, because it is the best quality within the
limit. The check is read-only: it never removes, moves, or downloads anything.

Interactive search queries live indexers, so it is only ever run when you press
the button, in batches of up to 50 selected files, and never automatically during
a scan.

To make the check binding rather than advisory, enable it in
**Settings → Untracked files & quarantine**:

```dotenv
OVERSIZE_REQUIRE_REPLACEMENT=false
```

When enabled, every oversized file is re-checked immediately before it is removed,
not when the job was approved. A file with no compliant replacement is preserved
and its job item records why. A failed or ambiguous search also preserves the file:
the check fails closed. This is off by default so upgrading does not change how
existing installations behave.

## Removing or quarantining an oversized file

Confirming an oversized selection offers **Cancel**, **Quarantine**, and **Delete
permanently**; permanent removal requires a second confirmation. Both paths request
a replacement search afterwards.

**Quarantine** moves the file into the Brig *before* the Radarr or Sonarr record is
removed, so an interrupted job leaves the file recoverable rather than gone. The
file is re-checked immediately before the move, and is preserved if its size no
longer matches what the application reported, which means the record is stale and a
fresh scan is needed.

Quarantine needs the file to be reachable inside a configured media root. If an
application reports a path Keelhaularr cannot resolve to a local file - a remote
instance without a matching path mapping, for example - quarantine is refused for
that file rather than guessing, and permanent removal remains available.

Restoring an oversized file from the Brig puts the file back at its original path,
but its Radarr or Sonarr database record was already removed. Rescan the folder in
that application to pick the file back up.

Sonarr specials are skipped because Sonarr itself does not apply its standard
runtime-based size check to special releases. Files with unknown runtimes are
also skipped by Sonarr checks. Radarr's runtime fallback is 110 minutes.

## Jobs and replacement tracking

Open **Operations → Jobs** to follow confirmed actions. Work is stored in
`config/jobs.json` before it starts and runs independently of the browser.
Closing a tab does not stop a job. The latest 100 jobs are retained, including
all active jobs, with per-file outcomes and errors.

- **Cancel remaining** stops untouched items. An already-deleted tracked file
  still gets its replacement search request.
- **Retry failures** retries failed items without repeating successful ones.
- Restarting resumes unfinished items. If a delete succeeded but its response
  was lost, an already-missing original file is accepted and its search resumes.
- Stopping the container during a job waits for the file action in flight, then
  leaves the rest of the job exactly as it was so the next start picks it up.
  Files it never reached are not reported as failures. The wait is capped at
  eight seconds, below Docker's ten-second grace period; a long cross-filesystem
  copy will still be cut short, and resumes on the next start like any other
  interrupted item.
- A job is **completed** when its file actions and search requests finish, not
  when all downloads finish. Expand item progress for separate replacement
  statuses: searching, download queued, downloaded, no result, or search failed.

Replacement monitoring runs in small rotating batches. Downloads remain under
Radarr/Sonarr and the download client's control; Keelhaularr cannot guarantee a
matching release exists. A crash at the moment a search is accepted can cause
the search to be requested again, but recovery targets the original file ID,
not a newly imported replacement. Changing an application's URL while a job is
active withholds that job's actions until the original connection is restored.

Automatic qBittorrent recovery also uses durable jobs. Expand one to see the
torrent name, exact category, slow/stalled reason, destructive phase, and later
replacement status. Its phases distinguish revalidation, Arr removal and
blocklisting, qBittorrent removal confirmation, and the single replacement
search request. A failed or ambiguous phase is preserved for inspection and
does not advance to a search.

## Manifest controls and ignore list

Search by title, quality, or path; filter by application; sort by size, overage,
title, or orphan age; and set a minimum overage/size in GiB.

**Quick select** picks files by the numbers rather than by position:

- **Everything shown** takes the whole current filtered view
- **At least 2× / 3× its limit** selects by how far each file exceeds *its own*
  effective limit, so a short episode and a long film are judged on equal terms
- **Top 10 / Top 25 by wasted space** ranks by overage for size-limit results and
  by file size for untracked results
- **First 25 / First 100 in this order** follow whatever sort is applied

Each size-limit row also explains *why* it was flagged: how many times over its
limit it is, and the bitrate it actually uses against the maximum allowed, for
example `3.2× its limit · 299 vs 85 MB/min`. Hovering the allowed figure shows
where that limit came from - your configured MB/min, the application's quality
definition for that file, or the Keelhaularr fallback when no definition matched.

On a narrow screen the manifest becomes one labelled card per file instead of a
horizontally scrolling table, so results are readable on a phone.

**Ignore selected** adds the current selection to a persistent ignore list. For
size-limit results, the ignored scope is the Radarr movie or Sonarr episode, so
later replacement files for that same item stay hidden from size-limit scans.
For untracked results, the ignored scope is the exact filesystem path, so only
that path stays hidden from future untracked-file scans.

Open **Ignore list** beside the scan-result tabs, or use **Operations → Ignore
list**, to review ignored items. Removing an item from the list makes it eligible
to appear again on the next scan. Ignoring a size-limit result does not disable
untracked-file checks for its paths, and ignoring an untracked path does not
disable size-limit checks for a tracked movie or episode.

## Orphan scanning

Sonarr orphan scanning uses its complete episode-file inventory independently of
episode analysis. If episode analysis fails after all file paths are collected,
orphan scanning can continue and reports the underlying error. An incomplete or
unmappable file inventory still withholds cleanup; a successful connection test
alone is not enough to establish that files are untracked.

Set separate local roots for the two applications:

```dotenv
RADARR_MEDIA_ROOTS=/movies
SONARR_MEDIA_ROOTS=/tv
```

Multiple roots are comma-separated. Keelhaularr recursively scans recognised
media extensions and compares the exact paths with files tracked through each
application's API. Symbolic links and ignored directory names are not followed.

If the paths reported by an application differ from the paths mounted into
Keelhaularr, add path mappings:

```dotenv
RADARR_PATH_MAPS=/data/movies=>/movies
SONARR_PATH_MAPS=/data/tv=>/tv
```

Multiple mappings are separated by semicolons.

### Completed downloads and broken hardlinks

Keelhaularr can also inspect completed torrent or download folders:

```dotenv
RADARR_DOWNLOAD_ROOTS=/radarr-downloads
SONARR_DOWNLOAD_ROOTS=/sonarr-downloads
HARDLINK_MIN_AGE_HOURS=24
```

The comparison uses the filesystem device and inode—not filenames. A healthy
hardlink therefore has the same identity and exact size in both the completed
download folder and the matching application library. If a 35 GiB torrent file
and a 3.6 GiB Radarr library file have different sizes, they cannot currently
be hardlinks; the larger file will be shown as a broken-hardlink orphan when no
other file with its identity exists in the Radarr media roots.

Point these settings only at completed, app-specific folders such as
`/torrents/movies` and `/torrents/tv`, never an incomplete download directory.
Newly modified unlinked files are withheld for 24 hours by default so Radarr or
Sonarr has time to import them. The age is configurable in Settings. A selected
file is fully rescanned and its inode and size are checked again immediately
before quarantine or deletion; if a library hardlink appeared in the meantime,
the download copy is withheld.

### Why a hardlink was never made, and how to stop it happening

A hardlink cannot break on its own - nothing in the kernel severs one. A completed
download that shares no inode with its library file was either never linked, or had one
side replaced afterwards. Keelhaularr reports both causes it can see:

- **Storage that cannot hold the link.** Each scan compares the filesystem device of
  every completed-download root with every library root of the same application.
  Different devices mean every import must copy. Two separate bind mounts of the same
  host storage still count as two devices inside a container, which is the usual
  surprise; one mount such as `/data`, with `/data/torrents/...` and `/data/media/...`
  beneath it and the same path in every container, avoids it.
- **An application set to copy.** Each scan reads `copyUsingHardlinks` - "Use Hardlinks
  instead of Copy" in Media Management → Importing - from Radarr and Sonarr, and says so
  when the storage could link but the application is not going to.
- **Imports that already copied.** Each scan reads the last few dozen
  `downloadFolderImported` records from each application and compares the inode of the
  imported file with the source it came from. A move import legitimately leaves one
  link, so link counts alone are not used: what marks a copy is the source still
  existing as a separate inode. The result names how many recent imports were duplicated
  and how much space that cost.

These appear as advisories rather than warnings. A warning means the scan could not see
everything and its results may be incomplete; an advisory means the results are accurate
and explains why they keep looking like this.

### Re-linking a duplicate instead of deleting it

"Spare copy" is answered by name: the release parses to a movie, and that movie already
has a tracked file. That is enough to know the copy is redundant, but not enough to know
it is the *same* copy - a 1080p WEBRip and a 2160p remux of one film both read as spare.

Every scan compares the two files' sizes, which is cheap enough to do on every row and
settles the common case: different sizes cannot be the same data. Identifying a selection
goes further and hashes three windows - head, middle and tail - of each file. A row that
comes back identical offers **RE-LINK**.

Re-linking replaces the untracked copy with a hardlink to the library file it matches.
The space the duplicate was holding goes back to the filesystem, and nothing is removed:
the file keeps its path, its name and its exact contents, so a torrent seeding it carries
on seeding. The library file is the one kept in every case - its inode, path and
timestamps are never touched, so Radarr and Sonarr see nothing change.

Before anything is replaced, the job proves the pair:

- the application is asked again whether that slot is still occupied, and by which file
- that file must sit inside a configured media root, so a path mapping cannot make some
  arbitrary location the link source
- **every byte of both files is hashed**, not sampled, because a mismatch here would
  corrupt a live torrent
- both files are re-checked afterwards, so one written during the hash cannot slip through

The link is made under a temporary name in the same directory and moved into place with
`rename()`, which is atomic: an interruption leaves either the old file or the new link,
never a partial one. A pair that is not proven identical, or that turns out to be on two
filesystems, is refused and left exactly as it was. Reclaimed space is counted only when
the duplicate was the last name for its data.

One timing note: a torrent client with the old copy still open keeps its blocks alive
until it releases the handle, so the freed space can show up in `df` a moment after the
job reports it rather than instantly. The client goes on serving the old copy until it
reopens the path, and since the contents are identical byte for byte, seeding is
unaffected either way and no recheck is needed.

For a stronger guarantee, connect qBittorrent in Settings or configure:

```dotenv
QBITTORRENT_URL=http://qbittorrent:8080
QBITTORRENT_USERNAME=admin
QBITTORRENT_PASSWORD=your-web-ui-password
QBITTORRENT_PATH_MAPS=/downloads/movies=>/radarr-downloads;/downloads/tv=>/sonarr-downloads
```

Keelhaularr reads qBittorrent's torrent list and excludes the entire content
path of every torrent whose progress is below 100% or whose remaining byte
count is nonzero. That covers incomplete downloads even when they are paused,
stalled, or queued. Completed and seeding torrents remain eligible for the
normal broken-hardlink check. qBittorrent 4.3.3 or newer is required because
the guard relies on the Web API's `content_path` field. The guard is queried
during each scan, when a job is created, at job preflight, and again immediately
before each download file is changed.

The guard fails closed: when a configured qBittorrent server cannot be reached
or authenticated, or an incomplete path cannot be mapped safely, all
completed-download orphan results are withheld while library orphan scanning
continues. If qBittorrent and Keelhaularr see different paths, add mappings from
the qBittorrent path to the Keelhaularr container path. Mapping does not mount a
folder; the completed-download directories must still be bind-mounted.

Every incomplete torrent path is validated. A mixed-purpose qBittorrent client
with an unrelated active download outside these roots therefore withholds all
download-root orphan results until that job finishes. This deliberately favors
preservation over guessing which torrents belong to an *arr application.

The Web UI URL must be reachable from inside the Keelhaularr container. A
Docker service name works when both containers share a network; otherwise use a
reachable LAN address. Prefer an isolated Docker/LAN HTTP connection or HTTPS
with a certificate trusted by the container.

Docker can only see host paths that are bind-mounted into it. For installer
deployments, rerun the one-command installer to add or change completed-download
mounts. You can then edit their container paths and every other scanner setting
from the GUI.

The quarantine destination is configurable:

```dotenv
ORPHAN_TRASH_DIR=/quarantine
```

When acting on selected untracked files, the confirmation dialog offers
**Cancel**, **Quarantine**, and **Delete permanently**. Permanent deletion
requires a second confirmation.

### Is it spare, or is it the only copy?

An untracked file is one of two very different things, and a file listing cannot
tell them apart: a spare copy of something the library already holds, or the
only copy of something whose link into the library broke. Deleting the first
costs nothing. Deleting the second loses the file.

Every scan answers this without being asked. Radarr and Sonarr are given each
untracked file's release name and reply with the movie or episode it belongs to;
whether that movie or episode already has a tracked file is something the scan
has just read anyway, so it costs nothing further. Each file is shown as one
of:

- **Spare copy** — the movie or episode already has a tracked file, shown with
  that file's size. Removing this copy loses nothing.
- **Missing from library** — identified, but nothing tracks it. Deleting this
  loses the only copy.
- **Refused by the app** — Radarr or Sonarr will not import it, and says why
  (a sample, an unsupported extension, and so on).
- **Not recognised** — the application cannot tell what the file is.

This is a name lookup, not a folder read: the applications answer from their own
database without touching disk. A release name always parses to the same thing,
so names already seen are remembered and later scans re-ask nothing. Whether the
target has a file is *not* remembered - it is re-read on every scan - so a
verdict can never go stale in the direction that matters.

Two settings bound it, in **Settings → Cleanup rules**:

```dotenv
# Identify untracked files during every scan. On by default.
ORPHAN_AUTO_IDENTIFY=true
# Ceiling per scan, so a misconfigured root that finds thousands of untracked
# files cannot turn every scheduled scan into thousands of requests.
ORPHAN_AUTO_IDENTIFY_LIMIT=300
```

**Re-check on disk** does the deeper version on selected files: the application
reads the folder itself, which additionally reports anything it would refuse to
import and confirms the exact details an import would use. That one costs real
work on the application's side, so it stays a manual action. Neither moves,
changes nor deletes anything.

### Importing a file back into the library

For anything reported as **Missing from library**, **IMPORT INTO LIBRARY** hands
the file back to the application that should own it. Radarr or Sonarr performs
the file operation itself, with `importMode: auto`, so it hardlinks or copies
while a torrent is still seeding and moves otherwise, honouring its own **Use
Hardlinks instead of Copy** setting. Keelhaularr does not override that choice:
forcing a move would break seeding, and forcing a copy would waste a second copy
where a hardlink was wanted.

Three checks stand in front of every import, and each one leaves the file where
it is:

- an incomplete torrent is refused, because importing a partial file puts a
  broken copy into the library under a name that says it is fine;
- the file must still be exactly what the scan measured;
- the target is identified again immediately before the command is sent, so a
  movie that gained a file since the scan is refused rather than duplicated.

Afterwards the result is proven rather than assumed. Radarr and Sonarr report a
manual import as completed even when the file was rejected during the import, so
the library is asked whether it actually gained the file; an import that did not
happen is reported as a failure with the file untouched. The job then says which
of the two happened — `Linked into …` means the file stayed put and any torrent
keeps seeding, `Moved into the library as …` means it did not.

Imports run as ordinary durable jobs under **Operations → Jobs**, with the same
restart recovery and per-file outcomes as every other action.

## Automatic qBittorrent recovery

Automatic recovery is a separate, destructive feature. It is disabled by
default and can be enabled only when qBittorrent and at least one Radarr or
Sonarr connection are configured. Enabling the toggle is the explicit opt-in:
once an eligible torrent passes every safety gate, no per-torrent confirmation
is shown.

The default policy is:

```dotenv
QBITTORRENT_RECOVERY_ENABLED=false
QBITTORRENT_RECOVERY_SLOW_KIB_PER_SECOND=100
QBITTORRENT_RECOVERY_SLOW_MINUTES=30
QBITTORRENT_RECOVERY_STALLED_MINUTES=30
QBITTORRENT_RECOVERY_METADATA_MINUTES=15
QBITTORRENT_RECOVERY_EXCLUDED_CATEGORIES_JSON=[]
```

The speed is KiB per second; `0` disables slow-speed detection without
disabling stalled detection. Durations are whole minutes. Category exclusions
are an exact JSON string array: matching is case- and space-sensitive, and `""`
selects **Uncategorized**. Disabling recovery does not erase thresholds or
exclusions. Settings discovers categories from the saved connection, while a
successful test of unsaved credentials replaces the displayed discovery list.

Eligibility is deliberately narrow. The torrent must still be incomplete and
must remain `downloading` below the configured speed, `stalledDL`, or fetching
metadata for its full threshold. Metadata states (`metaDL` and `forcedMetaDL`)
have a separate timeout, defaulting to 15 minutes. Paused, queued, forced downloads, checking,
uploading, completed, malformed, and unknown states are left untouched. The
server polls once per minute and records the observation durably, but the timer
must be continuous for the same hash, reason, and category. Recovery being
disabled, a policy or connection change, a qBittorrent outage, disappearance
from eligibility, a changed reason/category, or the same hash being re-added
(for example when Arr re-grabs the release it just removed) resets the
observation window. A torrent that is still unhealthy a full threshold after it
was handed to a recovery job, because that job failed before acting or Arr
grabbed the same release again, is offered for recovery again. A hash whose
earlier job is still unresolved is never queued twice.

After the timer matures, Keelhaularr still requires exact ownership proof. The
opaque torrent hash must match torrent queue records in exactly one configured
Arr app (a season pack that Sonarr lists once per episode counts as one
download); every matching record must resolve to the same single enabled
qBittorrent download client; and grabbed history must identify exactly one
Radarr movie or one Sonarr series with explicit episode IDs. The hash, policy,
category, reason, queue record, download client, and search target are checked
again immediately before action. Ambiguous, missing, malformed, changed, or
unreachable evidence fails closed and preserves the torrent.

For a proven candidate, Keelhaularr asks the owning Arr app to remove the queue
item from qBittorrent **with its partial data**, blocklist the bad release, and
suppress Arr's implicit redownload. It then verifies that qBittorrent no longer
lists the exact hash before issuing one explicit replacement search for the
same movie or episode set. If removal cannot be proven, no search is queued. If
a restart makes an accepted search ambiguous, Keelhaularr refuses to queue a
duplicate. The durable job and its phases remain visible under **Operations →
Jobs**.

This policy does not make guesses from names, paths, categories, or a generic
“torrent” download-client label. Category exclusions are a convenience filter;
the hash and qBittorrent-backed Arr ownership proof remain mandatory for every
non-excluded candidate.

A status line under the switch in **Settings → Downloads** says what recovery
is doing, from the server's own record of its last check:
- whether it is off, waiting for a saved qBittorrent or Arr connection, or unable to reach qBittorrent
- how many torrents it is watching, by reason, and how many are past their limit or being replaced
- how many it replaced or failed to replace in the last seven days, with the latest failure
- each torrent past its limit that it is leaving alone, and why, such as a download added by hand that no Arr queue owns

It refreshes every 30 seconds while the section is open and immediately after a
save.

Two things also leave a torrent alone:

- **Alternative speed limits.** While qBittorrent's alternative (scheduled) speed
  limits are on, every torrent is slow by design, so no download is judged slow and
  slow windows restart. Stalled and metadata detection carry on. Turn this off with
  `QBITTORRENT_RECOVERY_IGNORE_SLOW_ALT_SPEED=false`. If the mode cannot be read, it is
  treated as on.
- **The global ignore list** described under [Download automation](#download-automation).

Recovery keeps its continuous minute windows rather than strikes. A window polled
once a minute is the same as one strike per minute that resets on any healthy
reading, so it is stricter than Cleanuparr's slow and stalled strikes. Those could
add up across a day of on-and-off slowness and remove a torrent that was usually
fine. The only behaviour lost is Cleanuparr's "slow strikes survive progress", and
losing it only ever keeps more torrents.

## Download automation

Four further automations act on qBittorrent downloads; failed-import cleanup can
cover Usenet downloads too. They are configured in
**Settings → Downloads**, next to automatic recovery; links at the top of that tab
jump to each feature. Each one:

- is **off by default**, and when switched on starts in **dry run**, which records
  what it would do and why while changing nothing
- needs a saved qBittorrent connection, and all except seeding cleanup need Radarr
  or Sonarr too
- hands everything it decides to act on to a durable **download-cleanup job** under
  **Operations → Jobs**. The job re-reads qBittorrent and Arr and judges the download
  again immediately before acting. If the feature was switched off or into dry run,
  or its settings changed in the meantime, the download is preserved.
- records each decision with its reason: the rule, the strike count, the matching
  file and pattern, or the ratio that was reached
- leaves a download alone if it is on the global or the feature's ignore list

**Preview all** evaluates every feature against qBittorrent and Arr as they are now,
as if each were on and in dry run, using the saved settings. It adds no strike,
attempts no import and starts no job, so it is how to see what a feature would do
before switching it on. The status line under each feature shows its last check,
what it has done in the last seven days, and its recent decisions.

Every removal that goes through Radarr or Sonarr uses the same pipeline as
automatic recovery:

1. remove the queue item
2. blocklist the release
3. confirm the torrent is gone
4. queue exactly one replacement search

An interrupted removal is proven from Arr's history and never repeated blindly.

### Strikes

A strike is one failing check. A rule acts only once a download reaches its limit,
so one bad reading never removes anything. Strikes are stored in
`config/strikes.json` and survive restarts. They expire after a download goes a
whole inactivity window without a new one (24 hours by default), so a problem that
cleared itself is forgotten. A feature in dry run keeps separate strikes, so
switching dry run off starts every count from zero.

```dotenv
STRIKE_INACTIVITY_HOURS=24
```

### Ignore lists

The global ignore list applies to every download automation, including automatic
recovery. Each feature also has its own. A download is ignored when its hash, its
exact category, or any of its tags is listed. Categories match exactly, and
`""` is Uncategorized. Tags ignore case.

```dotenv
DOWNLOAD_IGNORE_JSON={"categories":["books"],"tags":[],"hashes":[]}
```

### Failed-import cleanup

This handles downloads that Radarr or Sonarr has finished but cannot import (queue
state `importPending`, `importBlocked` or `failedPending` with a warning or error),
for example "no files found are eligible for import". Every check (every 5 minutes
by default) does one of three things:

1. **Forced import**, up to the configured number of attempts. Keelhaularr asks the
   application which files it can identify and imports only those it rejected for
   temporary reasons. A permanent rejection (not an upgrade, a sample, the wrong
   episode) is never overridden.
2. **A strike**, once there is nothing left to try.
3. **Removal** at the last strike: blocklisted and searched for again.

A download is only acted on when every one of its queue records is stuck and one
application owns all of them. qBittorrent must also report it complete. It must
pass the same ownership proof as recovery: one qBittorrent download client and
grabbed history.

**Include Usenet downloads** (off by default) applies the same steps to downloads from
SABnzbd, NZBGet or any other Usenet client Radarr/Sonarr uses. Keelhaularr does not
connect to that client: Radarr/Sonarr must report the download complete, it removes the
download and its files, and the removal is confirmed from its queue. The differences:

- An import blocked by a storage or path problem (an unreachable folder, a missing
  remote path mapping, a full disk) is preserved and never struck, because the download
  itself may be fine.
- Category ignore lists match the category set on the download client in Radarr/Sonarr.
  Tag and hash ignore lists and the private-tracker options apply only to torrents.
- A saved qBittorrent connection is still required, as for the other automations.

Private-tracker torrents are ignored by default. A torrent whose private flag cannot
be read counts as private. If private torrents are not ignored, they are removed
from Arr and blocklisted but keep seeding in qBittorrent, unless deleting them is
also turned on. Messages containing any of the ignored phrases are left alone.

```dotenv
FAILED_IMPORT_JSON={"enabled":false,"dryRun":true,"includeUsenet":false,"intervalMinutes":5,"maxStrikes":3,"forceImportAttempts":3,"ignorePrivate":true,"deletePrivate":false,"ignoredMessages":[],"ignore":{}}
```

### Content blocker

The content blocker checks every unfinished torrent that Radarr or Sonarr is
downloading as soon as qBittorrent knows its files. The check runs every 60 seconds
by default, and each torrent is looked at once per version of the list. Files whose
names match the blocklist are set to **do not download**, and the rest of the
torrent carries on. A torrent whose every file is blocked is removed, blocklisted,
and searched for again.

**Remove a torrent that contains a program** (off by default) rejects the whole torrent
instead when any file is one Windows would run: `.exe`, `.scr`, `.msi`, `.com`, `.pif`,
`.bat`, `.cmd`, `.vbs`, `.ps1`, `.hta` or `.lnk`. Fake releases often pair one with a
decoy video, which would otherwise carry on and be imported. This applies whatever the
blocklist says. The one exception is `RARBG_DO_NOT_MIRROR.exe`, a marker found in genuine
RARBG releases, which is still skipped if the blocklist matches it.

The list is Cleanuparr's by default, fetched from its URL and refreshed every six
hours. A failed refresh keeps the last good copy, and without any copy the blocker
acts on nothing. Each line is a wildcard pattern (`*.exe`, `*sample.mkv`, `Trailer.*`)
matched against the file name without its folders and ignoring case, or `regex:`
followed by a regular expression. Extra patterns can be added in Settings. In
allowlist mode, every file that matches nothing is blocked instead.

Only names can be checked: an archive's contents are unknown until it has
downloaded, which is why the default list blocks archive types outright. Downloads
added by hand (in no Arr queue) are never inspected, and private torrents are
ignored by default.

**Blocklist sync** is optional and off by default. It copies the wildcard patterns
into qBittorrent's own **Excluded file names** preference, so qBittorrent skips
matching files in new torrents before downloading a byte. `regex:` lines are not
copied, because qBittorrent does not understand them. This changes a qBittorrent
setting, which is why it has its own switch.

```dotenv
CONTENT_BLOCKER_JSON={"enabled":false,"dryRun":true,"intervalSeconds":60,"mode":"blocklist","listUrl":"https://cleanuparr.pages.dev/static/blacklist","refreshHours":6,"patterns":[],"ignorePrivate":true,"removeWhenAllBlocked":true,"removeWhenProgram":false,"syncExcludedFileNames":false,"ignore":{}}
```

### Seeding cleanup

This removes finished torrents from qBittorrent by per-category rule. A torrent is
removed once it has seeded the minimum time and then reaches any of these:

- its maximum ratio
- its maximum seeding time
- its maximum number of days without upload activity

A limit of `-1` (blank in Settings) is off, and a maximum ratio of `0` removes a
torrent as soon as it is finished and imported. A minimum seeder count keeps a
torrent the swarm still needs. Categories without a rule are never touched.

An incomplete torrent is never touched, and neither is one Radarr or Sonarr still
lists in its queue, because its import has not happened yet.

**Delete files** is on by default and normally costs nothing, because the library
holds its own hardlink. Before deleting, every file is found on disk through the
qBittorrent path mappings. A media file that is its own last link is deleted only
if Radarr or Sonarr recorded importing that download; otherwise it may be the only
copy, and the torrent is kept with that reason. A file that cannot be found locally
keeps the whole torrent. **Reclaimed** history counts only bytes that really were
the last copy.

```dotenv
SEEDING_CLEANUP_JSON={"enabled":false,"dryRun":true,"intervalMinutes":15,"rules":[{"category":"tv-sonarr","maxRatio":0,"minSeedHours":0,"maxSeedHours":-1,"maxInactiveDays":-1,"minSeeders":0,"deleteFiles":true}],"ignore":{}}
```

### Unlinked-torrent cleanup

This removes finished torrents whose media files have no other hardlink: Radarr or
Sonarr upgraded the file, or it was deleted from the library, and the torrent is now
only taking space. It builds on the same inode checks as the hardlink audit.

Link counts cannot tell "replaced in the library" from "never imported", so a
torrent is removed only when Radarr or Sonarr recorded importing it. Optional
filters:

- categories (none means all)
- tags
- a minimum age since the torrent finished (24 hours by default)
- ignored folders

Deleting the files is what frees the space, so it is on by default.

```dotenv
UNLINKED_CLEANUP_JSON={"enabled":false,"dryRun":true,"intervalMinutes":60,"categories":[],"tags":[],"ignoredRoots":[],"minCompletedHours":24,"deleteFiles":true,"ignore":{}}
```

### ntfy

Removals and blocked content can be sent to [ntfy](https://ntfy.sh) as they happen.
Enter the server and topic as one URL. On a public server the topic name is what
keeps the messages private, so it is write-only like the webhook URL and never sent
back to the browser. **Send test notification** checks it before saving. A failed
notification is logged and never fails or repeats the action it describes.

```dotenv
NTFY_URL=https://ntfy.sh/your-topic
NTFY_TOKEN=
NTFY_PRIORITY=3
NTFY_DOWNLOAD_EVENTS=true
NTFY_SCAN_REPORTS=false
# Also send download events to the generic/Discord/Gotify webhook:
NOTIFICATION_DOWNLOAD_EVENTS=false
```

## Coming from Cleanuparr

Every Cleanuparr feature has a Keelhaularr equivalent, and each one starts off and
in dry run. A sensible order:

1. Set the global ignore list.
2. Press **Preview all**.
3. Switch features on in dry run, read their decisions for a day, then turn dry run
   off.

**Use Cleanuparr values** in Settings fills in the values below.

| Cleanuparr | Keelhaularr |
|---|---|
| Queue cleaner: failed import, max strikes 3, every 5 min | Failed-import cleanup: strikes before removal 3, check every 5 minutes |
| Failed import: ignore private / delete private | Ignore private-tracker torrents (on) / also delete private torrents (off) |
| Failed import: ignored patterns | Ignore imports whose message contains |
| Forced import attempts | Forced import attempts first (3) |
| Stalled: max strikes, reset strikes on progress | Automatic replacement: stalled for N minutes, a continuous window that resets on any progress |
| Slow: min speed, max strikes, ignore above size | Automatic replacement: slow below N KiB/s for N minutes (a continuous window; see [why](#automatic-qbittorrent-recovery)) |
| Slow: ignore while alternative speed limits are on | Do not judge downloads slow while alternative speed limits are on (on) |
| Downloading metadata: max strikes | Automatic replacement: fetching metadata for N minutes |
| Strike inactivity window 24 h | Strikes expire after 24 hours |
| Content blocker (blacklist mode, Cleanuparr list) for Sonarr and Radarr | Content blocker, "Block files that match", the same list URL |
| Content blocker (whitelist mode) | Content blocker, "Block files that do not match" |
| Content blocker: ignore private | Ignore private-tracker torrents (on) |
| Content blocker: delete when all files are blocked | Remove and blocklist a torrent when every file is blocked (on) |
| Malware blocker / known-malware deletion | Content blocker patterns; add names or `regex:` lines to Extra patterns |
| Search after removal (search enabled) | Always on: every Arr removal queues exactly one replacement search |
| Search round-robin, search delay | Not needed: one search per removed download, at most 10 removals started per run, and 3 per minute for recovery |
| Download cleaner: per-category max ratio / min seed time / max seed time | Seeding cleanup: one rule per category (`-1` or blank is off; `0` ratio removes once finished and imported) |
| Download cleaner: delete source files | Seeding rule "Delete files", refused for a last copy nobody imported |
| Unlinked download handling: categories, tag, ignored root dirs | Unlinked-torrent cleanup: categories, tags, ignored folders |
| Ignored downloads (hashes, tags, categories) | Global ignore list, plus one list per feature |
| Arr blocklist on removal | Always on for removals through Arr |
| Notifications (ntfy, Apprise, Notifiarr) | ntfy, plus the existing generic/Discord/Gotify webhook |
| Blocklist sync | Content blocker "Blocklist sync" (off by default) |
| Dry run | Per-feature dry run, plus Preview all |

Cleanuparr only had settings for these; Keelhaularr adds checks:

- a final revalidation before any action, preserving the download if anything
  changed
- ownership proof before anything is removed through Arr
- refusing to delete a media file's last copy unless Radarr or Sonarr recorded
  importing it

## The Brig

Open **Operations → Brig** to restore a quarantined file to its original path
or permanently purge it. Restore refuses to overwrite an existing file. The
original root must still be available to Keelhaularr. Metadata is retained when
you change the quarantine folder, so existing recorded files remain manageable.

The quarantine folder must sit outside every library and completed-download
root, and Settings refuses one that does not. Nothing tracks a quarantined
file, so a Brig inside a scanned root would be walked by the next scan and
every file in it offered again as a fresh orphan. Scans skip a Brig they find
inside a root anyway and say so, in case one was configured before this rule
existed or set directly through `ORPHAN_TRASH_DIR`.

Quarantine keeps all files indefinitely unless you set a retention period:

```dotenv
QUARANTINE_RETENTION_DAYS=0
```

A positive number permanently purges recorded Brig files older than that many
days. This policy runs independently of scheduled scans. Set it only when you
want automatic deletion of expired quarantined files. Quarantine on the same
filesystem does not reclaim disk space until files are purged.

The Brig holds both untracked files and oversized files that were quarantined
rather than deleted. Restoring an oversized file returns it to disk but not to its
application's database; rescan that folder in Radarr or Sonarr afterwards.

The Brig tracks files quarantined by version 1.1 and later. Files quarantined by
older versions are left untouched in their existing folders and are not
automatically imported or purged.

## Scheduled reports and notifications

Configure these, and ntfy, in **Settings → Schedule & alerts**, then view the latest
result or run a report now under **Operations → Schedule**:

```dotenv
SCHEDULE_ENABLED=false
SCHEDULE_INTERVAL_HOURS=24
NOTIFICATION_TYPE=generic
NOTIFICATION_WEBHOOK_URL=
NOTIFICATION_WHEN_CLEAR=false
```

Scheduled scans only report findings; they never select oversized/orphan files
for deletion. Brig retention is a separate opt-in policy. The next run and most
recent report persist across restarts. Webhook failures are shown in the report
without discarding scan results.

Webhook types are `generic` (JSON event and report), `discord` (Discord webhook
URL), and `gotify` (a Gotify message endpoint including its application token).
Webhook URLs are stored server-side and never returned to the browser. Leave
the field blank when saving to keep the current URL, or use its removal switch.
Scan reports can also go to ntfy (`NTFY_SCAN_REPORTS=true`), and download
removals and blocks can go to the webhook (`NOTIFICATION_DOWNLOAD_EVENTS=true`);
see [ntfy](#ntfy).

## Watch guard

Nothing should delete a film someone is halfway through. Connect a media server in
**Settings → Connections → Media server** and any file played within a configurable
window, plus anything playing at that moment, is withheld from every file action:

```dotenv
MEDIA_SERVER_TYPE=jellyfin
MEDIA_SERVER_URL=http://jellyfin:8096
MEDIA_SERVER_TOKEN=your-api-key
MEDIA_SERVER_WATCHED_WITHIN_DAYS=30
MEDIA_SERVER_PATH_MAPS=/media/movies=>/movies;/media/tv=>/tv
```

Jellyfin, Emby, and Plex are supported. Jellyfin and Emby use an API key; Plex uses
an `X-Plex-Token`. Both a URL and a token are required, because querying watch
history without credentials would return nothing and look exactly like "nothing was
watched". Leave the URL blank to disable the guard entirely.

Every account on the server counts, not only the one whose token is used. Jellyfin
and Emby are asked about each user. For Plex, the server's own play history lists
every account's plays, and it is read one film or TV library at a time so music never
crowds it out. The connection test says how many accounts played something within the
window.

Like the qBittorrent guard, this **fails closed**. A configured media server that
cannot be reached or authenticated preserves the file rather than removing it, and so
does a watched path that cannot be mapped to a local path - because a path that
cannot be resolved cannot be proven different from the file about to be removed. Plex
play history that cannot be read completely preserves files too: history that is not
returned newest first, or more than 5,000 plays in one library within the window, in
which case shortening the window lets the check finish. Add
`MEDIA_SERVER_PATH_MAPS` when the media server sees different paths than
Keelhaularr; mapping translates paths and does not mount storage.

The guard is re-queried immediately before each file is changed, not merely when the
job was approved, and it appears as its own gate in the dry run. An unconfigured
media server is reported there as a warning rather than a pass, since recent viewing
genuinely cannot be ruled out without one.

The token is write-only. The browser only ever learns whether one exists, and
changing the server URL requires re-entering it so a token is never replayed at a
different server than the one it was entered for.

## Dry run

Any destructive confirmation offers **DRY RUN** before you commit. It evaluates the
same gates a real job would, in the same order, against your library as it is right
now, and reports each verdict per file - without moving, removing or downloading
anything.

Each file is shown as **Would proceed** or **Would be preserved**, with every gate
listed: whether the application is connected, whether a fresh scan still reports the
file, whether it is reachable inside a configured media root, whether its inode and
size still match the scan, whether qBittorrent rules out an incomplete torrent, and
where the file would land.

The destination shows a `<run>` segment because a real job names that folder after
its own job id, which does not exist until the job is created. Everything else is
the literal path that would be used.

Where the require-a-replacement policy is enabled, the dry run reports the
replacement gate as pending rather than guessing, because it is deliberately checked
against your indexers at the moment of removal. Ticking the replacement check runs it
during the dry run too.

Only a genuine gate failure makes a file ineligible. Permanent removal is flagged as
unrecoverable, which is a warning to you rather than a reason to withhold the file.

## Space reclaimed

The dashboard's **Space reclaimed** card and **Operations → Reclaimed** report what
Keelhaularr has actually achieved, kept deliberately in two separate figures:

- **Actually freed** counts only bytes the filesystem has genuinely given back:
  permanent removals, Brig purges, and quarantine-retention purges.
- **Held in the Brig** counts quarantined files. These still occupy the filesystem
  and become free space only when purged.

Conflating the two is how a cleanup tool ends up claiming it freed space that `df`
cannot see, so a quarantine run reports moved bytes and zero reclaimed bytes until
the file is purged. The pending figure is read from the live Brig on every request
rather than accumulated, so restoring or purging a file is reflected immediately.

Each completed run is listed with its file count and what it freed. The latest 200
runs are retained, and the cumulative total is kept separately so trimming old runs
never rewrites it. A run is recorded against its job id, so a restart that
re-finishes a job cannot double count.

The manifest also reports where the space is concentrated - for example *Biggest 10
account for 412.00 GiB of 890.00 GiB over limit - 46% of the total* - so you can act
on the few files that matter instead of reading every row.

## Storage health

**Operations → Storage → Run health check** shows whether each configured root
exists and is readable/writable, plus available disk space. It also compares
filesystem device IDs between each application's completed-download folders
and library roots, and reads each application's own "Use Hardlinks instead of
Copy" setting. Different devices cannot share hardlinks; matching devices
indicate compatibility, not proof that individual files are currently linked.
An application that could hardlink but is set to copy is reported separately
from storage that cannot hardlink at all, because the two have different fixes.
An application that cannot be reached is reported as unknown rather than as
misconfigured. The check does not modify storage or create test files.

## Security

Use long, unrelated values for `APP_PASSWORD` and `APP_SESSION_SECRET`. The
login issues an HttpOnly, SameSite=Strict signed cookie.

Failed logins are slowed down per client address rather than locked out: the
first few cost nothing, then each further failure waits twice as long as the
last, up to eight seconds. A lockout would be a way to attack you - behind a
reverse proxy every request arrives from the proxy's address, so wrong guesses
from anyone on the internet would count against everyone, and repeating them
would keep you out of your own server.

If Keelhaularr sits behind a reverse proxy, set `TRUST_PROXY` so it can see the
real client address instead of the proxy's:

```dotenv
# 1 for a single proxy in front of Keelhaularr, or a subnet list such as
# "loopback, 172.16.0.0/12". Leave it unset when nothing is in front, because
# an unfiltered X-Forwarded-For lets any caller claim any address.
TRUST_PROXY=1
```

A password set in Settings is stored as a salted scrypt hash, never in the
clear. A password that arrives through `.env` stays as you wrote it, because
that file belongs to you; a plaintext password left in `config/settings.json`
by an older release is rehashed automatically on the next start. Changing the
password signs out every other session immediately, so the browser you changed
it in stays signed in and every other one has to sign in again.

Responses carry `Content-Security-Policy` (including `frame-ancestors 'none'`,
so the interface cannot be framed by another page on the same host),
`X-Content-Type-Options: nosniff`, and `Referrer-Policy: no-referrer`.
`Strict-Transport-Security` is added once `APP_COOKIE_SECURE=true` declares the
deployment to be HTTPS.

For access outside a trusted LAN, put Keelhaularr behind an HTTPS reverse proxy
and set:

```dotenv
APP_COOKIE_SECURE=true
```

Radarr and Sonarr API keys, the qBittorrent password, and the ntfy topic and token
entered in Settings are never returned to the browser. Unlike the login password, they have to be
replayed to those services, so they are stored unencrypted in the private
`config/settings.json` file (mode `0600`). Do not commit or casually copy
`.env` or `config/settings.json`.

## Uninstall

Run this inside the Debian LXC:

```bash
curl -fsSL "https://raw.githubusercontent.com/JediBrooker/Keelhaularr/main/uninstall.sh?v=$(date +%s)" -o /tmp/uninstall-keelhaularr.sh && bash /tmp/uninstall-keelhaularr.sh
```

By default, the service, container, network, and locally built image are
removed, then `/opt/keelhaularr` is moved to a timestamped backup so settings
and any locally stored quarantine remain recoverable. Docker Engine, other
containers, mounted media, and external quarantine folders are untouched.

To permanently remove the installation and its local settings instead:

```bash
bash /tmp/uninstall-keelhaularr.sh --purge
```
