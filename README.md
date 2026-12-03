# AI advento kalendorius

24-day advent calendar (in Lithuanian) that teaches kids aged 11-14 (and one parent) to create with AI: prompts, stories, pictures, websites and games, with a built-in AI workshop: Gemini runs inside each day, the generated pages preview in a sandboxed frame and can be submitted directly.

Each day all three contestants get the same task, submit their work, a parent scores it (4 criteria, 1-5 each, +2 bonus), and the day's winner spins a wheel for a random treat from the parent's list.

## Use

Open the site: https://tomyka.github.io/adventofAI/

- Doors unlock by date (December 1-24). Parents can unlock all in "Tėvams".
- Parent mode is protected by a simple PIN (kid-proofing only, not security).
- Progress is stored in the browser's localStorage, so use one family device.

## Run locally

Single static file, no build:

```sh
open index.html
```

## AI workshop setup

1. Get a free API key at https://aistudio.google.com ("Get API key").
2. Open the site, go to "Tėvams", enter parent mode (PIN), paste the key, press "Patikrinti", pick a model and save.

The key is stored only in that browser's localStorage and is sent only to Google. Generated pages run in an iframe with `sandbox="allow-scripts allow-modals"`, so they cannot read the key or the calendar data.
