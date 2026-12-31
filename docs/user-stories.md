# Plan

## Problem
Students often lose track of where their money goes. Notes and memory are unreliable,
and spending data is private, so it needs more protection than a password alone.

## Users
Students and young professionals who want a simple, private record of their expenses.

## User stories
| # | Story | Done when |
|---|---|---|
| 1 | As a visitor, I can sign up with email and password | A new account is saved and the password is hashed |
| 2 | As a new user, I can scan a QR code to turn on MFA | A correct first code enables MFA |
| 3 | As a user, I can log in with password and 6-digit code | Data is reachable only after both steps |
| 4 | As a user, I can log out | The session ends and data is no longer reachable |
| 5 | As a user, I can add an expense | Amount, category, date and note are saved |
| 6 | As a user, I can see my expenses | Other users' expenses never appear |
| 7 | As a user, I can delete an expense | Only my own expense can be deleted |
| 8 | As a user, I can see this month's total | The total matches the listed expenses |
| 9 | As a user, I can edit an expense | The saved values change |
| 10 | As a user, I can set a monthly budget | I see how much is left or over |
| 11 | As a user, I can see charts of my spending | Category and six-month totals match my expenses |
| 12 | As a user, I can search, filter and download expenses | The list and file show the matching expenses |
