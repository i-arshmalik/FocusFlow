# FocusFlow – Study Session Tracker

FocusFlow is a browser-based study tracker for organizing subjects, timing focused study sessions, and reviewing study history. It uses HTML, CSS, vanilla JavaScript, and the browser's LocalStorage; it does not need a server-side backend.

## Problem it solves

It can be hard to remember how much time was spent studying each subject. FocusFlow records completed sessions, excludes paused time, and summarizes study time so a student can review recent and weekly effort.

## Features

- Add, rename, and delete study subjects.
- Start, pause, resume, and complete one study session at a time.
- Require a subject before a session can start.
- Restore subjects, completed sessions, and active or paused timer state after a refresh.
- Review completed sessions by subject, date, start time, and duration.
- See study time today, completed sessions today, study time this week, and the all-time most studied subject.
- See today's study time by subject. History and statistics follow a renamed subject by its stable ID and retain the session's saved name if the subject is deleted.
- Use the dashboard at desktop and mobile sizes.

## Technologies

- HTML5
- CSS3
- Vanilla JavaScript
- Browser LocalStorage

There are no framework or package dependencies.

## Project structure

```text
FocusFlow/
├── index.html          Page structure and controls
├── styles.css          Dashboard and responsive layout
├── app.js              Subject management, timer, persistence, history, and statistics
├── ROADMAP.md          Milestones and project requirements
├── DEVELOPMENT_LOG.md  Development decisions, challenges, and learning topics
├── README.md           Project overview and setup
└── AGENTS.md           Workspace guidance; not needed to run the app
```

## Setup and run

1. Download or clone the project and open its folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. In VS Code, right-click `index.html` and choose **Open with Live Server**.
4. Use the page opened by Live Server. No `npm install`, build command, or backend service is required.

LocalStorage is scoped to the page's origin. For example, `http://localhost:5500` and `http://127.0.0.1:5500` use separate storage. Keep using the same origin to see the same saved data.

## LocalStorage

The app stores one JSON object under the key `focusFlowData`. It contains subjects and their ID counter, completed sessions and their ID counter, and the current timer state and session. The browser keeps this data for that origin; it is not sent to a server or synchronized between devices.

If saved JSON is malformed or fails validation, the app falls back to an empty in-memory state and displays a warning. Loading malformed data does not immediately delete the stored value. A later successful app save can replace it, so export and backup are useful future improvements.

## Screenshots

- Desktop: _Screenshot placeholder — add `screenshots/desktop.png`._
- Mobile: _Screenshot placeholder — add `screenshots/mobile.png`._

## Future improvements

- Export and import a backup of LocalStorage data.
- Add optional study goals and progress charts.
- Add history filters for subject and date range.
- Add automated browser tests for responsive layouts and user flows.
