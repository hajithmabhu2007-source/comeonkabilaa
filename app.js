(() => {
  'use strict';

  const STORAGE_KEY = 'gymtrack.data.v1';
  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DEFAULT_SCHEDULE = {
    1: { type: 'strength', label: 'Full Body Workout' },
    2: { type: 'rest', label: 'Rest' },
    3: { type: 'strength', label: 'Full Body Workout' },
    4: { type: 'rest', label: 'Rest' },
    5: { type: 'strength', label: 'Full Body Workout' },
    6: { type: 'active', label: 'Walking or Sports' },
    0: { type: 'rest', label: 'Rest' }
  };
  const EXERCISE_LIBRARY = [
    { name: 'Bodyweight squats', muscle: 'QUADS · GLUTES', sets: 3, reps: '10–12', weight: 0, art: 'squat', instructions: 'Stand with feet around shoulder-width apart. Brace your middle, sit your hips back and down, and keep your knees tracking over your toes. Use a comfortable depth, then press through your whole foot to stand.' },
    { name: 'Chest press', muscle: 'CHEST · TRICEPS', sets: 3, reps: '8–12', weight: 0, art: 'press', instructions: 'Set the seat so the handles are around mid-chest. Keep your feet planted and shoulder blades gently back. Press smoothly without locking your elbows; return with control. Ask gym staff to help set the machine.' },
    { name: 'Lat pulldown', muscle: 'BACK · LATS', sets: 3, reps: '8–12', weight: 0, art: 'pulldown', instructions: 'Sit tall and secure your thighs beneath the pad. Hold the bar slightly wider than shoulder width. Pull toward your upper chest by driving elbows down, pause briefly, and return slowly without swinging.' },
    { name: 'Seated rows', muscle: 'BACK · BICEPS', sets: 3, reps: '10–12', weight: 0, art: 'row', instructions: 'Sit upright with a soft bend in your knees. Pull the handle toward your lower ribs while keeping your torso steady and shoulders relaxed. Squeeze your shoulder blades gently; extend your arms with control.' },
    { name: 'Dumbbell curls', muscle: 'BICEPS', sets: 3, reps: '10–12', weight: 0, art: 'curl', instructions: 'Stand tall with a light dumbbell in each hand and elbows near your sides. Curl without swinging, pause near shoulder height, then lower slowly. Choose a weight you can control for every rep.' },
    { name: 'Shoulder press', muscle: 'SHOULDERS · TRICEPS', sets: 3, reps: '8–10', weight: 0, art: 'shoulder', instructions: 'Adjust the seat so the handles begin near shoulder height. Keep your back against the pad and feet grounded. Press overhead in a smooth path, stopping before your elbows lock, then lower under control.' },
    { name: 'Plank', muscle: 'CORE', sets: 3, reps: '20–30 sec', weight: 0, art: 'plank', instructions: 'Place forearms on the floor with elbows under shoulders. Extend your legs and keep a straight line from head to heels. Brace gently, breathe normally, and stop the set if your lower back sags.' }
  ];
  const DEFAULT_MEALS = [
    { type: 'Breakfast', title: 'Egg bhurji + whole-wheat roti', note: 'Protein + slow-release carbs', icon: '🍳' },
    { type: 'Lunch', title: 'Dal, brown rice + paneer', note: 'Balanced vegetarian plate', icon: '🥗' },
    { type: 'Dinner', title: 'Grilled chicken + sabzi', note: 'Protein with vegetables', icon: '🍲' },
    { type: 'Snacks', title: 'Curd, banana + roasted chana', note: 'A simple training-day snack', icon: '🥣' }
  ];

  function localISODate(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function createDefaultState() {
    return {
      version: 1,
      profile: { name: 'Athlete', age: '', goal: 'Build muscle', experience: 'Beginner', preferences: '3 strength sessions per week · gym access' },
      schedule: structuredCloneSafe(DEFAULT_SCHEDULE),
      activeSession: null,
      workouts: [],
      nutrition: {},
      theme: 'dark',
      reminder: { enabled: false, time: '18:00', lastFired: '' }
    };
  }
  function structuredCloneSafe(value) { return JSON.parse(JSON.stringify(value)); }
  function normalizeState(input) {
    const base = createDefaultState();
    if (!input || typeof input !== 'object') return base;
    const result = { ...base, ...input };
    result.profile = { ...base.profile, ...(input.profile || {}) };
    result.schedule = { ...base.schedule };
    for (const day of DAY_ORDER) {
      const item = input.schedule?.[day];
      if (typeof item === 'string') result.schedule[day] = { type: item === 'Rest' ? 'rest' : item === 'Walking or Sports' ? 'active' : 'strength', label: item };
      else if (item && typeof item === 'object') result.schedule[day] = { ...base.schedule[day], ...item };
    }
    result.workouts = Array.isArray(input.workouts) ? input.workouts.filter(w => w && typeof w === 'object' && typeof w.date === 'string' && Array.isArray(w.exercises)).map(w => ({ ...w, exercises: w.exercises.filter(ex => ex && typeof ex === 'object') })) : [];
    result.nutrition = input.nutrition && typeof input.nutrition === 'object' ? input.nutrition : {};
    result.reminder = { ...base.reminder, ...(input.reminder || {}) };
    result.theme = input.theme === 'light' ? 'light' : 'dark';
    if (!result.activeSession || typeof result.activeSession !== 'object' || result.activeSession.date !== localISODate() || !Array.isArray(result.activeSession.exercises)) result.activeSession = null;
    else result.activeSession.exercises = result.activeSession.exercises.filter(ex => ex && typeof ex === 'object');
    return result;
  }
  function calcCompletion(completed, total) {
    return total > 0 ? Math.round(Math.min(1, Math.max(0, completed / total)) * 100) : 0;
  }
  function getWeekStart(date) {
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const shift = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - shift);
    return start;
  }
  function getStreak(workouts, today = new Date()) {
    const dates = new Set((workouts || []).map(w => w.date));
    let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!dates.has(localISODate(cursor))) cursor.setDate(cursor.getDate() - 1);
    let streak = 0;
    while (dates.has(localISODate(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
    return streak;
  }
  function calculatePersonalRecords(workouts) {
    const records = {};
    for (const workout of workouts || []) {
      for (const ex of workout.exercises || []) {
        const key = String(ex.name || 'Exercise');
        const weight = Number(ex.weight) || 0;
        if (!records[key] || weight > records[key].weight) records[key] = { weight, date: workout.date, reps: ex.reps, sets: ex.sets };
      }
    }
    return records;
  }
  function volumeForExercise(ex) {
    const sets = Number(ex.sets) || 0;
    const reps = parseInt(String(ex.reps || '').match(/\d+/)?.[0] || '0', 10);
    return sets * reps * (Number(ex.weight) || 0);
  }

  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  if (!isBrowser) {
    if (typeof module !== 'undefined') module.exports = { localISODate, createDefaultState, normalizeState, calcCompletion, getWeekStart, getStreak, calculatePersonalRecords, volumeForExercise };
    return;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  let state = (() => {
    try { return normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY))); }
    catch (_) { return createDefaultState(); }
  })();
  let currentView = 'dashboard';
  let timerRemaining = 90;
  let timerInitial = 90;
  let timerHandle = null;
  let reminderHandle = null;
  let monthOffset = 0;
  let chartInstances = [];

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    workout: '<path d="M6 5v14M3 8v8M18 5v14M21 8v8M6 12h12"/>',
    schedule: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2"/>',
    progress: '<path d="M3 3v18h18M7 14l4-4 4 3 6-7"/><path d="M17 6h4v4"/>',
    history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    nutrition: '<path d="M6 3v7M3 3v4a3 3 0 0 0 6 0V3M6 10v11M16 3c-2 2-3 4-3 7v2h5V3M15 12v9"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.1.9-1.1 1.9-1.4-.5a7.7 7.7 0 0 1-1.6.9l-.3 1.5h-2.2l-.3-1.5a7.7 7.7 0 0 1-1.6-.9l-1.4.5-1.1-1.9 1.1-.9a7.5 7.5 0 0 1 0-1.9l-1.1-.9 1.1-1.9 1.4.5a7.7 7.7 0 0 1 1.6-.9l.3-1.5h2.2l.3 1.5a7.7 7.7 0 0 1 1.6.9l1.4-.5 1.1 1.9-1.1.9a7.5 7.5 0 0 1 0 1.9Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    fire: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 3-1 4-2 4 0-5-2-8-5-10 1 5-4 7-4 13 0 4 3 7 8 7Z"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    moon: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
    bell: '<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    edit: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-4-7-13-7-13S5 11 5 15a7 7 0 0 0 7 7Z"/>',
    medal: '<circle cx="12" cy="8" r="6"/><path d="m8.2 13-1.3 8 5.1-2.7 5.1 2.7-1.3-8"/>',
    bolt: '<path d="m13 2-3 9h7l-6 11 1-9H5l8-11Z"/>'
  };
  function icon(name, cls = '') { return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.bolt}</svg>`; }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (_) { toast('Could not save locally. Check this browser’s storage settings.', true); }
  }
  function toast(message, error = false) {
    const region = $('#toastRegion');
    const el = document.createElement('div');
    el.className = `toast${error ? ' error' : ''}`;
    el.textContent = message;
    region.appendChild(el);
    window.setTimeout(() => el.remove(), 3300);
  }
  function todaySchedule() { return state.schedule[new Date().getDay()] || DEFAULT_SCHEDULE[new Date().getDay()]; }
  function greetingName() { return (state.profile.name || 'Athlete').trim().split(/\s+/)[0] || 'Athlete'; }
  function formatDate(date = new Date(), options = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }) { return new Intl.DateTimeFormat(undefined, options).format(date); }
  function formatShortDate(iso) { const date = new Date(`${iso}T12:00:00`); return formatDate(date, { month: 'short', day: 'numeric' }); }
  function formatDuration(seconds) { const n = Math.max(0, Number(seconds) || 0); return `${Math.floor(n / 60)} min`; }
  function newExercise(template) { return { id: `ex-${Math.random().toString(36).slice(2, 10)}`, name: template.name, muscle: template.muscle || 'FULL BODY', sets: Number(template.sets) || 3, reps: String(template.reps || '10'), weight: Number(template.weight) || 0, art: template.art || 'custom', instructions: template.instructions || 'Use a comfortable range of motion and move with control.', done: false }; }
  function defaultExercises() { return EXERCISE_LIBRARY.map(x => newExercise(x)); }
  function isoDayWeek(date = new Date()) { return ((date.getDay() + 6) % 7); }
  function weekWorkouts(date = new Date()) {
    const start = localISODate(getWeekStart(date));
    const endDate = new Date(getWeekStart(date)); endDate.setDate(endDate.getDate() + 6);
    const end = localISODate(endDate);
    return state.workouts.filter(w => w.date >= start && w.date <= end);
  }
  function workoutsForLast7() {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); days.push({ date: localISODate(d), label: DAY_SHORT[d.getDay()], done: state.workouts.some(w => w.date === localISODate(d)) }); }
    return days;
  }
  function currentWorkout() { return state.activeSession && state.activeSession.date === localISODate() ? state.activeSession : null; }
  function completedToday() { return state.workouts.filter(w => w.date === localISODate()).length; }
  function totalCompleted() { return state.workouts.length; }
  function weeklyPercent() { return calcCompletion(Math.min(weekWorkouts().length, 3), 3); }
  function iconArt(type, label) {
    const poses = {
      squat: '<circle cx="32" cy="12" r="5"/><path d="m30 18-8 12 9 7m1-18 10 9-4 8m-14-4-8 8m29-11-6 14m-27-3h12m13 3h11M19 30h23"/>',
      press: '<circle cx="32" cy="14" r="5"/><path d="M29 20v17m0-13-10 8m12-10 9 5m-11 10-7 13m9-13 9 13M11 20h10m22 0h10M14 16v9m36-9v9M7 20h3m38 0h3"/>',
      pulldown: '<circle cx="31" cy="15" r="5"/><path d="M28 21v13m0-8-9 8m12-11 9 10m-11 1-7 14m9-14 9 14M8 8h46M14 8v7m34-7v7M31 9v6"/>',
      row: '<circle cx="31" cy="15" r="5"/><path d="M28 21v14m0-9-9 9m12-12 10 7m-13 5-7 12m9-12 9 12M10 45h44M17 41v8m36-8v8M41 33h12"/>',
      curl: '<circle cx="31" cy="13" r="5"/><path d="M28 19v18m0-12-10 11m13-11 8 6m-11 6-7 14m9-14 9 14m2-17v12m-3-10h6"/>',
      shoulder: '<circle cx="31" cy="18" r="5"/><path d="M28 24v13m0-9-12-7m14 7 12-7m-14 16-7 13m9-13 8 13m-27-31v-9m37 9v-9m-40 0h6m34 0h6"/>',
      plank: '<circle cx="20" cy="24" r="4"/><path d="m24 25 13 2 12-2m-23 1-8 11m9-11 4 12m-5-10 10 10m6-11 9 9M11 39h16m16 0h12"/>',
      custom: '<circle cx="32" cy="15" r="5"/><path d="M29 21v16m0-11-10 9m13-9 10 9m-13 2-7 13m9-13 9 13"/>'
    };
    return `<svg viewBox="0 0 64 64" role="img" aria-label="Illustration of ${esc(label)}"><circle cx="32" cy="32" r="27" fill="rgba(182,242,58,.04)" stroke="rgba(182,242,58,.16)" stroke-width="1"/><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${poses[type] || poses.custom}</g></svg>`;
  }

  const VIEW_META = {
    dashboard: ['OVERVIEW', 'Your training, at a glance', 'A steady plan beats a perfect plan. Let’s build strength, one session at a time.'],
    workout: ['TODAY’S SESSION', 'Daily workout', 'Keep it simple. Focus on good form, controlled reps, and showing up.'],
    schedule: ['YOUR ROUTINE', 'Weekly schedule', 'Shape your week around the rhythm that works for you.'],
    progress: ['THE LONG GAME', 'Progress tracker', 'Every session counts. Strength grows one week at a time.'],
    history: ['YOUR TRAINING LOG', 'Workout history', 'A record of the work you have put in.'],
    nutrition: ['FUEL & RECOVER', 'Nutrition tracker', 'Simple meal notes and steady hydration to support your training.'],
    profile: ['YOUR BASELINE', 'Your profile', 'Make GymTrack feel like your training space.'],
    settings: ['PREFERENCES', 'Settings', 'Tune your theme, reminders, and personal data controls.']
  };
  function renderHeading() {
    const [eyebrow, title, subtitle] = VIEW_META[currentView];
    let actions = '';
    if (currentView === 'workout' && !currentWorkout()) actions = `<button class="btn btn-primary" data-action="start-workout">${icon('plus')}Start today’s workout</button>`;
    if (currentView === 'workout' && currentWorkout()) actions = `<button class="btn btn-primary" data-action="save-workout">${icon('check')}Save workout</button>`;
    if (currentView === 'history') actions = `<button class="btn btn-quiet" data-view="workout">${icon('plus')}Log a workout</button>`;
    if (currentView === 'nutrition') actions = `<button class="btn btn-primary" data-action="add-meal">${icon('plus')}Log a meal</button>`;
    if (currentView === 'schedule') actions = `<button class="btn btn-quiet" data-action="restore-schedule">Restore default</button>`;
    $('#viewHeading').innerHTML = `<div><div class="eyebrow">${esc(eyebrow)}</div><h1 class="view-title">${esc(title)}</h1><p class="view-subtitle">${esc(subtitle)}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}`;
  }
  function renderNav() {
    const nav = [
      ['dashboard', 'Dashboard'], ['workout', 'Daily Workout'], ['schedule', 'Weekly Schedule'],
      ['progress', 'Progress'], ['history', 'Workout History'], ['nutrition', 'Nutrition'],
      ['profile', 'Profile'], ['settings', 'Settings']
    ];
    $('#mainNav').innerHTML = nav.map(([key, label]) => `<button type="button" class="nav-link${currentView === key ? ' active' : ''}" data-view="${key}"${currentView === key ? ' aria-current="page"' : ''}>${icon(key)}<span>${label}</span>${key === 'workout' && currentWorkout() ? '<span class="nav-count">IN PROGRESS</span>' : ''}</button>`).join('');
    const name = state.profile.name || 'Athlete';
    $('#sidebarName').textContent = name;
    $('#topName').textContent = name;
    $('#sidebarAvatar').textContent = name.trim().charAt(0).toUpperCase() || 'A';
    $('#topAvatar').textContent = name.trim().charAt(0).toUpperCase() || 'A';
    $('#sidebarProfile').innerHTML = `<span class="profile-status"></span><span><strong>${esc(state.profile.goal || 'Build strength')}</strong><small>${esc(state.profile.experience || 'Beginner')} training mode</small></span>`;
    $('#topbarDate').textContent = formatDate(new Date(), { month: 'short', day: 'numeric' }).toUpperCase();
    $('#reminderDot').classList.toggle('off', !state.reminder.enabled);
    $('#themeToggle').innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon');
    $('#themeToggle').setAttribute('aria-label', state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
  function applyTheme() { document.documentElement.dataset.theme = state.theme; }
  function render() {
    applyTheme();
    renderNav();
    renderHeading();
    const content = $('#appContent');
    content.innerHTML = ({
      dashboard: renderDashboard,
      workout: renderWorkout,
      schedule: renderSchedule,
      progress: renderProgress,
      history: renderHistory,
      nutrition: renderNutrition,
      profile: renderProfile,
      settings: renderSettings
    }[currentView] || renderDashboard)();
    if (currentView === 'progress') renderCharts();
  }
  function renderDashboard() {
    const today = new Date();
    const schedule = todaySchedule();
    const session = currentWorkout();
    const todayDone = completedToday() > 0;
    const completed = session ? session.exercises.filter(x => x.done).length : todayDone ? 1 : 0;
    const total = session ? session.exercises.length : 1;
    const todayPct = session ? calcCompletion(completed, total) : todayDone ? 100 : 0;
    const isRest = schedule.type === 'rest';
    const workoutTitle = isRest ? 'A day to reset' : schedule.label;
    const workoutSub = isRest ? 'Rest and recovery are part of getting stronger.' : schedule.type === 'active' ? 'Light movement keeps the habit moving.' : `${schedule.label} · beginner-friendly full body`;
    const previewExercises = (session ? session.exercises : defaultExercises()).slice(0, 4);
    const days = workoutsForLast7();
    const weekStrip = DAY_ORDER.map(day => {
      const d = new Date(getWeekStart(today)); d.setDate(d.getDate() + ((day + 6) % 7));
      const dateStr = localISODate(d);
      const isToday = dateStr === localISODate(today);
      const done = state.workouts.some(w => w.date === dateStr);
      const planned = state.schedule[day]?.type !== 'rest';
      return `<div class="week-day${isToday ? ' today' : ''}"><span class="day-short">${DAY_SHORT[day]}</span><strong class="day-number">${d.getDate()}</strong><i class="day-mark${done ? ' completed' : planned ? ' planned' : ''}"></i><div class="day-status">${done ? 'Done' : state.schedule[day]?.type === 'rest' ? 'Rest' : 'Plan'}</div></div>`;
    }).join('');
    return `<div class="grid dashboard-grid">
      <div class="stack">
        <section class="welcome-banner"><div class="banner-copy"><div class="banner-day">${esc(formatDate(today, { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase())}</div><h2 class="banner-title">Small sessions.<br><span class="highlight">Real strength, ${esc(greetingName())}.</span></h2><p>Today is a fresh chance to show up for yourself. Keep the reps smooth and the effort steady.</p><button class="btn btn-primary" data-action="${session ? 'go-workout' : 'start-workout'}">${icon(session ? 'arrow' : 'plus')}${session ? 'Resume workout' : todayDone ? 'Log another session' : isRest ? 'Start an extra session' : 'Start today’s workout'}</button></div><div class="banner-motif" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="25"/><path d="M18 50h64M50 18v64M29 29l42 42M71 29 29 71"/><path d="M50 38v24m-12-12h24" stroke-width="3"/></svg></div></section>
        <div class="grid stat-grid">
          <div class="stat-card"><div class="stat-top"><span>WORKOUTS THIS WEEK</span><span class="stat-icon">${icon('workout')}</span></div><div class="stat-value">${weekWorkouts().length}<small> / 3</small></div><div class="stat-foot">${weekWorkouts().length >= 3 ? 'Weekly rhythm reached' : `${3 - Math.min(3, weekWorkouts().length)} more to your weekly rhythm`}</div><div class="mini-bars">${[0,1,2,3,4,5,6].map(i => `<i style="height:${[7,12,9,16,12,18,14][i]}px;opacity:${i < weekWorkouts().length ? .95 : .28}"></i>`).join('')}</div></div>
          <div class="stat-card"><div class="stat-top"><span>ALL-TIME SESSIONS</span><span class="stat-icon">${icon('fire')}</span></div><div class="stat-value">${totalCompleted()}</div><div class="stat-foot">${totalCompleted() ? 'Every session is a win' : 'Your first one starts today'}</div><div class="stat-foot mono" style="margin-top:9px;color:var(--accent)">KEEP THE MOMENTUM</div></div>
          <div class="stat-card"><div class="stat-top"><span>TODAY’S COMPLETION</span><span class="stat-icon">${icon('check')}</span></div><div class="stat-value">${todayPct}<small>%</small></div><div class="stat-foot">${session ? `${completed} of ${total} exercises complete` : todayDone ? 'Workout logged for today' : isRest ? 'Recovery counts, too' : 'Ready when you are'}</div><div class="progress-track" style="margin-top:10px"><span style="width:${todayPct}%"></span></div></div>
        </div>
        <section class="card today-workout"><div class="card-heading"><div><h2 class="card-title">Today’s routine</h2><p class="card-note">A beginner-friendly plan built for consistency</p></div><button class="text-link" data-view="workout">${session ? 'Resume' : 'Open workout'} ${icon('arrow')}</button></div><div class="workout-progress"><span style="width:${todayPct}%"></span></div><div class="workout-summary"><div><h3>${esc(workoutTitle)}</h3><p>${esc(workoutSub)}</p></div><span class="badge">${esc(schedule.type === 'rest' ? 'RECOVERY' : schedule.type === 'active' ? 'ACTIVE DAY' : 'STRENGTH')}</span></div><div class="exercise-preview-list">${previewExercises.map((ex, i) => `<div class="exercise-preview"><span class="exercise-mini-art">${iconArt(ex.art, ex.name)}</span><span><strong>${esc(ex.name)}</strong><small>${esc(ex.sets)} sets · ${esc(ex.reps)} reps</small></span><span class="exercise-state">${ex.done ? '✓ Done' : '—'}</span></div>`).join('')}</div><div class="workout-card-bottom"><span>${session ? `${session.exercises.length} exercises · ${completed} complete` : isRest ? 'Your next strength day is on the schedule' : `${previewExercises.length} of ${EXERCISE_LIBRARY.length} exercises shown`}</span><button class="btn btn-sm ${todayPct === 100 ? '' : 'btn-primary'}" data-action="${session ? 'go-workout' : 'start-workout'}">${session ? 'Continue session' : 'Begin workout'}</button></div></section>
        <section class="card week-card"><div class="card-heading"><div><h2 class="card-title">This week</h2><p class="card-note">Your plan, one day at a time</p></div><button class="text-link" data-view="schedule">Edit plan ${icon('arrow')}</button></div><div class="week-strip">${weekStrip}</div></section>
      </div>
      <aside class="stack dashboard-side">
        <section class="card"><div class="card-heading"><div><h2 class="card-title">Consistency tracker</h2><p class="card-note">Your last 7 days</p></div><span class="stat-icon">${icon('fire')}</span></div><div style="display:flex;align-items:baseline;gap:6px"><strong style="font-size:28px;letter-spacing:-1px">${getStreak(state.workouts)}</strong><span style="color:var(--muted);font-size:10px">day streak</span></div><div class="streak-visual">${days.map((d, i) => `<div class="streak-item${d.done ? ' done' : i === 6 ? ' today' : ''}"><i>${d.done ? '✓' : '·'}</i><span>${d.label}</span></div>`).join('')}</div><p class="card-note">${getStreak(state.workouts) ? 'Nice rhythm. Keep it comfortable and consistent.' : 'Log a workout to start your consistency streak.'}</p></section>
        <section class="card"><div class="card-heading"><div><h2 class="card-title">Weekly goal</h2><p class="card-note">A steady 3-day strength rhythm</p></div><span class="kicker">${weeklyPercent()}%</span></div><div class="progress-track" style="height:7px;margin:18px 0 10px"><span style="width:${weeklyPercent()}%"></span></div><div style="display:flex;justify-content:space-between;color:var(--muted);font-size:9px"><span>${Math.min(weekWorkouts().length, 3)} sessions done</span><span>3 sessions</span></div><div style="margin-top:14px;padding-top:13px;border-top:1px solid var(--line-soft);display:flex;gap:9px;align-items:center"><span class="stat-icon" style="color:var(--blue)">${icon('clock')}</span><span><strong style="display:block;font-size:10px">${state.reminder.enabled ? `Reminder · ${esc(state.reminder.time)}` : 'A reminder can help'}</strong><small style="color:var(--muted);font-size:9px">${state.reminder.enabled ? 'We’ll nudge you while GymTrack is open.' : 'Set a gentle nudge for your next session.'}</small></span></div><button class="text-link" data-view="settings" style="margin-top:9px">${state.reminder.enabled ? 'Manage reminder' : 'Set reminder'} ${icon('arrow')}</button></section>
        <section class="card"><div class="card-heading"><div><h2 class="card-title">Training note</h2><p class="card-note">A beginner’s reminder</p></div>${icon('bolt')}</div><p style="font-size:11px;margin:0;color:var(--muted)">Leave a few good reps in reserve, especially while you’re learning a movement. Good form is progress.</p></section>
      </aside>
    </div>`;
  }
  function renderExerciseCard(ex, index, editable = true) {
    const completed = ex.done ? ' is-complete' : '';
    return `<article class="exercise-card${completed}" data-exercise-card="${esc(ex.id)}"><div class="exercise-art">${iconArt(ex.art, ex.name)}<span class="art-number">EX ${String(index + 1).padStart(2, '0')}</span></div><div class="exercise-details"><div class="exercise-top"><div><h3 class="exercise-name">${esc(ex.name)}</h3><span class="exercise-muscle">${esc(ex.muscle || 'FULL BODY')}</span></div>${editable ? `<div class="exercise-actions"><button class="small-icon-button reorder-button" title="Move up" aria-label="Move ${esc(ex.name)} up" data-action="move-exercise" data-id="${esc(ex.id)}" data-direction="-1" ${index===0?'disabled':''}>↑</button><button class="small-icon-button reorder-button" title="Move down" aria-label="Move ${esc(ex.name)} down" data-action="move-exercise" data-id="${esc(ex.id)}" data-direction="1" ${index===currentWorkout().exercises.length-1?'disabled':''}>↓</button><button class="small-icon-button" title="Edit exercise" aria-label="Edit ${esc(ex.name)}" data-action="edit-exercise" data-id="${esc(ex.id)}">${icon('edit')}</button><button class="small-icon-button" title="Delete exercise" aria-label="Delete ${esc(ex.name)}" data-action="delete-exercise" data-id="${esc(ex.id)}">${icon('trash')}</button></div>` : `<span class="badge">${esc(ex.sets)} × ${esc(ex.reps)}</span>`}</div><div class="exercise-metrics"><div class="metric-field"><label for="sets-${esc(ex.id)}">Sets</label><input id="sets-${esc(ex.id)}" type="number" min="1" max="20" value="${esc(ex.sets)}" ${editable ? `data-exercise-input data-exid="${esc(ex.id)}" data-field="sets"` : 'disabled'}></div><div class="metric-field"><label for="reps-${esc(ex.id)}">Reps / time</label><input id="reps-${esc(ex.id)}" type="text" maxlength="20" value="${esc(ex.reps)}" ${editable ? `data-exercise-input data-exid="${esc(ex.id)}" data-field="reps"` : 'disabled'}></div><div class="metric-field"><label for="weight-${esc(ex.id)}">Weight · kg</label><input id="weight-${esc(ex.id)}" type="number" min="0" max="999" step="0.5" value="${esc(ex.weight)}" ${editable ? `data-exercise-input data-exid="${esc(ex.id)}" data-field="weight"` : 'disabled'}></div>${editable ? `<div class="metric-complete"><label class="check-label"><input type="checkbox" data-action="toggle-exercise" data-id="${esc(ex.id)}" ${ex.done ? 'checked' : ''}><span>Complete</span></label></div>` : ''}</div>${editable ? `<button class="instructions-toggle" type="button" data-action="toggle-instructions" data-id="${esc(ex.id)}" aria-expanded="false">How to do it <span>＋</span></button><div class="instructions" id="instructions-${esc(ex.id)}" hidden>${esc(ex.instructions)}</div>` : `<div class="instructions">${esc(ex.instructions)}</div>`}</div></article>`;
  }
  function renderWorkout() {
    const session = currentWorkout();
    if (!session) {
      const routine = todaySchedule();
      const title = routine.type === 'rest' ? 'Rest day? You can still choose to move.' : routine.label;
      const defaults = defaultExercises();
      return `<div class="grid" style="grid-template-columns:minmax(0,1fr) 280px;align-items:start"><div class="card session-empty"><div class="empty-mark">${icon('workout')}</div><div class="eyebrow" style="justify-content:center">${esc(formatDate())}</div><h3>${esc(title)}</h3><p>Start a session to personalize your exercise list, record sets, reps, and weight, and save your progress. You can edit or remove any movement.</p><button class="btn btn-primary" data-action="start-workout">${icon('plus')}Start a full-body session</button></div><aside class="card"><div class="card-heading"><div><h2 class="card-title">Beginner exercise library</h2><p class="card-note">Your starter movements</p></div><span class="badge">${defaults.length} MOVES</span></div><div class="exercise-preview-list" style="padding:0">${defaults.map(ex => `<div class="exercise-preview"><span class="exercise-mini-art">${iconArt(ex.art, ex.name)}</span><span><strong>${esc(ex.name)}</strong><small>${esc(ex.sets)} sets · ${esc(ex.reps)}</small></span></div>`).join('')}</div></aside></div>`;
    }
    const completed = session.exercises.filter(ex => ex.done).length;
    const pct = calcCompletion(completed, session.exercises.length);
    return `<div class="workout-layout"><div class="stack"><section class="card"><div class="card-heading"><div><div class="eyebrow">${esc(formatDate())}</div><h2 class="card-title" style="margin-top:7px;font-size:17px">${esc(session.name)}</h2><p class="card-note">${completed} of ${session.exercises.length} movements complete · move with control</p></div><span class="badge">${pct}% COMPLETE</span></div><div class="progress-track" style="height:6px;margin-bottom:15px"><span style="width:${pct}%"></span></div><div class="workout-toolbar"><button class="btn btn-sm" data-action="add-exercise">${icon('plus')}Add exercise</button><button class="btn btn-sm btn-primary" data-action="save-workout">${icon('check')}Save workout</button><button class="btn btn-sm btn-quiet" data-action="cancel-workout">Discard session</button></div></section><div class="exercise-list">${session.exercises.length ? session.exercises.map((ex,i) => renderExerciseCard(ex,i,true)).join('') : '<div class="card empty-state"><strong>No exercises in this session</strong>Add a movement to get started.</div>'}</div></div><aside class="card rest-card"><div class="eyebrow" style="justify-content:center">BETWEEN SETS</div><h2 class="card-title" style="margin-top:5px">Rest timer</h2><p class="card-note">Catch your breath. You’ve got this.</p><div class="timer-ring" id="timerRing"><span class="timer-value" id="timerValue">${String(Math.floor(timerRemaining/60)).padStart(2,'0')}:${String(timerRemaining%60).padStart(2,'0')}</span></div><div class="timer-caption" id="timerCaption">READY WHEN YOU ARE</div><div class="timer-controls"><button class="btn btn-primary btn-sm" id="timerStart">${icon('clock')}Start</button><button class="btn btn-sm" id="timerReset">Reset</button></div><label class="timer-duration">Rest length<select class="select-field" id="timerDuration"><option value="60"${timerInitial===60?' selected':''}>60 sec</option><option value="90"${timerInitial===90?' selected':''}>90 sec</option><option value="120"${timerInitial===120?' selected':''}>120 sec</option><option value="150"${timerInitial===150?' selected':''}>150 sec</option></select></label><div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--line-soft);text-align:left"><span class="kicker">SESSION TIP</span><p style="margin:6px 0 0;color:var(--muted);font-size:9px">Rest 1–2 minutes between most beginner sets. Breathe normally and wait until you feel ready.</p></div></aside></div>`;
  }
  function renderSchedule() {
    const today = new Date(); const monday = getWeekStart(today);
    const rows = DAY_ORDER.map(day => {
      const item = state.schedule[day] || DEFAULT_SCHEDULE[day];
      const d = new Date(monday); d.setDate(monday.getDate() + ((day + 6) % 7));
      const type = item.type || (item.label === 'Rest' ? 'rest' : item.label === 'Walking or Sports' ? 'active' : 'strength');
      const label = item.label || DEFAULT_SCHEDULE[day].label;
      const custom = !['Rest','Full Body Workout','Walking or Sports'].includes(label);
      return `<div class="schedule-row"><div><div class="schedule-day">${DAY_NAMES[day]}</div><span class="schedule-date">${formatDate(d,{month:'short',day:'numeric'})}${localISODate(d)===localISODate(today)?' · TODAY':''}</span></div><div class="schedule-type-display"><span class="schedule-type ${type==='rest'?'rest':type==='active'?'active':''}"><i></i>${esc(label)}</span></div><div class="schedule-controls"><select class="select-field" aria-label="${DAY_NAMES[day]} activity" data-schedule-day="${day}"><option value="Full Body Workout"${type==='strength'&&!custom?' selected':''}>Full Body Workout</option><option value="Rest"${type==='rest'?' selected':''}>Rest</option><option value="Walking or Sports"${type==='active'?' selected':''}>Walking or Sports</option><option value="__custom"${custom?' selected':''}>Custom activity</option></select><input class="field" type="text" maxlength="45" placeholder="Name your activity" aria-label="Custom activity for ${DAY_NAMES[day]}" data-schedule-custom="${day}" value="${custom?esc(label):''}"${custom?'':' hidden'}></div><span class="kicker" style="text-align:right">${DAY_SHORT[day].toUpperCase()}</span></div>`;
    }).join('');
    const trainingDays = DAY_ORDER.filter(d => state.schedule[d]?.type !== 'rest');
    return `<div class="grid" style="grid-template-columns:minmax(0,1fr) 280px;align-items:start"><section class="card"><div class="card-heading"><div><h2 class="card-title">Your 7-day rhythm</h2><p class="card-note">Choose a template or name your own activity for each day. Changes save automatically.</p></div><span class="badge">${trainingDays.length} ACTIVE DAYS</span></div><div class="schedule-list">${rows}</div></section><aside class="stack"><section class="card"><div class="card-heading"><div><h2 class="card-title">A beginner-friendly split</h2><p class="card-note">Three full-body days is plenty to start</p></div>${icon('bolt')}</div><p style="margin:0;color:var(--muted);font-size:10px">Leave at least one recovery day between strength sessions when possible. Keep early weeks comfortable as you learn the movements.</p><div style="margin-top:14px;padding:11px;background:var(--accent-dim);border-radius:9px;color:var(--text);font-size:9px"><strong style="color:var(--accent)">The default plan</strong><br>Full Body · Rest · Full Body · Rest · Full Body · Walk or play · Rest</div></section><section class="card"><div class="card-heading"><div><h2 class="card-title">This week’s progress</h2><p class="card-note">Saved strength sessions</p></div><span class="kicker">${weeklyPercent()}%</span></div><div class="progress-track" style="height:6px;margin:15px 0 8px"><span style="width:${weeklyPercent()}%"></span></div><p class="card-note">${weekWorkouts().length} of 3 weekly sessions completed.</p></section></aside></div>`;
  }
  function renderProgress() {
    const workouts = state.workouts.slice().sort((a,b) => a.date.localeCompare(b.date));
    const totalSets = workouts.reduce((sum,w) => sum + (w.exercises||[]).reduce((s,e)=>s+(Number(e.sets)||0),0),0);
    const records = calculatePersonalRecords(workouts);
    const weekCount = weekWorkouts().length;
    const exercises = [...new Set(workouts.flatMap(w => (w.exercises||[]).map(e => e.name)).filter(Boolean))];
    const selected = exercises[0] || '';
    const month = new Date(); month.setDate(1); month.setMonth(month.getMonth() + monthOffset);
    const monthLabel = formatDate(month,{month:'long',year:'numeric'});
    const daysInMonth = new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
    const leading = (new Date(month.getFullYear(),month.getMonth(),1).getDay()+6)%7;
    const activeDates = new Set(workouts.map(w=>w.date));
    const calendar = `${Array.from({length:leading},()=>'<span class="calendar-cell blank"></span>').join('')}${Array.from({length:daysInMonth},(_,i)=>{const d=i+1;const date=localISODate(new Date(month.getFullYear(),month.getMonth(),d));return `<span class="calendar-cell${date===localISODate()?' today':''}${activeDates.has(date)?' active-day':''}">${d}</span>`;}).join('')}`;
    const recordHtml = Object.keys(records).length ? Object.entries(records).sort((a,b)=>b[1].weight-a[1].weight).slice(0,5).map(([name,r])=>`<div class="pr-item"><span><strong>${esc(name)}</strong><small>${esc(formatShortDate(r.date))}${r.reps?` · ${esc(r.reps)} reps`:''}</small></span><span class="pr-value">${r.weight>0?`${r.weight} kg`:'Bodyweight'}</span></div>`).join('') : '<div class="empty-state" style="padding:12px 0">Save workouts with a weight logged to start building your records.</div>';
    return `<div class="grid progress-stats"><div class="progress-stat"><span class="stat-label">TOTAL SESSIONS</span><strong>${workouts.length}</strong><small> saved workouts</small></div><div class="progress-stat"><span class="stat-label">THIS WEEK</span><strong>${weekCount}<small> / 3</small></strong><small> strength sessions</small></div><div class="progress-stat"><span class="stat-label">SETS LOGGED</span><strong>${totalSets}</strong><small> across all workouts</small></div><div class="progress-stat"><span class="stat-label">CURRENT STREAK</span><strong>${getStreak(workouts)}<small> days</small></strong><small> consistent effort</small></div></div>
      <div class="grid charts-grid"><section class="card"><div class="card-heading"><div><h2 class="card-title">Strength over time</h2><p class="card-note">Your logged weight per exercise</p></div><select class="select-field chart-select" id="exerciseChartSelect" aria-label="Choose exercise">${exercises.length?exercises.map((n,i)=>`<option value="${esc(n)}"${i===0?' selected':''}>${esc(n)}</option>`).join(''):'<option value="">No exercises yet</option>'}</select></div>${workouts.length?'<div class="chart-wrap"><canvas id="strengthChart" aria-label="Strength progress chart"></canvas></div>':'<div class="chart-empty"><div><strong>Your chart starts here</strong>Save a workout with exercise weights and your strength trend will appear.</div></div>'}</section><section class="card"><div class="card-heading"><div><h2 class="card-title">Training rhythm</h2><p class="card-note">Sessions by week</p></div><span class="badge">LAST 8 WEEKS</span></div>${workouts.length?'<div class="chart-wrap"><canvas id="activityChart" aria-label="Workout activity chart"></canvas></div>':'<div class="chart-empty"><div><strong>Make the first mark</strong>Your weekly activity appears after your first saved session.</div></div>'}</section></div>
      <div class="grid" style="grid-template-columns:minmax(0,1.1fr) minmax(270px,.9fr);margin-top:15px;align-items:start"><section class="card"><div class="calendar-head"><div><h2 class="card-title" style="margin:0">Activity calendar</h2><p class="card-note">Your training, day by day</p></div><div class="calendar-actions"><button class="small-icon-button" data-action="calendar-prev" aria-label="Previous month">${icon('chevronLeft')}</button><button class="small-icon-button" data-action="calendar-next" aria-label="Next month">${icon('chevronRight')}</button></div></div><div class="calendar-head"><strong>${esc(monthLabel)}</strong><span class="kicker">● WORKOUT</span></div><div class="calendar-grid">${['M','T','W','T','F','S','S'].map(d=>`<span class="calendar-label">${d}</span>`).join('')}${calendar}</div></section><section class="card"><div class="card-heading"><div><h2 class="card-title">Personal records</h2><p class="card-note">Best logged weight by movement</p></div><span class="stat-icon">${icon('medal')}</span></div><div class="pr-list">${recordHtml}</div></section></div>`;
  }
  function renderCharts() {
    chartInstances.forEach(chart => { try { chart.destroy(); } catch (_) {} });
    chartInstances = [];
    if (!state.workouts.length) return;
    if (!window.Chart) {
      $$('.chart-wrap').forEach(wrap => { wrap.innerHTML = '<div class="chart-empty"><div><strong>Charts are temporarily unavailable</strong>Connect to the internet and refresh to load the Chart.js library. Your workout data is still saved.</div></div>'; });
      return;
    }
    const css = getComputedStyle(document.documentElement);
    const textColor = css.getPropertyValue('--muted').trim();
    const gridColor = css.getPropertyValue('--line').trim();
    const accent = css.getPropertyValue('--accent').trim();
    const filteredName = $('#exerciseChartSelect')?.value;
    const matching = state.workouts.flatMap(w => (w.exercises || []).filter(e => (!filteredName || e.name === filteredName) && (Number(e.weight) || 0) > 0).map(e => ({ x: w.date, y: Number(e.weight) }))).sort((a,b) => a.x.localeCompare(b.x));
    const strengthCanvas = $('#strengthChart');
    if (strengthCanvas) {
      if (matching.length) chartInstances.push(new Chart(strengthCanvas, { type: 'line', data: { labels: matching.map(point => formatShortDate(point.x)), datasets: [{ label: `${filteredName || 'Strength'} · kg`, data: matching.map(point => point.y), borderColor: accent, backgroundColor: 'rgba(182,242,58,.12)', fill: true, tension: .32, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: accent }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: item => `${item.parsed.y} kg` } } }, scales: { x: { grid: { display:false }, ticks: { color:textColor, maxTicksLimit: 6 } }, y: { beginAtZero: true, grid: { color:gridColor }, ticks: { color:textColor, callback: v => `${v} kg` } } } } }));
      else { strengthCanvas.parentElement.innerHTML = '<div class="chart-empty"><div><strong>No weighted sets for this movement yet</strong>Log a load above 0 kg to see a strength trend.</div></div>'; }
    }
    const activityCanvas = $('#activityChart');
    if (activityCanvas) {
      const labels = [], counts = [];
      const now = new Date();
      for (let i = 7; i >= 0; i--) {
        const start = getWeekStart(new Date(now.getFullYear(),now.getMonth(),now.getDate()-7*i));
        const end = new Date(start); end.setDate(end.getDate()+7);
        labels.push(formatDate(start,{month:'short',day:'numeric'}));
        counts.push(state.workouts.filter(w => { const d = new Date(`${w.date}T12:00:00`); return d >= start && d < end; }).length);
      }
      chartInstances.push(new Chart(activityCanvas, { type: 'bar', data: { labels, datasets: [{ label: 'Sessions', data: counts, borderRadius: 5, backgroundColor: counts.map(v=>v?accent:'rgba(182,242,58,.18)'), maxBarThickness: 28 }] }, options: { responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{callbacks:{label:item=>`${item.parsed.y} session${item.parsed.y===1?'':'s'}`}}},scales:{x:{grid:{display:false},ticks:{color:textColor,maxRotation:0}},y:{beginAtZero:true,suggestedMax:3,ticks:{stepSize:1,color:textColor},grid:{color:gridColor}}} } }));
    }
  }
  function renderHistory() {
    const sorted = state.workouts.slice().sort((a,b)=>b.date.localeCompare(a.date) || (b.savedAt||'').localeCompare(a.savedAt||''));
    const rows = sorted.map(w => {
      const count = (w.exercises||[]).length;
      const done = (w.exercises||[]).filter(e=>e.done).length;
      const vol = (w.exercises||[]).reduce((s,e)=>s+volumeForExercise(e),0);
      return `<tr><td><strong>${esc(formatDate(new Date(`${w.date}T12:00:00`),{weekday:'short',month:'short',day:'numeric',year:'numeric'}))}</strong></td><td>${esc(w.name || 'Strength session')}</td><td>${count} movements${done?` · ${done} done`:''}</td><td>${vol>0?`${Math.round(vol).toLocaleString()} kg`:formatDuration(w.durationSeconds)}</td><td><span class="badge">SAVED</span></td><td><button class="small-icon-button" aria-label="View workout" data-action="view-session" data-id="${esc(w.id)}">${icon('eye')}</button><button class="small-icon-button" aria-label="Delete workout" data-action="delete-session" data-id="${esc(w.id)}">${icon('trash')}</button></td></tr>`;
    }).join('');
    return `<section class="card"><div class="card-heading"><div><h2 class="card-title">Workout log</h2><p class="card-note">${sorted.length} saved ${sorted.length===1?'session':'sessions'} · stored on this device</p></div><button class="btn btn-sm btn-primary" data-view="workout">${icon('plus')}New session</button></div>${sorted.length?`<div class="history-table-wrap"><table class="history-table"><thead><tr><th>Date</th><th>Session</th><th>Movement</th><th>Volume / Duration</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<div class="empty-state"><strong>Your workout history will live here</strong>Save a session and you’ll have a record of each day you showed up.</div>'}</section><section class="card" style="margin-top:15px"><div class="card-heading"><div><h2 class="card-title">A note on progress</h2><p class="card-note">Keep your own pace</p></div>${icon('bolt')}</div><p style="margin:0;color:var(--muted);font-size:10px">Your history is a tool, not a score. Look for small changes in consistency, form, and loads over time. Bodyweight movements count too.</p></section>`;
  }
  function nutritionDay() { if (!state.nutrition[localISODate()]) state.nutrition[localISODate()] = { meals: [], water: 0 }; return state.nutrition[localISODate()]; }
  function renderNutrition() {
    const day = nutritionDay();
    const target = 2500;
    const pct = Math.min(100,Math.round((Number(day.water)||0)/target*100));
    const types = ['Breakfast','Lunch','Dinner','Snacks'];
    const iconMap = { Breakfast:'🍳',Lunch:'🥗',Dinner:'🍲',Snacks:'🥣' };
    const mealSections = types.map(type => {
      const meals = day.meals.filter(m=>m.type===type);
      return `<section class="card meal-section"><div class="meal-heading"><h3>${iconMap[type]} &nbsp;${type}</h3><span class="meal-count">${meals.length} logged</span></div>${meals.length?meals.map(m=>`<div class="meal-item"><span class="meal-icon">${iconMap[type]}</span><span class="meal-info"><strong>${esc(m.title)}</strong><small>${esc(m.note||'Added today')}${m.time?` · ${esc(m.time)}`:''}</small></span>${m.calories?`<span class="meal-calories">${esc(m.calories)} kcal</span>`:''}<button class="small-icon-button" aria-label="Remove ${esc(m.title)}" data-action="delete-meal" data-id="${esc(m.id)}">${icon('trash')}</button></div>`).join(''):'<div class="empty-state" style="padding:12px 0">No meals logged yet.</div>'}</section>`;
    }).join('');
    return `<div class="grid nutrition-top"><section class="card water-card"><div class="water-ring" style="--water-pct:${pct}%"><div class="water-inner"><strong>${((Number(day.water)||0)/1000).toFixed(1)}<small> L</small></strong><small>of ${target/1000} L</small></div></div><div class="water-meta"><h2 class="card-title">Water tracker</h2><p>Stay hydrated through your day. A practical starting point is about 2.5 L; needs vary.</p><div class="water-actions"><button class="btn btn-sm" data-action="water-add" data-amount="250">${icon('plus')}250 ml</button><button class="btn btn-sm" data-action="water-add" data-amount="500">${icon('plus')}500 ml</button><button class="btn btn-sm btn-quiet" data-action="water-remove">Undo</button></div></div></section><section class="card"><div class="card-heading"><div><h2 class="card-title">Today’s nutrition</h2><p class="card-note">${esc(formatDate(new Date(),{weekday:'long',month:'long',day:'numeric'}))}</p></div><button class="btn btn-sm btn-primary" data-action="add-meal">${icon('plus')}Add meal</button></div><div class="progress-track" style="height:6px;margin:14px 0 7px"><span style="width:${pct}%;background:var(--blue)"></span></div><div style="display:flex;justify-content:space-between;color:var(--muted);font-size:9px"><span>${Number(day.water)||0} ml logged</span><span>${target} ml target</span></div><p class="card-note" style="margin-top:11px">Meal logging is flexible—add what you ate, without needing to count every calorie.</p></section></div>
      <div class="grid" style="grid-template-columns:minmax(0,1.25fr) minmax(250px,.75fr);gap:15px;margin-top:15px;align-items:start"><div class="stack">${mealSections}</div><aside class="card"><div class="card-heading"><div><h2 class="card-title">Balanced Indian meal ideas</h2><p class="card-note">Easy ingredients, balanced plates</p></div><span class="badge">SUGGESTIONS</span></div><div class="meal-suggestions">${DEFAULT_MEALS.map(m=>`<article class="suggestion"><span class="suggestion-type">${esc(m.type)}</span><strong>${m.icon} &nbsp;${esc(m.title)}</strong><p>${esc(m.note)}. Adjust to your appetite and preferences.</p></article>`).join('')}</div><p style="margin:12px 0 0;color:var(--soft);font-size:9px">General ideas only—not medical or dietary advice. For specific nutrition needs, speak with a qualified professional.</p></aside></div>`;
  }
  function renderProfile() {
    const p = state.profile;
    return `<div class="profile-layout"><section class="card"><div class="card-heading"><div><h2 class="card-title">Training profile</h2><p class="card-note">Update these details any time.</p></div><span class="badge">PRIVATE TO THIS DEVICE</span></div><div class="profile-banner"><div class="profile-avatar-large">${esc((p.name||'A').trim().charAt(0).toUpperCase())}</div><div><h3>${esc(p.name||'Athlete')}</h3><p>${esc(p.experience||'Beginner')} · ${esc(p.goal||'Build muscle')}</p></div></div><form id="profileForm"><div class="form-row"><div class="form-group"><label class="form-label" for="profileName">Name</label><input class="field" id="profileName" name="name" maxlength="45" value="${esc(p.name)}" placeholder="Your name" required></div><div class="form-group"><label class="form-label" for="profileAge">Age</label><input class="field" id="profileAge" name="age" type="number" min="13" max="110" value="${esc(p.age)}" placeholder="Optional"></div></div><div class="form-row"><div class="form-group"><label class="form-label" for="profileGoal">Fitness goal</label><select class="select-field" id="profileGoal" name="goal"><option${p.goal==='Build muscle'?' selected':''}>Build muscle</option><option${p.goal==='Get stronger'?' selected':''}>Get stronger</option><option${p.goal==='Build a consistent habit'?' selected':''}>Build a consistent habit</option><option${p.goal==='Improve general fitness'?' selected':''}>Improve general fitness</option></select></div><div class="form-group"><label class="form-label" for="profileExperience">Training experience</label><select class="select-field" id="profileExperience" name="experience"><option${p.experience==='Beginner'?' selected':''}>Beginner</option><option${p.experience==='Returning after a break'?' selected':''}>Returning after a break</option><option${p.experience==='Intermediate'?' selected':''}>Intermediate</option></select></div></div><div class="form-group"><label class="form-label" for="profilePreferences">Workout preferences</label><textarea class="textarea-field" id="profilePreferences" name="preferences" maxlength="180" placeholder="Days per week, equipment, preferences">${esc(p.preferences)}</textarea><small class="form-help">For example: 3 days/week · gym access · prefers short sessions</small></div><button class="btn btn-primary" type="submit">${icon('check')}Save profile</button></form></section><aside class="stack"><section class="card"><div class="card-heading"><div><h2 class="card-title">Your training snapshot</h2><p class="card-note">A little context helps make the plan yours</p></div>${icon('profile')}</div><div class="settings-row"><span><strong>Primary goal</strong><small>${esc(p.goal||'Not set')}</small></span></div><div class="settings-row"><span><strong>Experience</strong><small>${esc(p.experience||'Not set')}</small></span></div><div class="settings-row"><span><strong>Schedule</strong><small>${DAY_ORDER.filter(d=>state.schedule[d]?.type!=='rest').length} active days/week</small></span></div><button class="text-link" data-view="schedule">Edit weekly schedule ${icon('arrow')}</button></section><section class="card"><h2 class="card-title">A good place to start</h2><p style="margin:8px 0 0;color:var(--muted);font-size:10px">Begin with comfortable weights and focus on smooth, controlled movement. If you are unsure about an exercise or have a health concern, ask a qualified trainer or clinician.</p></section></aside></div>`;
  }
  function renderSettings() {
    return `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(280px,.8fr);align-items:start"><div class="stack"><section class="card"><div class="card-heading"><div><h2 class="card-title">Appearance</h2><p class="card-note">Choose the view that feels right for your space.</p></div></div><div class="settings-row"><span><strong>Dark theme</strong><small>${state.theme==='dark'?'On · low-light friendly':'Off · light theme active'}</small></span><label class="switch"><input type="checkbox" data-action="theme-switch" ${state.theme==='dark'?'checked':''} aria-label="Enable dark theme"><span class="switch-track"></span></label></div><div class="settings-row"><span><strong>Current date</strong><small>${esc(formatDate())}</small></span></div></section><section class="card"><div class="card-heading"><div><h2 class="card-title">Workout reminders</h2><p class="card-note">A gentle nudge at a time you choose.</p></div>${icon('bell')}</div><div class="settings-row"><span><strong>Daily reminder</strong><small>Reminders run while GymTrack is open in this browser.</small></span><label class="switch"><input type="checkbox" data-action="reminder-switch" ${state.reminder.enabled?'checked':''} aria-label="Enable workout reminders"><span class="switch-track"></span></label></div><form id="reminderForm" class="reminder-form"><label class="form-label" for="reminderTime" style="margin:0">Reminder time</label><input class="field" id="reminderTime" name="time" type="time" value="${esc(state.reminder.time)}"><button class="btn btn-sm" type="submit">Save time</button></form><p class="form-help" style="margin-top:10px">If this browser supports notifications, you can allow a desktop alert. Otherwise, we’ll show a reminder in GymTrack while it’s open.</p></section></div><div class="stack"><section class="card"><div class="card-heading"><div><h2 class="card-title">Your data</h2><p class="card-note">Local-first by design.</p></div></div><p style="margin:0 0 13px;color:var(--muted);font-size:10px">Your profile, workouts, meals, and preferences are stored in this browser’s LocalStorage. They are not synced to an account or another device.</p><button class="btn btn-danger" data-action="reset-data">${icon('trash')}Reset all GymTrack data</button></section><section class="card danger-zone"><div class="card-heading"><div><h2 class="card-title">Before you reset</h2><p class="card-note">This action cannot be undone.</p></div></div><p style="margin:0;color:var(--muted);font-size:10px">Reset removes your profile, workout history, current session, custom schedule, nutrition entries, reminders, and theme settings from this browser. You’ll be asked to confirm first.</p></section><section class="card"><div class="card-heading"><div><h2 class="card-title">GymTrack</h2><p class="card-note">Beginner muscle-building tracker</p></div><span class="badge">V1.0</span></div><p style="margin:0;color:var(--muted);font-size:10px">Designed for steady habits and simple progress tracking. Not a substitute for individualized medical, nutrition, or training advice.</p></section></div></div>`;
  }

  function setView(view) {
    if (!VIEW_META[view]) return;
    currentView = view;
    $('#sidebar').classList.remove('open'); $('#mobileScrim').classList.remove('visible'); $('#mobileMenu').setAttribute('aria-expanded','false');
    render();
    if (view === 'workout') $('#appContent').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function startWorkout() {
    if (currentWorkout()) { setView('workout'); return; }
    const schedule = todaySchedule();
    state.activeSession = { id: `workout-${Date.now()}`, date: localISODate(), name: schedule.type === 'rest' ? 'Extra full-body session' : schedule.label, startedAt: new Date().toISOString(), exercises: defaultExercises() };
    save(); setView('workout'); toast('Your session is ready. Start with a comfortable weight.');
  }
  function saveWorkout() {
    const session = currentWorkout();
    if (!session) return toast('Start a session before saving it.', true);
    if (!session.exercises.length) return toast('Add at least one exercise before saving.', true);
    const durationSeconds = Math.max(0, Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000));
    const record = { ...structuredCloneSafe(session), savedAt: new Date().toISOString(), durationSeconds, completedCount: session.exercises.filter(e=>e.done).length };
    state.workouts.push(record);
    state.activeSession = null;
    save(); setView('workout'); toast('Workout saved. Nice work showing up.');
  }
  function createDialog(title, description, body) {
    const dialog = $('#appDialog');
    $('#dialogContent').innerHTML = `<div class="dialog-head"><div><h2 id="dialogTitle">${esc(title)}</h2>${description?`<p>${esc(description)}</p>`:''}</div><button type="button" class="small-icon-button" data-action="close-dialog" aria-label="Close">${icon('close')}</button></div><div class="dialog-body">${body}</div>`;
    dialog.showModal();
  }
  function showExerciseDialog(exercise = null) {
    if (!currentWorkout()) return toast('Start a workout before adding exercises.', true);
    const editing = Boolean(exercise);
    const x = exercise || { name:'', muscle:'FULL BODY', sets:3, reps:'10–12', weight:0, art:'custom', instructions:'' };
    const options = [['custom','Custom'],['squat','Squat'],['press','Chest press'],['pulldown','Lat pulldown'],['row','Row'],['curl','Curl'],['shoulder','Shoulder press'],['plank','Plank']].map(([v,l])=>`<option value="${v}"${x.art===v?' selected':''}>${l}</option>`).join('');
    createDialog(editing?'Edit exercise':'Add an exercise',editing?'Adjust the details for this movement.':'Add a movement to today’s session.',`<form id="exerciseForm"><input type="hidden" name="id" value="${editing?esc(x.id):''}"><div class="form-group"><label class="form-label" for="exerciseName">Exercise name</label><input class="field" id="exerciseName" name="name" maxlength="50" value="${esc(x.name)}" placeholder="e.g. Incline dumbbell press" required></div><div class="form-row"><div class="form-group"><label class="form-label" for="exerciseMuscle">Muscle group</label><input class="field" id="exerciseMuscle" name="muscle" maxlength="35" value="${esc(x.muscle)}" placeholder="e.g. Chest"></div><div class="form-group"><label class="form-label" for="exerciseArt">Illustration style</label><select class="select-field" id="exerciseArt" name="art">${options}</select></div></div><div class="form-row"><div class="form-group"><label class="form-label" for="exerciseSets">Sets</label><input class="field" id="exerciseSets" name="sets" type="number" min="1" max="20" value="${esc(x.sets)}" required></div><div class="form-group"><label class="form-label" for="exerciseReps">Reps or time</label><input class="field" id="exerciseReps" name="reps" maxlength="20" value="${esc(x.reps)}" placeholder="8–12" required></div></div><div class="form-row"><div class="form-group"><label class="form-label" for="exerciseWeight">Weight in kg</label><input class="field" id="exerciseWeight" name="weight" type="number" min="0" max="999" step="0.5" value="${esc(x.weight)}"></div><div></div></div><div class="form-group"><label class="form-label" for="exerciseInstructions">Form instructions</label><textarea class="textarea-field" id="exerciseInstructions" name="instructions" maxlength="500" placeholder="Short, helpful form cue">${esc(x.instructions)}</textarea></div><div class="dialog-actions"><button class="btn btn-quiet" type="button" data-action="close-dialog">Cancel</button><button class="btn btn-primary" type="submit">${icon('check')}${editing?'Save changes':'Add exercise'}</button></div></form>`);
  }
  function showMealDialog() {
    createDialog('Log a meal','Keep a simple note of what you ate today.',`<form id="mealForm"><div class="form-group"><label class="form-label" for="mealName">Meal or snack</label><input class="field" id="mealName" name="title" maxlength="70" placeholder="e.g. Paneer and vegetable wrap" required></div><div class="form-row"><div class="form-group"><label class="form-label" for="mealType">Section</label><select class="select-field" id="mealType" name="type"><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snacks</option></select></div><div class="form-group"><label class="form-label" for="mealTime">Time (optional)</label><input class="field" id="mealTime" name="time" type="time"></div></div><div class="form-row"><div class="form-group"><label class="form-label" for="mealCalories">Calories (optional)</label><input class="field" id="mealCalories" name="calories" type="number" min="0" max="10000" placeholder="Not required"></div><div class="form-group"><label class="form-label" for="mealNote">Note (optional)</label><input class="field" id="mealNote" name="note" maxlength="80" placeholder="Ingredients or how it felt"></div></div><div class="dialog-actions"><button class="btn btn-quiet" type="button" data-action="close-dialog">Cancel</button><button class="btn btn-primary" type="submit">${icon('check')}Save meal</button></div></form>`);
  }
  function deleteExercise(id) {
    const session = currentWorkout();
    if (!session) return;
    const exercise = session.exercises.find(x=>x.id===id);
    if (!exercise || !window.confirm(`Remove “${exercise.name}” from this workout?`)) return;
    session.exercises = session.exercises.filter(x=>x.id!==id); save(); render(); toast('Exercise removed.');
  }
  function moveExercise(id, direction) {
    const session = currentWorkout();
    if (!session) return;
    const from = session.exercises.findIndex(ex => ex.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= session.exercises.length) return;
    [session.exercises[from], session.exercises[to]] = [session.exercises[to], session.exercises[from]];
    save(); render();
  }
  function recordWorkoutDetails(id) {
    const session = state.workouts.find(w=>w.id===id); if (!session) return;
    const items = (session.exercises||[]).map((ex,i)=>`<div class="meal-item"><span class="meal-icon" style="color:var(--accent)">${icon('workout')}</span><span class="meal-info"><strong>${esc(ex.name)}</strong><small>${esc(ex.sets)} sets · ${esc(ex.reps)} reps · ${esc(ex.weight)} kg · ${ex.done?'Completed':'Logged'}</small></span></div>`).join('');
    createDialog(session.name || 'Workout details',formatDate(new Date(`${session.date}T12:00:00`),{weekday:'long',month:'long',day:'numeric',year:'numeric'}),`${items || '<p class="card-note">No exercise details were saved.</p>'}<div class="dialog-actions"><button class="btn btn-primary" data-action="close-dialog">Done</button></div>`);
  }
  function resetData() {
    if (!window.confirm('Reset all GymTrack data on this device? This removes your profile, schedule, sessions, nutrition, and settings. This cannot be undone.')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = createDefaultState(); timerRemaining=90; timerInitial=90; monthOffset=0;
    save(); setView('dashboard'); toast('GymTrack data reset. Start fresh whenever you’re ready.');
  }
  function toggleTheme() { state.theme = state.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); renderNav(); renderHeading(); render(); }
  async function enableReminder(enabled) {
    state.reminder.enabled = enabled;
    if (enabled && 'Notification' in window && Notification.permission === 'default') {
      try { const permission = await Notification.requestPermission(); if (permission === 'granted') toast('Desktop notifications are enabled.'); else toast('Reminder enabled in-app. Allow notifications for desktop alerts.'); }
      catch (_) { toast('Reminder enabled in-app while GymTrack is open.'); }
    } else if (enabled && 'Notification' in window && Notification.permission === 'denied') toast('Reminder enabled in-app. Browser notifications are blocked in settings.');
    else if (enabled) toast('Reminder enabled while GymTrack is open.');
    else toast('Workout reminder turned off.');
    save(); render();
  }
  function checkReminder() {
    if (!state.reminder.enabled) return;
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const date = localISODate(now);
    if (hm !== state.reminder.time || state.reminder.lastFired === date) return;
    state.reminder.lastFired = date; save();
    const text = todaySchedule().type === 'rest' ? 'A recovery day belongs in your plan. Rest well or take an easy walk.' : 'Your training reminder is here. A small session is a strong start.';
    toast(text);
    if ('Notification' in window && Notification.permission === 'granted') { try { new Notification('GymTrack · time to move', { body: text, tag: `gymtrack-${date}` }); } catch (_) {} }
  }
  function startTimer() {
    if (timerHandle) { window.clearInterval(timerHandle); timerHandle = null; $('#timerStart').textContent='Resume'; return; }
    if (timerRemaining <= 0) timerRemaining = timerInitial;
    $('#timerCaption').textContent='REST IN PROGRESS';
    $('#timerStart').textContent='Pause';
    timerHandle = window.setInterval(() => {
      timerRemaining = Math.max(0,timerRemaining-1); updateTimerDisplay();
      if (timerRemaining===0) { window.clearInterval(timerHandle); timerHandle=null; $('#timerCaption').textContent='REST COMPLETE · NICE WORK'; $('#timerStart').textContent='Start again'; toast('Rest timer complete. You’re ready for the next set.'); }
    },1000);
  }
  function updateTimerDisplay() {
    const value = $('#timerValue'); if (!value) return;
    value.textContent=`${String(Math.floor(timerRemaining/60)).padStart(2,'0')}:${String(timerRemaining%60).padStart(2,'0')}`;
    const ring = $('#timerRing'); if (ring) ring.style.setProperty('--timer-progress',`${timerInitial?((timerInitial-timerRemaining)/timerInitial*100):0}%`);
  }
  function resetTimer() { if (timerHandle) window.clearInterval(timerHandle); timerHandle=null; timerRemaining=timerInitial; const caption=$('#timerCaption'); if(caption)caption.textContent='READY WHEN YOU ARE'; const start=$('#timerStart');if(start)start.textContent='Start';updateTimerDisplay(); }

  document.addEventListener('click', event => {
    const nav = event.target.closest('[data-view]');
    if (nav) { event.preventDefault(); setView(nav.dataset.view); return; }
    const button = event.target.closest('[data-action]'); if (!button) return;
    const action = button.dataset.action;
    if (action==='start-workout') startWorkout();
    else if (action==='go-workout') setView('workout');
    else if (action==='save-workout') saveWorkout();
    else if (action==='add-exercise') showExerciseDialog();
    else if (action==='edit-exercise') { const x=currentWorkout()?.exercises.find(e=>e.id===button.dataset.id); if(x)showExerciseDialog(x); }
    else if (action==='delete-exercise') deleteExercise(button.dataset.id);
    else if (action==='move-exercise') moveExercise(button.dataset.id, Number(button.dataset.direction));
    else if (action==='toggle-instructions') { const panel=$(`#instructions-${CSS.escape(button.dataset.id)}`); if(panel){panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));button.innerHTML=`How to do it <span>${panel.hidden?'＋':'−'}</span>`;} }
    else if (action==='cancel-workout') { if(window.confirm('Discard this unsaved session?')){state.activeSession=null;save();render();toast('Session discarded.');} }
    else if (action==='add-meal') showMealDialog();
    else if (action==='delete-meal') { const day=nutritionDay(); day.meals=day.meals.filter(m=>m.id!==button.dataset.id);save();render();toast('Meal removed.'); }
    else if (action==='water-add') { const day=nutritionDay(); day.water=Math.min(10000,(Number(day.water)||0)+Number(button.dataset.amount));save();render();toast(`${button.dataset.amount} ml added.`); }
    else if (action==='water-remove') { const day=nutritionDay(); day.water=Math.max(0,(Number(day.water)||0)-250);save();render();toast('Water entry reduced by 250 ml.'); }
    else if (action==='restore-schedule') { if(window.confirm('Restore the default Monday–Sunday workout schedule?')){state.schedule=structuredCloneSafe(DEFAULT_SCHEDULE);save();render();toast('Default schedule restored.');} }
    else if (action==='calendar-prev') { monthOffset--;render(); }
    else if (action==='calendar-next') { monthOffset=Math.min(0,monthOffset+1);render(); }
    else if (action==='view-session') recordWorkoutDetails(button.dataset.id);
    else if (action==='delete-session') { const w=state.workouts.find(x=>x.id===button.dataset.id); if(w&&window.confirm(`Delete the saved workout from ${formatShortDate(w.date)}?`)){state.workouts=state.workouts.filter(x=>x.id!==w.id);save();render();toast('Workout deleted.');} }
    else if (action==='reset-data') resetData();
    else if (action==='close-dialog') $('#appDialog').close();
    else if (action==='theme-switch') { /* handled by change event */ }
    else if (action==='reminder-switch') { /* handled by change event */ }
  });
  document.addEventListener('change', event => {
    const t=event.target;
    if (t.matches('[data-exercise-input]')) {
      const ex=currentWorkout()?.exercises.find(e=>e.id===t.dataset.exid);if(!ex)return;
      ex[t.dataset.field]=t.dataset.field==='reps'?t.value:t.dataset.field==='weight'?Math.max(0,Number(t.value)||0):Math.max(1,Math.min(20,Number(t.value)||1));save();
    } else if (t.matches('[data-action="toggle-exercise"]')) {
      const ex=currentWorkout()?.exercises.find(e=>e.id===t.dataset.id);if(ex){ex.done=t.checked;save();render();}
    } else if (t.matches('[data-action="theme-switch"]')) {
      state.theme=t.checked?'dark':'light';save();applyTheme();render();
    } else if (t.matches('[data-action="reminder-switch"]')) enableReminder(t.checked);
    else if (t.matches('[data-schedule-day]')) {
      const day=t.dataset.scheduleDay; const selection=t.value;
      if(selection==='__custom'){state.schedule[day]={type:'custom',label:'Custom activity'};}
      else {const type=selection==='Rest'?'rest':selection==='Walking or Sports'?'active':'strength';state.schedule[day]={type,label:selection};}
      save();render();
    } else if (t.matches('[data-schedule-custom]')) {
      const day=t.dataset.scheduleCustom;const label=t.value.trim()||'Custom activity';state.schedule[day]={type:'custom',label};save();
    } else if (t.matches('#timerDuration')) { timerInitial=Number(t.value)||90;timerRemaining=timerInitial;updateTimerDisplay();const c=$('#timerCaption');if(c)c.textContent='READY WHEN YOU ARE'; }
    else if (t.matches('#exerciseChartSelect')) renderCharts();
  });
  document.addEventListener('input', event => {
    const t=event.target;
    if(t.matches('[data-exercise-input]')){
      const ex=currentWorkout()?.exercises.find(e=>e.id===t.dataset.exid);if(!ex)return;
      ex[t.dataset.field]=t.dataset.field==='reps'?t.value:t.dataset.field==='weight'?Math.max(0,Number(t.value)||0):Math.max(1,Math.min(20,Number(t.value)||1));save();
    } else if(t.matches('[data-schedule-custom]')) {
      const day=t.dataset.scheduleCustom; const label=t.value.trim()||'Custom activity'; state.schedule[day]={type:'custom',label}; const display=t.closest('.schedule-row')?.querySelector('.schedule-type'); if(display)display.innerHTML=`<i></i>${esc(label)}`; save();
    }
  });
  document.addEventListener('submit', event => {
    const form=event.target;
    if(form.id==='exerciseForm'){
      event.preventDefault();const data=new FormData(form);const id=data.get('id');const session=currentWorkout();if(!session)return;
      const item={id:id||`ex-${Math.random().toString(36).slice(2,10)}`,name:String(data.get('name')).trim(),muscle:String(data.get('muscle')||'FULL BODY').trim()||'FULL BODY',sets:Math.max(1,Math.min(20,Number(data.get('sets'))||3)),reps:String(data.get('reps')).trim(),weight:Math.max(0,Number(data.get('weight'))||0),art:String(data.get('art')||'custom'),instructions:String(data.get('instructions')||'Use a comfortable range of motion and move with control.').trim(),done:id?session.exercises.find(x=>x.id===id)?.done||false:false};
      if(id){const i=session.exercises.findIndex(x=>x.id===id);if(i>=0)session.exercises[i]=item;}else session.exercises.push(item);
      save();$('#appDialog').close();render();toast(id?'Exercise updated.':'Exercise added.');
    } else if(form.id==='mealForm'){
      event.preventDefault();const d=new FormData(form);const day=nutritionDay();day.meals.push({id:`meal-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,title:String(d.get('title')).trim(),type:String(d.get('type')),time:String(d.get('time')||''),calories:Number(d.get('calories'))||0,note:String(d.get('note')||'').trim()});save();$('#appDialog').close();render();toast('Meal saved for today.');
    } else if(form.id==='profileForm'){
      event.preventDefault();const d=new FormData(form);const goal=String(d.get('goal'));state.profile={name:String(d.get('name')).trim()||'Athlete',age:String(d.get('age')||''),goal,experience:String(d.get('experience')),preferences:String(d.get('preferences')||'').trim()};save();render();toast('Profile saved.');
    } else if(form.id==='reminderForm'){
      event.preventDefault();state.reminder.time=String(new FormData(form).get('time')||'18:00');save();toast(`Reminder time saved for ${state.reminder.time}.`);
    }
  });
  $('#themeToggle').addEventListener('click',()=>{toggleTheme();toast(`${state.theme==='dark'?'Dark':'Light'} theme enabled.`);});
  $('#reminderQuick').addEventListener('click',()=>setView('settings'));
  $('#mobileMenu').addEventListener('click',()=>{const open=$('#sidebar').classList.toggle('open');$('#mobileScrim').classList.toggle('visible',open);$('#mobileMenu').setAttribute('aria-expanded',String(open));});
  $('#mobileScrim').addEventListener('click',()=>{$('#sidebar').classList.remove('open');$('#mobileScrim').classList.remove('visible');$('#mobileMenu').setAttribute('aria-expanded','false');});
  $('#appDialog').addEventListener('click',event=>{if(event.target===$('#appDialog'))$('#appDialog').close();});
  document.addEventListener('click',event=>{
    if(event.target.closest('#timerStart')) startTimer();
    else if(event.target.closest('#timerReset')) resetTimer();
  });
  window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){try{state=normalizeState(JSON.parse(event.newValue));render();}catch(_){}}});

  applyTheme();
  render();
  reminderHandle=window.setInterval(checkReminder,15000);
  window.addEventListener('beforeunload',()=>{if(timerHandle)window.clearInterval(timerHandle);if(reminderHandle)window.clearInterval(reminderHandle);});
  window.GymTrack = { getState:()=>structuredCloneSafe(state), exportHelpers:{calcCompletion,getStreak,calculatePersonalRecords,volumeForExercise} };
})();
