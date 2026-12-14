# Backend setup (Supabase)

Do these steps once. They take about 20 minutes.

## 1. Create the project
1. Go to https://supabase.com and sign up (free plan) with scarletfxstudio@gmail.com.
2. Click **New project**. Name: `scarlet-fx-studio`. Region: **Frankfurt (eu-central-1)**, closest to Greece.
   Save the database password somewhere safe.

## 2. Create the database
1. Open **SQL Editor** → **New query**.
2. Paste everything from `supabase/schema.sql` and click **Run**. It should say "Success".

## 3. Connect the website
1. Open **Project Settings → API** (or **Data API / API Keys**).
2. Copy the **Project URL** and the **anon public** (or **publishable**) key.
3. Paste them into `js/config.js` (or send them to Claude).
   This key is meant to be public. Never use the **service_role / secret** key in the website.

## 4. Website address
**Authentication → URL Configuration**
- Site URL: `https://scarletfxstudio.com`
- Redirect URLs: add `https://scarletfxstudio.com/**`

## 5. Sending emails (required)
Supabase's built-in email only sends to your own team, so clients would never get
their confirmation emails. Use your Gmail account to send them instead:

1. In your Google account, turn on **2-Step Verification**, then create an
   **App password** (https://myaccount.google.com/apppasswords). Copy the 16-letter password.
2. In Supabase: **Authentication → Emails → SMTP Settings** → enable custom SMTP:
   - Sender email: `scarletfxstudio@gmail.com`
   - Sender name: `Scarlet FX Studio`
   - Host: `smtp.gmail.com` · Port: `465`
   - Username: `scarletfxstudio@gmail.com` · Password: the app password

## 6. Email texts
**Authentication → Emails → Templates**. Replace these three templates.
(These links work even if the client opens the email on a different phone or computer.)

**Confirm signup**. Subject: `Confirm your Scarlet FX Studio account`
```html
<h2>Welcome to Scarlet FX Studio</h2>
<p>Please confirm your email address to activate your account.</p>
<p><a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=email">Confirm my email</a></p>
<p>If you didn't create an account, you can ignore this email.</p>
```

**Reset password**. Subject: `Choose a new password`
```html
<h2>Choose a new password</h2>
<p>Click the link below to choose a new password for your Scarlet FX Studio account.</p>
<p><a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a></p>
<p>If you didn't ask for this, you can ignore this email.</p>
```

**Change email address**. Subject: `Confirm your new email`
```html
<h2>Confirm your new email</h2>
<p><a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=email_change">Confirm my new email</a></p>
```

## 7. Password rule
**Authentication → Sign In / Providers → Email**: set **Minimum password length** to `8`.
Keep **Confirm email** turned on.

## 8. Make yourself admin
1. On the website: **My Profile → Create account** with scarletfxstudio@gmail.com, then confirm the email.
2. In **SQL Editor**, run:
   ```sql
   update public.profiles set role = 'admin' where email = 'scarletfxstudio@gmail.com';
   ```
3. Sign out and in again. On **My Profile** you'll now see the **Studio admin** button.

## 9. Email to the studio for each new request
1. **Edge Functions → Secrets**: add `GMAIL_APP_PASSWORD` (the Google app password) and
   `NOTIFY_SECRET` (a long random text; keep it private).
2. **Edge Functions → Deploy a new function → Via Editor**. Name: `notify-new-request`.
   Delete all the example code in the editor, paste `supabase/functions/notify-new-request/index.ts`
   and click **Deploy**. (If a test call answers "Hello …", the example code is still deployed.)
   Then open the function → **Details** and turn **Verify JWT** OFF → Save.
3. **SQL Editor**: store the same secret once:
   `select vault.create_secret('<the NOTIFY_SECRET text>', 'notify_secret');`
   Then run everything in `supabase/notify.sql`.

## 10. Products (admin page → Products)
1. **SQL Editor** → New query → paste everything from `supabase/products.sql` → **Run**.
   This creates the products list and a public photo folder, and adds the 8 example
   products the site showed before, so you can edit or delete them.
2. On the website go to **My Profile → Studio admin → Products**. There you can add,
   edit, hide ("Show on the website" off) and delete products, set prices (empty =
   "Price on request") and upload photos (they are made smaller automatically; the first
   photo is the main one).
