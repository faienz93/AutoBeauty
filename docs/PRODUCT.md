# Product

This document covers what AutoBeauty is for, what fits its scope, and what we decline.
See [DESIGN.md](DESIGN.md) for how it looks and [SECURITY.md](SECURITY.md) for how it protects data.

## The job

AutoBeauty tells private car owners which maintenance their car needs now.

Typical use: Marta comes back from the garage. She opens **Aggiungi** and records a Tagliando with date, km, cost and a Comment.
Weeks later she updates the manual km in the **KM** tab.
Home then shows one card each for the latest Tagliando, Gomme and Revisione. Gomme says "Da fare", so she books a tyre change.

## Principles

- **The alert comes first.** Home answers "what is due?" without a tap. The history exists to compute that answer.
  Rules out: moving the status cards off Home, or placing costs or charts above them.
  One card may stand above them: "Ultima nota", with the most recently changed Note. Without Notes it does not show.
  The cards of the Due dates stand below them.
- **Alerts come from three inputs.** The maintenance alerts use the maintenance history and the current km, which is the higher of the manual km and the highest recorded km.
  The Due date alerts use only the date that the user entered.
  The thresholds live only in `src/utils/business.ts`. Rules out: a second copy of the threshold logic in a component.
- **A Note is only text.** The user writes a free text about the car, without a type, km or cost. It belongs to no Maintenance and causes no alert.
  Rules out: titles, formatting, photos, checklists and reminders in a Note.
- **A Due date is only a day.** Bollo and Assicurazione have one date each, which the user changes at every renewal.
  Rules out: amounts, payments, a history of past dates, and other types without a new decision.
- **Everything works offline and without an account.** Rules out: any screen or alert that waits for the network or a login.
- **The cloud is an optional manual backup.** The user saves a copy in their own Google Drive and restores it on a new phone.
  Rules out: automatic sync, merging devices, and text that promises "sincronizzazione".
- **The user can take the data away.** CSV import and export carry the maintenance history and the manual km, not the Notes or the Due dates: a CSV has one row for each Maintenance. They stay available, free, and independent of the cloud backup.
- **Italian until i18n lands.** New UI text is Italian only. Other languages arrive in one dedicated change.
  That change must also stop storing dates as Italian text (`"10 mag 2025"`). Rules out: single translated strings or screens.

## Scope

Open to the approved roadmap:

- Cloud backup in the user's own Google Drive (planned for 1.5), on Android and in the browser. It exists behind `VITE_ENABLE_CLOUD_SYNC` and is off by default.
- More than one car for the same private owner. Today the app tracks a single car.
- More languages, as described above.
- Opt-in crash reports, under the conditions in [SECURITY.md](SECURITY.md#what-must-hold).

Bug fixes are always in scope. Anything else starts as a GitHub issue and waits for the maintainer's yes.
A pull request that adds an unapproved feature is declined until its issue is approved.

## Not goals

- **Ads or usage analytics.** The Play listing and the privacy policy promise users neither.
- **A required account.** It would break offline use, and the alerts do not need one.
- **Expense tracking.** No fuel, road tax or insurance amounts, and no cost reports. The app only stores when road tax and insurance are due. `costo` is a detail of a maintenance, not a budget.
- **Fleet or business use.** No drivers, roles or shared vehicles. The user is a private owner.
- **Paid features.** No subscriptions or premium tier. Optional donation links are the only money in the app.

## Open decisions

- TODO: decide whether users can change the alert thresholds. Today they are fixed.
- TODO: decide whether maintenance types beyond Tagliando, Gomme and Revisione are in scope.
