# GymTrack — Product Requirements

## Goal

Provide a professional, responsive, beginner-friendly strength-training tracker for a user aiming to build muscle. The interface uses a modern dark palette with black, charcoal, and neon-lime accents, and offers a light theme as an option.

## Dashboard

- Personalized greeting; current date and weekday.
- Today's workout routine and quick access to start or resume it.
- Weekly schedule, workout completion percentage, total completed workouts, and consistency/streak indicator.
- Premium-feeling fitness dashboard with smooth, reduced-motion-aware transitions and mobile-responsive navigation.

## Daily workout tracker

- Create, edit, delete, reorder or complete exercises. Track sets, reps, and weight; weight defaults to bodyweight/0 as appropriate.
- Seed beginner exercises: Bodyweight squats, Chest press, Lat pulldown, Seated rows, Dumbbell curls, Shoulder press, Plank. Include beginner-friendly sets/reps, concise safe-form instructions, and accessible exercise image/illustration presentation.
- Per-exercise completion state, session completion/save, live rest timer with configurable duration, and exercise instructions.
- Workout sessions and exercise performance persist after refresh.

## Weekly schedule

- Defaults: Monday Full Body Workout; Tuesday Rest; Wednesday Full Body Workout; Thursday Rest; Friday Full Body Workout; Saturday Walking or Sports; Sunday Rest.
- User can change each day, customize workout label/activity, and persist it.

## Progress and history

- Interactive Chart.js charts for exercise performance/strength over time and training activity.
- Workout history, personal records derived from logged workout performances, and monthly activity calendar.
- Progress is based on saved workout records and updates when a workout is saved.

## Nutrition

- Log and remove meals grouped under Breakfast, Lunch, Dinner, and Snacks.
- Track daily water intake with add/remove controls and persist it by date.
- Offer balanced, practical meal suggestions using Indian foods; clearly present as general suggestions, not medical advice.

## Profile and settings

- Editable name, age, fitness goal, training experience, and workout preferences.
- Dark/light theme, reminder controls, and user-configurable reminder time with graceful browser notification permission handling.
- Reset all GymTrack app data only after explicit confirmation.

## Navigation and persistence

- Sidebar navigation for Dashboard, Daily Workout, Weekly Schedule, Progress, Workout History, Nutrition, Profile, and Settings.
- Browser LocalStorage is the source of persistence; no backend/account required.
- Every visible interactive control has meaningful behavior and accessible feedback; provide empty states for new users.
- Deliver complete source in separate HTML, CSS, JavaScript files and simple run instructions.
