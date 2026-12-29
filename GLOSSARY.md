# AutoBeauty

The language of a private owner's car maintenance: what was done to the car, and how far it has travelled.

## Language

**Maintenance** (UI: Manutenzione):
A job already done on the car, with a type, a date, the km at that time, a cost and an optional note. A cost of 0 means free or unknown.
_Avoid_: Item, intervention, expense

**Manual km** (UI: KM manuale):
The odometer reading the user enters by hand, with its date. It is separate from the km of any Maintenance.
_Avoid_: Last km, current km
