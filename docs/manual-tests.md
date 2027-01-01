# Manual checklist: sign-up and login

Needs MongoDB running. Fill in the Result column with Pass or Fail.

| # | Step | Expected | Result |
|---|---|---|---|
| 1 | Sign up with a new email | "Password accepted" message |pass |
| 2 | Log out | Log in form returns |pass |
| 3 | Sign up again with the same email | "That email is already registered" |pass |
| 4 | Log in with a wrong password | "Wrong email or password" |pass |
| 5 | Log in with the correct password | "Password accepted" message |pass |
| 6 | Refresh the page | Message is still shown |pass |
| 7 | Check the user in the database | Password is stored only as a hash |pass |

## MFA

Use Microsoft Authenticator or Google Authenticator. Sign up with a new email.

| # | Step | Expected | Result |
|---|---|---|---|
| 8 | Sign up | QR code is shown |pass |
| 9 | Scan it and enter the code | "You are logged in" |pass |
| 10 | Log out, then log in with the password | Code is asked for, no QR code |pass |
| 11 | Enter a wrong code | "Wrong code" |pass |
| 12 | Enter the correct code | "You are logged in" |pass |
| 13 | Log out and reuse the same code at once | "Code already used" |pass |
| 14 | Enter 5 wrong codes, then another | "Too many wrong codes" |pass |

## Expenses

| # | Step | Expected | Result |
|---|---|---|---|
| 15 | Add an expense of 250.50 | It is listed and the total is Rs 250.50 |pass |
| 16 | Add a second expense of 100 | Total is Rs 350.50 |pass |
| 17 | Delete one and confirm | It disappears and the total updates |pass |
| 18 | Add an expense dated last month | It is shown under that month |pass |
| 19 | Refresh the page | Expenses are still there |pass |
| 20 | Log in as another user | The first user's expenses are not shown |pass |

## Bugs found after go-live

| # | Step | Expected | Result |
|---|---|---|---|
| 21 | Enter your password, wait 6 minutes, then enter the code | Login form returns with a "timed out" message |pass |

## Editing

| # | Step | Expected | Result |
|---|---|---|---|
| 22 | Click Edit, change the amount and save | The list and total show the new amount |pass |
| 23 | Click Edit, then Cancel | Nothing changes |pass |
| 24 | Click Delete, then Keep | The expense stays |pass |

## Budget

| # | Step | Expected | Result |
|---|---|---|---|
| 25 | Set a budget higher than the total | Green bar and the amount left |pass |
| 26 | Set a budget just above the total | Bar turns amber |pass |
| 27 | Set a budget below the total | Red bar and the amount over |pass |
| 28 | Refresh the page | The budget is still there |pass |
| 29 | Remove the budget | "No monthly budget set" |pass |

## Charts

| # | Step | Expected | Result |
|---|---|---|---|
| 30 | Add expenses in two categories | Both bars show and the percentages make about 100 |pass |
| 31 | Add an expense dated last month | Last month gets a column |pass |
| 32 | Click last month's column | The list shows that month |pass |
| 33 | Delete an expense | Both charts update pass|pass |

## Search, filter and download

| # | Step | Expected | Result |
|---|---|---|---|
| 34 | Search for part of a note | Only matching expenses show |pass |
| 35 | Choose a category | Only that category shows, with its total |pass |
| 36 | Search for text that does not exist | "No expenses match" |pass |
| 37 | Download the CSV and open it | It has the listed expenses |pass |

## Admin access

Run the fetch commands in the browser console (F12) while logged in.

| # | Step | Expected | Result |
|---|---|---|---|
| 38 | As a customer: `fetch('/api/admin/users').then(r => console.log(r.status))` | 403 |pass |
| 39 | Make your account super_admin, then run `fetch('/api/admin/users').then(r => r.json()).then(console.log)` | A list of users with no passwords or secrets |pass |
| 40 | Suspend a second user with the command below, then use that account | It is logged out and cannot log in |pass |
| 41 | Activate the second user again | It can log in |pass |

Command for steps 40 and 41 (use the id from step 39, and `active` to undo):

```js
fetch('/api/admin/users/USER_ID/status', {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ status: 'suspended' }),
}).then(r => r.json()).then(console.log)
```

## Admin panel

| # | Step | Expected | Result |
|---|---|---|---|
| 42 | Log in as super admin and click Admin panel | Counts, users and audit log show |pass |
| 43 | Suspend another user and confirm | Badge shows Suspended and the log has a new line |pass |
| 44 | Activate that user | Badge shows Active and the log has a new line |pass |
| 45 | Log in as a customer and open /admin | "You do not have access" |pass |

## Plans

| # | Step | Expected | Result |
|---|---|---|---|
| 46 | Log out and open /pricing | Free and Pro show with prices |pass |
| 47 | As super admin, set the Free limit to 2 and save | Pricing page shows 2 and the log has a new line |pass |
| 48 | As a Free user with 2 expenses this month, add another | Refused with the plan limit message |pass |
| 49 | Give that user Pro for 1 month, then add again | Saved, and the user sees the Pro end date |pass |
| 50 | Move the user to Free, then set the limit back to 50 | Limit applies again, then the user can add |pass |

## Layout

| # | Step | Expected | Result |
|---|---|---|---|
| 51 | Log in on a wide screen | Sidebar on the left, add form and expense list side by side |pass |
| 52 | Open My expenses, Plans and Admin panel from the sidebar | Each page opens and its link is highlighted |pass |
| 53 | Make the window phone width | Links move to the top and nothing scrolls sideways |pass |

## Session timeout

| # | Step | Expected | Result |
|---|---|---|---|
| 54 | Log in, keep using the app for more than 30 minutes | Still logged in |pass |
| 55 | Log in, leave the app untouched for more than 30 minutes, then add an expense | Sent back to the login screen |pass |
