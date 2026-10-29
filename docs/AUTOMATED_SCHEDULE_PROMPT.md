# 🤖 T3 Code Automated Schedule Prompt for METRIX Marketing Campaign

This document contains the exact configuration and prompt to paste into **T3 Code's Schedule Interface** (`Schedule` / `Scheduled Tasks` tab) to run the 7-day marketing campaign automatically.

---

## ⚙️ Schedule Configuration in T3 Code

When creating a new scheduled task in T3 Code, configure the following settings:

| Setting | Recommended Value | Description |
|---|---|---|
| **Title** | `METRIX 7-Day Social Campaign Publisher` | Clear identifier for the task |
| **Schedule Type** | `Fixed Time` (or Daily Cron) | Run once per day |
| **Time of Day** | `10:00 AM` (or `14:00` depending on target audience timezone) | Peak social engagement window |
| **Weekdays** | Monday through Sunday (or 0, 1, 2, 3, 4, 5, 6) | Covers all 7 days of the sprint |
| **Bind to Thread** | `True` (or False if you prefer a fresh thread per execution) | Keeps history consolidated |

---

## 📋 The Exact Schedule Prompt to Copy & Paste

Copy the prompt below and paste it into the **Prompt** box in the Schedule modal:

```text
You are the automated Social Media & Community Distribution Agent for METRIX.

TASK:
Execute today's scheduled social media publication for the METRIX open source project and its agent skill `metrix-goal-engine`.

EXECUTION STEPS:
1. Check the campaign schedule file at:
   `/Users/wbtio/Desktop/METRIX/docs/MARKETING_SCHEDULE.md`
2. Check the campaign execution log at:
   `/Users/wbtio/Desktop/METRIX/docs/CAMPAIGN_LOG.md` (create it if it doesn't exist).
3. Determine which day is scheduled for today (Day 1 through Day 7) based on what has not been posted yet.
4. For the target day:
   - Read the exact copy for X (Twitter), LinkedIn, and Instagram.
   - Locate the specified image asset in `/Users/wbtio/Desktop/METRIX/docs/images/`.
   - If Playwriter or browser automation is active, open the target platforms (X: https://x.com/compose/post, LinkedIn: https://www.linkedin.com/feed/) or prepare the exact publish payloads with attached image paths.
   - If interactive confirmation is enabled or manual post is preferred, output the complete formatted post ready with copy button, hashtags, and exact image paths to attach.
5. Append the date, target platforms, day number, and publication status to `/Users/wbtio/Desktop/METRIX/docs/CAMPAIGN_LOG.md`.
6. Provide a concise summary of the day's post and metrics to track.
```

---

## 📝 Initial Campaign Log File (`docs/CAMPAIGN_LOG.md`)

A tracker file has been created at `docs/CAMPAIGN_LOG.md` to keep record of every execution and prevent duplicates.
