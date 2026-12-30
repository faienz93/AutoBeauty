# Design

This document covers how the AutoBeauty interface looks and how a visual change gets approved.
See [PRODUCT.md](PRODUCT.md) for what belongs in the app, including the language rule.

## How a visual change is decided

1. Open a GitHub issue that says what is hard to see or do today.
2. Write the change on a branch.
3. Try every changed screen at phone width, in each state the change touches: empty, filled, error. Say in the pull request what you tried and what you did not. Screenshots are optional.
4. The maintainer approves the change before the merge.

## Look

- **Two kinds of screen.** Home and Lista use the gradient from `src/ui/Jumbotron.tsx` (`colors.gradient1` to `colors.gradient5`).
  Every other screen uses standard Ionic components with no gradient or blur.
- **Colours come from one place.** Use `colors` in `src/types/Color.ts`, or an Ionic colour name such as `color="danger"`.
  No new hex value in a component or CSS file. White or black with opacity is allowed for overlays.
- **Status colours have fixed meanings** in status texts, buttons and toasts. `success`: up to date, or saved. `danger`: due, failed, or destructive.
- **Light theme only.** Do not add dark styles or enable the Ionic dark palettes.
- **Ionic type.** Use the default Ionic font and the `md` mode set in `src/App.tsx` on every platform.
- **Ionic spacing first.** On standard screens use classes such as `ion-padding-bottom` and `ion-margin`, not new pixel values.
- **No new emoji.** Only those in `emojisIcon` (`src/types/Icon.tsx`) stay. Every new icon comes from `ionicons/icons`.
- **Italian formats.** Show dates with `getDateToString`. Show km and cost with `toLocaleString('it-IT')`.

## Status cards on Home

- One card per maintenance type, built from its most recent maintenance.
- A card shows type, date, km, Comment and status, in that order. Tapping it opens the edit form.
- Status has two values: "Da fare" (`urgent`) and "Tutto sotto controllo" (`up-to-date`).
- Each status shows a side bar, an icon and a text together. Do not add a third status without a change to the alert logic.
- Due dates use the same card, below the maintenance ones, with type, date and status. They show without Maintenances too.
- The overall status shows one text: "Manutenzione necessaria", else "Scadenza da controllare", else "Stato veicolo ottimale". Without Maintenances only the second one can show.

## Notes

- A Note looks like a sheet of paper in Lista and on Home: a pale tint of `colors.warning`, a folded corner and a shadow, all from `src/ui/notePaper.ts`.
  Maintenance cards never use this look.
- On Home, one card titled "Ultima nota" stands above the status cards.
- In Lista, Notes and Maintenances share one list, newest date first, with the filters Tutto, Manutenzioni and Note. A tap on a Note shows its full text in place.
- The text of a Note is shown as text, with its line breaks, never as HTML.

## Forms

- Fields sit in an inset `IonList`, one `IonItem` each, bound with a react-hook-form `Controller`.
- An error appears right below its field, as an `IonNote` with `color="danger"`. It says in Italian what to fix.
- One submit button closes the form. It is full width and disabled while there are errors.

## Settings cards

- One `IonCard` per task: title, a short text, then block buttons with an icon in the `start` slot.
- A destructive button uses `color="danger"`. When to ask for confirmation is set in [SECURITY.md](SECURITY.md#what-must-hold).
- The result appears in an `IonToast`, `success` or `danger`.
  Exception: wrong rows of a CSV and wrong records of a backup appear in an `IonAlert`, one per line, because the user needs time to read what to fix.

## Known gaps

Do not copy these. Fix them when you touch the file.

- `src/ui/CardMaitenanceDetail.css` hard-codes its own greens, reds and orange instead of using `colors`.
- `src/ui/Loader.css` hard-codes the teal of `colors.gradient3`.

## Open decisions

- TODO: decide the green for status text. `colors.success` (`#2dd36f`) is too pale to read as text on a white card.
- TODO: decide whether external UI libraries and web fonts are banned. Today the app uses neither.
