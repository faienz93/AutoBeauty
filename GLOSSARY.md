# AutoBeauty

The language of a private owner's car maintenance: what was done to the car, and how far it has travelled.

## Language

**Maintenance** (UI: Manutenzione):
A job already done on the car, with a type, a date, the km at that time, a cost and an optional Comment. A cost of 0 means free or unknown.
_Avoid_: Item, intervention, expense

**Manual km** (UI: KM manuale):
The odometer reading the user enters by hand, with its date. It is separate from the km of any Maintenance.
_Avoid_: Last km, current km

**Comment** (UI: Commento):
The optional short text of a Maintenance, about that job. It exists only as part of its Maintenance.
_Avoid_: Note, description

**Note** (UI: Nota):
A free text about the car that the user writes to read again later. It belongs to no Maintenance and never causes an alert.
_Avoid_: Appunto, car note, comment, memo, reminder

**Due date** (UI: Scadenza):
The day by which the road tax (Bollo) or the insurance (Assicurazione) must be renewed. There is at most one per type, without an amount or a history, and it causes an alert.
_Avoid_: Deadline, expiry, reminder, payment

**Cloud backup** (UI: Backup su cloud):
A copy of the Maintenances, the Manual km, the Notes and the Due dates that the user saves by hand in their own Google Drive and can restore on a phone. There is one per Google account, and each save replaces the previous one.
_Avoid_: Sync, synchronisation, cloud data
