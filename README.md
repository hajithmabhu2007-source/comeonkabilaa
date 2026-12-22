# GymTrack

GymTrack is a responsive, beginner-friendly muscle-building workout tracker built with HTML5, CSS3, and JavaScript. It runs without an account or application backend; profile, schedule, sessions, exercise logs, meals, water, reminders, and theme settings are stored in the browser's LocalStorage.

## Run it

The source has no build step or package dependencies. From this folder, run:

```bash
python3 -m http.server 3000 --bind 0.0.0.0
```

Open `http://localhost:3000` in a modern browser. Chart.js is loaded from jsDelivr, so interactive charts require an internet connection; workout logging and other local features continue to work without the chart library. A simple static server is recommended over opening the HTML file directly.

To run the built-in logic tests with Node.js 18 or newer:

```bash
node --test tests/app.test.js
```

## What's included

- Dashboard with today's routine, workout completion, weekly goal, streak, and schedule strip.
- Editable full-body workout sessions with the seven beginner movements, illustrated exercise cards, sets/reps/weight fields, form instructions, completion status, a rest timer, and save/history actions.
- Customizable Monday–Sunday schedule, with the requested full-body/rest/walking defaults.
- Progress charts based on saved workouts, a workout activity calendar, personal records, and session history.
- Meal logging by breakfast/lunch/dinner/snacks, water intake, and balanced Indian-food suggestions.
- Editable profile, dark/light theme, browser reminder preference, and a confirmation-protected reset.

## Reminders and privacy

A reminder is checked while the GymTrack page is open; the browser does not run a reminder in the background after the page is closed. If supported and permitted, the app also sends a desktop notification. Data stays in this browser's LocalStorage and is not synced to another browser or device. Clearing browser site data removes it.
