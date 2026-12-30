# AutoBeauty

The language of a private owner's car maintenance: what was done to the car, and how far it has travelled.

## Language

**Maintenance** (UI: Manutenzione):
A job already done on the car, with a type, a date, the km at that time, a cost and an optional note. A cost of 0 means free or unknown.
_Avoid_: Item, intervention, expense

**Manual km** (UI: KM manuale):
The odometer reading the user enters by hand, with its date. It is separate from the km of any Maintenance.
_Avoid_: Last km, current km

**Cloud backup** (UI: Backup su cloud):
A copy of the Maintenances and the Manual km that the user saves by hand in their own Google Drive and can restore on a phone. There is one per Google account, and each save replaces the previous one.
_Avoid_: Sync, synchronisation, cloud data
