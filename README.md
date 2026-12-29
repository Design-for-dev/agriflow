# AgriFlow

A working design prototype: one shared order that farmers, a co-op and buyers can all trust, from listing to payment.

Five people use the same order, and what one of them does shows up for the others:

| Who | What they do | Made for |
|---|---|---|
| Meera, co-op manager | Takes orders, picks centres, watches the money | Laptop |
| Farah, centre manager | Asks farms, solves shortages, checks quality | Laptop |
| Arun, collection staff | Checks, weighs and photographs every load | Phone |
| Suresh, farmer | Answers by voice or buttons, sees harvests and payments | Phone |
| XYZ, buyer | Orders ahead, checks deliveries, signs and pays | Laptop |

Lakshmi, a farmer without a smartphone, gets the same questions as a keypad call.

## Try it

Start on the first page and follow one of the two stories:

1. **A new order.** XYZ orders 485 kg. One crop is 15 kg short, so Meera brings it from another centre.
2. **When supply falls short.** Two days before pickup a farm has nothing ready, and 30 kg of tomatoes are missing.

The dark bar at the top belongs to the prototype. It switches person, moves the story to another day, starts problems such as a late van, and starts again.

## Watch the walkthrough

Open `#/presentation`. It plays like a video, with clips recorded from this prototype.

- **Full, 17 minutes:** the research, both stories, and all 38 problems. Each one shows the evidence, the solution on screen, what to measure, and what it could do for the business
- **Short, 4 minutes, with a voice-over:** the shortage story and four of the biggest problems

Space pauses, the arrow keys change scene, M turns the sound off, and Chapters jumps to any problem. It says plainly what is only partly solved, and what was left for later. The voice is made on the computer with Kokoro, the open voice model that [VoiceMode](https://github.com/mbailey/voicemode) uses. Its words are in `recording/narration-short.json`.

## Run it

```bash
npm install
npm run dev
```

`npm run build` makes a static site in `dist/`. It needs no server and works from any folder. A push to `main` publishes it to GitHub Pages, once Pages is set to use GitHub Actions.

The scripts in `recording/` made the clips. They drive the built prototype with Playwright, and need ffmpeg.

## Made with

React, TypeScript, Vite, Tailwind CSS, [shadcn/ui](https://ui.shadcn.com), Motion and Zustand. Everything is kept in the browser, and nothing is sent anywhere.

## Please note

This is a design prototype. The people, companies, prices and amounts are made up, and nothing has been tested with real users yet. Photos are from [Unsplash](https://unsplash.com). The Marathi and Hindi texts still need a check by native speakers.
