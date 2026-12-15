# Design direction

Status: decided Dec 15, 2026. Robin picked **C, in the "rising flag" version (C2)**.

## Decision

- Normal has no field, just large black type on near white.
- Tight fills the status flag with yellow.
- Emergency fills the flag with red at EEA 1, and the whole screen at EEA 2 and 3.
- This answers the risk listed under C below: tight still grabs attention, but emergency is clearly louder.
- Passed over: C1 (tight and emergency the same size) and C3 (the fill shows demand as a share of capacity, which can't work on days with no capacity forecast).

The rest of this file is the original proposal, kept for the record. The full rules are in `foundations.md`.

Three directions for the same job: answer "is the grid okay?" at a glance, stay quiet on calm days, and make stress unmistakable.

Decided already: one theme in v1. Token names should leave room for a second.

## The number people glance at

All three lead with the margin: forecast capacity minus demand. It moves with stress in a way demand doesn't.

- Normal, Jul 23, 2025, 3:00 pm PT: margin 38,352 MW, demand 25,793 MW
- Tight, Sep 1, 2022, 5:00 pm PT: margin 7,483 MW, demand 46,728 MW
- Emergency, Sep 6, 2022, 5:30 pm PT: margin 281 MW, demand 50,418 MW

The margin can go negative. It is unknown on 2020 days, which have no capacity forecast, so those days lead with demand.

## A. Mimic board (recommended)

**Mood.** A control room wall panel: matte, engraved, orderly. Grid operators long worked from mimic boards, wall diagrams of the system on plain panels.

**Light or dark.** Light, on a mid-light green-gray. Industrial control screens often use gray backgrounds so that color only appears when something is wrong. We take that rule literally.

**Type.** Barlow. Open license, tabular figures. Its designer drew on California's highway signs and license plates, and it reads like panel lettering.

**Density.** Medium. Hairline rules and aligned columns instead of floating cards.

**Escalation.** Color gains area.
- Normal: no status color at all. Outlined icon.
- Tight: the label bar fills amber. The rest stays gray.
- Emergency: the whole status field fills red, with white text and a solid icon.

**Risk.** Gray can look drab. It depends on precise type, spacing and charts.

## B. Night shift

**Mood.** An instrument panel after dark.

**Light or dark.** Dark green-black. It suits a wall display or a long evening watch.

**Type.** B612. Open license, drawn for Airbus cockpit screens. Every digit has the same width by default. Only two weights.

**Density.** High. Small type, more values in view.

**Escalation.** Light gains strength.
- Normal: soft off-white on dark.
- Tight: the label and number turn amber.
- Emergency: the status field flips to a bright panel with dark red text.

**Risk.** Dark is the expected look for an ops dashboard, so it's the hardest to make our own. Thin chart lines and 13 fuel colors are also harder to keep apart on it.

## C. Flag

**Mood.** A beach warning flag. Public, blunt, readable from across a room.

**Light or dark.** Light, near white, for the strongest contrast in daylight and on phones.

**Type.** Archivo, heavy and slightly condensed for the number. Open license, tabular figures.

**Density.** Low. One answer fills the first screen and detail sits below it.

**Escalation.** The status field becomes the flag.
- Normal: no field, just large black type.
- Tight: the whole field turns yellow.
- Emergency: the whole field turns red.

**Risk.** Tight is nearly as loud as emergency, which works against "don't cry wolf". It also reads more like a public notice than an ops tool.

## Original recommendation

Pick A. Its main rule, no color until something is wrong, is the product idea itself. It has three clear steps of intensity, so tight stays serious without sounding like an emergency. It also looks least like a stock dashboard, and the reason for that comes from the subject.

If A feels too quiet, borrow C's larger number, not its yellow field.

## Contrast of the draft colors

Measured with the WCAG 2.1 formula. AA needs 4.5 for body text.

- A: text 11.8, secondary text 5.9, tight 8.8, emergency 7.4
- B: text 13.0, secondary text 6.4, tight 10.3, emergency 7.6
- C: text 17.9, secondary text 6.3, tight 12.7, emergency 5.7

These colors are drafts. The foundations spec sets the final values, including delayed, charts and fuels.
