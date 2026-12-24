# Security, on one page, for the people who answer for it

For pastors, elders, boards and executives. No technical knowledge is needed.
Members have their own page in the app, at `/safety`.

## What you are looking after

Names, birth dates, and conversations about faith. The law treats much of this as
sensitive. The people in it trusted a church, not an app.

## What the app does, and what only you can do

| The app does this | Only the church can do this |
|---|---|
| Refuses, in the database itself, to show one person another's messages | Decide who runs the database, keep them few, and write their names down |
| Lets people in by invitation and approval only | Remove a leader's access on the day they step down |
| Asks a leader who has two-step sign-in on for the code before showing members | Make sure every leader turns it on |
| Keeps a record of leaders' decisions that cannot be edited | Read it, and act on what it says |
| Checks its parts for known flaws before each change | Take updates when they come out |

## Ten questions to ask whoever runs your copy

1. Who can open our database? How many people is that?
2. Does every leader have two-step sign-in on?
3. When did we last take an update?
4. Is there a backup, and when did we last restore one to prove it works?
5. Whose name is on the privacy notice as Data Protection Officer?
6. Who has left in the past year, and is their access gone?
7. If something leaked tonight, who would we call first? In the Philippines the National Privacy Commission and the people affected have to be told within 72 hours.
8. Are guardians' consents on record for everybody under 18?
9. Has anybody outside the team tested it? When, and what was fixed?
10. What do we keep that we no longer need?

A date by which somebody will find out is a good answer. Two questions nobody can answer are a reason to stop and fix that first.

## What we will not claim

- **It is not end-to-end encrypted.** Whoever runs the database could read messages outside the app.
- **It holds no security certificate**, and no outside firm has yet published a test of it.
- **Checks lower the risk; they do not remove it.** A study of thousands of open-source packages found that a good score for security habits did not by itself mean fewer reported flaws.

## Why two-step sign-in comes first

It is the best-supported single step here. In a large study of one company's business accounts, it lowered
the risk of a break-in by 99.22%, and by 98.56% when the password had already leaked.

## Sources

- [How effective is multifactor authentication at deterring cyberattacks?](https://arxiv.org/abs/2305.00945) (2023, one company's own accounts, seen as a summary)
- [Do Software Security Practices Yield Fewer Vulnerabilities?](https://arxiv.org/abs/2210.14884) (2022, seen as a summary)
- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b/authenticators), the United States guideline on passwords (2025)
- For the technical detail: [SECURITY-LAYERS.md](SECURITY-LAYERS.md) and [SECURITY.md](SECURITY.md)
