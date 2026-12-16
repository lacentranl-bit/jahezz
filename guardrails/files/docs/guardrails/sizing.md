# Sizing: the numbers behind the profile

The profile says which size this project is. This page holds the numbers behind that, as far as anyone knows them. It may be kept up to date by anyone, an agent included, because it never switches a rule on or off. `node scripts/guardrails.mjs size` compares these numbers with the profile. When they point to a different size, a person decides, with `/decision`.

One line per number, in this form:

```
- active-users-now: 500 (estimated, review 2027-06-01)
```

- The value is a number, or `unknown`. Never invent a number to fill a line.
- The basis is `confirmed` (a requirement someone agreed), `measured` (seen in the running product), `estimated` (a reasoned guess) or `default` (taken from the package).
- An estimate carries the date it is looked at again. `node scripts/guardrails.mjs check` warns once that date has passed.

## Numbers

- modules: ?
- integrations: ?
- active-users-now: ?
- active-users-target: ?
- peak-rps-now: ?
- peak-rps-target: ?
- tested-peak-rps: ?

`modules` may stay `?`: the script then counts the rows of the module map in the profile. "Users" are the people who use the product in a busy period, not the accounts that exist. `target` is the load expected within twelve months. `tested-peak-rps` is the highest rate a load test has carried within budget (SCL-04).

Where the peak rate is unknown, the script estimates it from the users, at 20 requests per second for every 1,000 users, the figure GitLab's sizing guide gives for that case (`node scripts/guardrails.mjs guide size`).
