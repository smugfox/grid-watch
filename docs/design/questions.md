# Questions for the build session

From the design session. Answer under each one.

1. **Can `Status` return its sentences separately?** The flag shows the margin as a huge number, then the reason repeats it: "7,483 MW below forecast capacity" followed by "Demand is 7,483 MW below forecast capacity." We'd like the alert or cause on its own, for example `reasonParts: { cause, margin }`, with `reason` kept as it is. Until then the design shows the full `reason`.
2. **Can the reason mention late data when an alert holds the level?** With EEA 3 active and data 25 minutes old, `reason` uses the old margin without saying so. The design adds a "Data is 25 minutes late" strip from `dataDelayed` and `asOf`, so this isn't blocking.
3. **Can the reason name both causes?** On Sep 1, 2022 at 5:00 pm PT the reason is "Flex Alert in effect until 9:00 pm PT. Demand is 7,483 MW below forecast capacity." That sounds comfortable. Without the alert, `getStatus` says the margin is forecast to fall to 1,568 MW at 6:05 pm PT, less than the 3,249 MW reserve requirement. That is the more useful fact, and the alert hides it. This fits with question 1.
4. **Who works out notable moments for the event log?** The API returns alerts only. The log also needs the demand peak, net demand peak, solar peak, demand passing capacity, demand response turning on, and level changes. All of them can come from `GridDay` and `getStatus`. Could `lib/` have a function like `getMoments(day, alerts, now)` that returns only what has happened by `now`?
