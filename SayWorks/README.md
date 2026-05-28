# SAYWork

**SAY = Communication. Work = Project Management.**

SAYWork is a calendar-first internal workspace prototype for a team of fewer than 20 people. It combines shared project scheduling, tasks and everyday team conversation in one product.

## Included in this MVP

- A shared calendar for each project/channel with `Month`, `Week` and `Agenda` views
- Meetings, deadlines, task due dates, milestones, availability, reminders and recurring-event settings
- Event detail with participants, in-app reminders, checklists and comment discussions
- Project board and timeline with assignees, priorities, dependencies and progress
- Automatic task due-date display in calendars and event-to-task conversion
- Roles and privacy preview for `Admin`, `Project Manager` and `Member`
- Channels and direct messages with sending, reactions, threads and global search
- Demo-mode persistence using `localStorage`
- Optional shared live-beta mode with email/password login and Supabase-backed collaboration

## Run locally

Open `index.html` directly in a browser, or run a local static server from this folder:

```bash
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

For deployment and internal testing, see [INTERNAL_PILOT.md](INTERNAL_PILOT.md).

## Implementation Boundary

With `runtime-config.js` left blank, the app runs as a local design demo. With a Supabase URL and publishable key configured and the migration applied, it runs in shared beta mode with authenticated membership, shared records, realtime refresh and database-enforced event privacy. Attachments and calendar integrations are intentionally excluded from the first internal pilot.
