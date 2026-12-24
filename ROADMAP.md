# FocusFlow – Study Session Tracker

## Progress

- [x] Milestones 1–6 are complete. The project owner manually checked desktop and mobile layouts.
- [x] Milestone 7 final project preparation and documentation are complete.

## Requirements

FocusFlow is a responsive, browser-based study tracker built with HTML, CSS, vanilla JavaScript, and LocalStorage. It needs to

- Add, edit, and delete study subjects.
- Require a subject before starting a session.
- Start, pause, resume, and complete a session.
- Keep a history of completed sessions.
- Show daily study time and time spent on each subject.
- Restore saved data after a refresh.
- Work on narrow and wide screens.

The timer should measure time actually studied. Paused time does not count. Completed sessions should keep their subject name so history remains readable after a subject is deleted. While a session is active or paused, keep its subject fixed and prevent deleting that subject until the session is completed.

Show today's total alongside today's subject-wise totals. Use the browser's local date for the day. If a session crosses midnight, count each studied portion toward the day when it occurred.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure, forms, timer controls, history, and summaries. |
| `styles.css` | Layout, typography, controls, and responsive styles. |
| `app.js` | Subject management, timer, storage, history, and summaries. Keep related functions in clearly labeled sections. |

This roadmap and `AGENTS.md` are already present. Create the three application files as their milestones begin.

## Milestone 1 – Page structure

Create `index.html` and `styles.css`. Add the viewport setting and link the stylesheet. Build labeled areas for subjects, the timer, history, and daily summaries. Use placeholder text until the JavaScript is ready.

**Learn** semantic HTML, form labels, CSS selectors, spacing, and the box model.

**Test** Open `index.html` in a browser. Check that the stylesheet loads, headings make sense, and each input has a visible label. Resize the window and check that content remains readable.

## Milestone 2 – Subject management

Create `app.js` and link it from `index.html`. Modify the page and styles as needed. Store subjects in an array using a stable ID and a name for each one. Add, edit, and delete subjects, then update the displayed list and subject selector. Reject blank names.

**Learn** arrays, objects, functions, DOM selection, event listeners, and rendering lists.

**Test** Add two subjects, edit one, and delete the other. Try submitting a blank name. Check that the list and selector match. Changes are still temporary until the storage milestone.

## Milestone 3 – Study timer

Modify `app.js`, `index.html`, and `styles.css`. Start only when a subject is selected. Add pause, resume, and complete controls. Record the start and end of each running period so pauses are excluded. On completion, keep the subject ID, its name, the studied periods, and the total duration in memory. Update which controls are available as the timer changes state.

**Learn** state, timestamps with `Date.now()`, intervals for updating the display, and calculating elapsed time from timestamps.

**Test** Try starting without a subject. Start a session, pause it, wait, resume it, and complete it. Confirm the paused time is excluded and a completed session is added once. Check that the subject cannot change or be deleted during the session.

## Milestone 4 – Save and restore

Modify `app.js`. Save subjects, completed sessions, and the current session state in LocalStorage. Load them when the page opens. Save after each change. If a running session is restored, calculate elapsed time from its saved timestamp. Handle missing or unreadable saved data with a clear default state.

**Learn** LocalStorage, JSON serialization, parsing, and initializing application state.

**Test** Add subjects and complete a session, then refresh in the same browser. Check the data remains. Refresh during a running session and again while paused. Confirm the running timer continues and the paused timer stays paused. Browser handling of LocalStorage for files opened directly can vary, so check in the browser you plan to use for the demo.

## Milestone 5 – History and daily summaries

Modify `app.js`, `index.html`, and `styles.css`. Display completed sessions with their subject, date, and duration. Add the total for today and a breakdown by subject. Group studied periods by local date, splitting any period that crosses midnight. Keep deleted subjects visible in history and totals using their saved names.

**Learn** filtering, grouping, summing, local dates, and formatting durations.

**Test** Complete sessions for two subjects. Add their durations by hand and compare them with the displayed totals. Check a zero-session day, a renamed subject, and a deleted subject. Use sample timestamps around midnight to check the date split.

## Milestone 6 – Responsive layout and final checks

Modify `styles.css` and, where needed, `index.html` and `app.js`. Adjust the layout for small screens, make controls easy to use, and show helpful empty states. Review keyboard navigation and visible focus.

**Learn** Flexbox or Grid, media queries, responsive sizing, and basic accessibility checks.

**Test** Try narrow and wide browser widths, navigate with the keyboard, and complete the full add-subject → study → refresh → review-history flow. Check that text and controls remain visible and that totals still match.

## Milestone 7 – Final project preparation and documentation

Review the completed application, run the JavaScript syntax and Git whitespace checks, and document setup, features, LocalStorage behavior, and development history in `README.md` and `DEVELOPMENT_LOG.md`.

**Learn** How to explain a small web project, record implementation decisions, and distinguish manual checks from automated checks.

**Test** Run `node --check app.js` and `git diff --check`. Review the README setup steps and the development log against the actual project history.

## Working rhythm

Finish and test one milestone before starting the next. Explain each new function in plain language and keep the code small enough to trace by hand. No framework, Node.js, database, or backend service is needed.
