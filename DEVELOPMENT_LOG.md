# FocusFlow – Development Log

This document records the development process, important implementation decisions, challenges, testing and learning outcomes while building FocusFlow.

## 1. Development Milestones

| Milestone | Work Completed |
|---|---|
| 1. Dashboard UI | Created the dashboard structure using HTML and styled it with CSS. Added sections for subjects, study timer, history and statistics. |
| 2. Subject Management | Implemented subject creation, editing, deletion, input validation and a subject selector. Each subject uses a stable numeric ID. |
| 3. Study Timer | Added start, pause, resume and complete functionality. Used timestamps to calculate actual study duration while excluding paused time. |
| 4. LocalStorage Persistence | Implemented saving and restoring of subjects, completed sessions and active or paused timer states using LocalStorage. Added validation for stored data. |
| 5. History and Statistics | Added completed-session history, daily and weekly study time, daily subject-wise totals, completed session count and most-studied subject. |
| 6. Responsive Design and QA | Reviewed the existing layout across desktop and mobile screen sizes. Checked navigation, cards, forms, timer and history layout. |
| 7. Final Preparation | Reviewed the application, checked JavaScript syntax, performed Git whitespace checks and prepared project documentation. |

## 2. Important Implementation Decisions

### Technology Selection
The application was built using:
- HTML5 for page structure.
- CSS3 for styling and responsive layouts.
- Vanilla JavaScript for application functionality.
- LocalStorage for saving application data in the browser.

A framework, backend or database was not required for this project.

### Subject Management
Subjects are stored as JavaScript objects containing a unique numeric ID and a name.

Stable IDs are used to associate study sessions with subjects. This prevents problems when a subject is renamed.

### Timer Implementation
The timer uses `Date.now()` to calculate elapsed time.

Instead of relying on the number of times an interval executes, timestamps are used to calculate actual elapsed time. `setInterval()` updates the displayed timer, while the elapsed duration is calculated independently.

Each running period is recorded as a separate segment. Paused periods are not included in the final study duration.

### Data Persistence
Application data is stored in LocalStorage using the key `focusFlowData`.

The saved data includes:
- Subjects.
- Completed study sessions.
- Current timer state.
- Running or paused session information.

JSON serialization and parsing are used to save and restore the data.

Saved data is validated before being loaded. If the stored data is invalid, the application falls back to a safe default state.

### History and Statistics
Completed sessions retain their subject ID and the subject name recorded when the session starts.

When displaying history and statistics, the application looks up the current subject name using its ID. If the subject has been deleted, it uses the name saved in the session.

Study durations are calculated from recorded segments. When a study segment crosses midnight, its duration is divided between the relevant local dates.

## 3. Challenges and Bugs Fixed

### Subject Persistence and Timer Issue

During development of the history and statistics features, a regression affected subject management and timer startup.

The Milestone 5 dashboard no longer contained the `subject-count` HTML element, but `renderSubjects()` still attempted to update it.

This caused a JavaScript `TypeError` when the function executed. The error interrupted subsequent operations, affecting subject saving and timer initialization.

The obsolete reference and assignment were removed from the JavaScript code. The subject management and timer functionality were then tested again.

### Renamed Subject in History

Initially, history continued displaying the old subject name after a subject was renamed.

The issue occurred because completed sessions retained the subject name recorded when the session started.

The history rendering logic was updated to look up the current subject name using its stable ID. If the subject no longer exists, the saved session name is displayed instead.

This allows history to remain readable after both renaming and deleting subjects.

### Responsive Layout

The dashboard needed to remain usable on smaller screens.

CSS media queries were used to adjust navigation, statistic cards, content sections and other elements at different viewport widths.

The application was manually checked at desktop and mobile sizes, including 390px and 320px viewport widths.

## 4. Testing and Verification

The following checks were performed during development:

| Test | Result |
|---|---|
| Add, edit and delete subjects | Passed |
| Empty subject validation | Passed |
| Start timer without selecting a subject | Passed |
| Start, pause, resume and complete timer | Passed |
| Exclude paused time from study duration | Passed |
| Restore saved subjects after refresh | Passed |
| Restore running and paused timer states | Passed |
| Display completed study sessions | Passed |
| Calculate daily and weekly study time | Passed |
| Update renamed subjects in history | Passed |
| Preserve deleted subject names in history | Passed |
| Handle malformed LocalStorage data | Passed |
| Desktop and mobile layout checks | Manually checked |

Additional verification:

- `node --check app.js` – Passed. Checks JavaScript syntax.
- `git diff --check` – Passed. Checks for whitespace errors in Git changes.
- Isolated runtime tests covered persistence, timer transitions, session restoration, history, statistics, renaming, deletion fallback and malformed LocalStorage data.

The isolated tests did not require adding a testing framework or external dependency to the project.

## 5. Tools and AI Assistance

AI tools, including ChatGPT, Codex and Claude, were used during development for:

- Breaking the assignment into manageable milestones.
- Understanding HTML, CSS and JavaScript concepts.
- Assistance with implementation and debugging.
- Reviewing code and identifying possible issues.
- Comparing changes between development milestones.
- Preparing testing steps and project documentation.

The application was reviewed and tested throughout development. Manual browser checks were also performed to verify the interface and responsive layout.

## 6. What I Learned

Working on FocusFlow helped me practise several web development concepts:

- **HTML:** Semantic elements, forms, labels and page structure.
- **CSS:** Flexbox, Grid, media queries and responsive design.
- **JavaScript:** Variables, arrays, objects, functions and event listeners.
- **DOM Manipulation:** Selecting elements, updating content and rendering lists.
- **Timer Logic:** Managing application states, timestamps and elapsed-time calculations.
- **LocalStorage:** Saving and restoring data using JSON.
- **Data Management:** Using stable IDs and maintaining relationships between subjects and sessions.
- **Statistics:** Filtering, grouping and calculating study durations.
- **Git and GitHub:** Tracking changes through commits and maintaining project history.
- **Debugging:** Using browser Developer Tools and Console messages to investigate errors.

## 7. Final Outcome

FocusFlow is a responsive, browser-based study session tracker that allows users to manage subjects, track study sessions, save their progress and review study statistics.

The project was developed incrementally, with each milestone adding and testing a specific part of the application.

The development process provided practical experience with frontend development, browser storage, JavaScript application logic, debugging and version control.