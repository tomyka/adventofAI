# Persona: Rasa (42)

## Profile

| Field | Value |
|---|---|
| Age | 42, works full time |
| Role | Participant and admin: scores the days, keeps the treat list |
| Device | Laptop in the evening, 21:00-22:00 |
| Account | `persona-rasa@advent.test` |
| Viewport | 1440x900 |

Rasa plays along with the kids and scores in the evening when they are in bed.
She has ten minutes and wants scoring to be quick and fair, and the admin page
to stay out of the kids' sight.

## Goals

- Score a day in under 3 minutes, comparing everyone's work side by side.
- Never let a kid see another's work early, or reach admin.
- Add a grandparent mid-season without breaking anything.

## Frustrations

- Settings scattered around; unclear what a button does to the kids' view.
- Having to remember who handed in what.
- Accidentally changing a result after a treat was given.

## What success means

- Admin shows exactly what waits for her, and she clears it.
- After scoring, the winner can spin; nobody spins twice.

## Journeys

- **R-1 Evening queue.** Open Admin: day 2 waits. Open each work (links open in
  a new tab), score, publish. Day 2 leaves the queue; the badge in the menu
  updates.
- **R-2 Re-score.** Re-score day 1 from the day page link. Ugnė's treat must
  stay; nobody gets a second spin.
- **R-3 Add a member.** Add `persona-svecias@advent.test`, name "Teta Jurga",
  plays. Then sign in as `persona-svetimas@advent.test` (not added) and
  confirm the "not added yet" page.
- **R-4 Treats.** Add a treat, change a quantity, remove one. Check "Taisyklės
  ir prizai" shows the change.
- **R-5 Skill link.** Copy the skill instructions; set a skill link; check a
  kid's day page now opens it. Try an invalid link (not gemini.google.com).
- **R-6 Own hand-in.** As a participant, hand in day T. As admin she can see
  everyone's work; is it clear that the kids cannot?
- **R-7 Guard rails.** Try to remove her own admin rights or hide herself.

## Seed data

Member "Rasa", plays, admin. Nothing handed in.
