# SAYWork Internal Beta Setup

## Confirmed Pilot Scope

- Login: email and password
- Hosting stack: Supabase plus Vercel
- Initial Admin: `kaseyfong@saysheji.com`
- Access: internet-facing URL behind login
- Attachments: excluded from this beta
- Google Calendar: excluded from this beta

The app now supports a local demo mode and a configured shared-beta mode. Shared-beta mode uses Supabase authentication, database records, realtime refresh and row-level policies for roles and private calendar events.

## Before You Deploy

Use test project information during early trials. Private-event rules are included in the database migration, but you should verify them with Member accounts before entering confidential information.

## 1. Create Supabase

1. Create a new Supabase project for `SAYWork`.
2. In the Supabase SQL Editor, run [202605260001_saywork_internal_beta.sql](supabase/migrations/202605260001_saywork_internal_beta.sql).
3. In Authentication settings, enable email/password authentication and require email confirmation.
4. Copy the project URL and public publishable key from the project API settings.

The migration:

- Creates the workspace, channels, events, tasks and messages tables.
- Seeds the sample SAYWork project.
- Allowlists `kaseyfong@saysheji.com` as the first `Admin`.
- Creates role and privacy policies for `Admin`, `Project Manager` and `Member`.
- Enables realtime updates for the shared workspace data.

Never put a Supabase `service_role` or secret key in this web app.

## 2. Configure SAYWork

Edit [runtime-config.js](runtime-config.js):

```js
window.SAYWORK_CONFIG = {
  supabaseUrl: "https://YOUR_PROJECT_REF.supabase.co",
  supabasePublishableKey: "YOUR_PUBLIC_PUBLISHABLE_KEY"
};
```

These are public browser configuration values; database access is restricted by Supabase Row Level Security. With these settings empty, the app intentionally remains in local demo mode.

## 3. Create The First Admin Account

1. Open the configured SAYWork site.
2. Choose **Create invited account**.
3. Enter `kaseyfong@saysheji.com` and a password of at least 8 characters.
4. Confirm the email using the Supabase verification email.
5. Sign in. The database migration assigns this email the `Admin` role automatically.

## 4. Deploy With Vercel

1. Put this project in a private Git repository.
2. Import the repository in Vercel.
3. Deploy it as a static site with the project root as the output source; no build command is required for this prototype.
4. Open the deployed HTTPS URL and complete the first Admin account flow.

Because `runtime-config.js` contains only public browser configuration, it can be deployed with this pilot. Keep the repository private because the project itself is internal.

## 5. Invite Testers

After signing in as Admin:

1. Select **Invite** in the SAYWork sidebar.
2. Enter a tester email and choose `Member` or `Project Manager`.
3. Ask the tester to open the private beta URL and choose **Create invited account** using that same email.
4. Invite 3 to 5 testers first; expand after one week of feedback.

## 6. Pilot Test Script

Ask pilot users to test:

- Sign in from separate browsers and confirm shared updates appear.
- Create a meeting and a recurring event in a project calendar.
- Create a task and confirm its due date appears on the calendar.
- Convert a milestone or deadline to a task.
- Send channel messages and threaded replies.
- Add event comments and update checklists.
- Verify that a `Member` cannot view a management-only event.
- Verify that a private availability event is not visible to unrelated Members.

## Not Included Yet

- File or document attachments
- Google/Outlook/Apple calendar integration
- Mobile push notifications
- Production audit dashboard and automated backups

## Official References

- [Supabase Documentation](https://supabase.com/docs/)
- [Supabase Password Authentication](https://supabase.com/docs/guides/auth/passwords)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase Production Checklist](https://supabase.com/docs/guides/platform/going-into-prod)
- [Vercel Deployments](https://vercel.com/docs/deployments)
