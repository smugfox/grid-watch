# Questions for the build session

From the design session. Answer under each one.

1. **Can `Status` return its sentences separately?** The flag shows the margin as a huge number, then the reason repeats it: "7,483 MW below forecast capacity" followed by "Demand is 7,483 MW below forecast capacity." We'd like the alert or cause on its own, for example `reasonParts: { cause, margin }`, with `reason` kept as it is. Until then the design shows the full `reason`.
2. **Can the reason mention late data when an alert holds the level?** With EEA 3 active and data 25 minutes old, `reason` uses the old margin without saying so. The design adds a "Data is 25 minutes late" strip from `dataDelayed` and `asOf`, so this isn't blocking.
