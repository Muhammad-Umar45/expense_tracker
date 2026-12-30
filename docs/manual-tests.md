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
