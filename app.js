// Application data is restored from LocalStorage when the page starts.
let subjects = [];
let nextSubjectId = 1;
let editingSubjectId = null;
const STORAGE_KEY = "focusFlowData";
let storageWarningMessage = "";

// A session can only be idle, running, or paused.
let timerState = "idle";
let currentSession = null;
let timerIntervalId = null;
let completedSessions = [];
let nextCompletedSessionId = 1;

// Elements used by the subject form, list, and dropdown.
const subjectForm = document.getElementById("subject-form");
const subjectNameInput = document.getElementById("subject-name");
const subjectSubmit = document.getElementById("subject-submit");
const subjectCancel = document.getElementById("subject-cancel");
const subjectMessage = document.getElementById("subject-message");
const subjectList = document.getElementById("subject-list");
const subjectEmpty = document.getElementById("subject-empty");
const subjectSelect = document.getElementById("subject-select");
const historyList = document.getElementById("history-list");
const subjectStatisticsList = document.getElementById("subject-statistics-list");
const subjectStatisticsEmpty = document.getElementById("subject-statistics-empty");
const studyTimeTodayText = document.getElementById("study-time-today");
const sessionsTodayText = document.getElementById("sessions-today");
const studyTimeWeekText = document.getElementById("study-time-week");
const mostStudiedSubjectText = document.getElementById("most-studied-subject");

// Elements used by the study timer.
const timerDisplay = document.getElementById("timer-display");
const timerDigits = document.getElementById("timer-digits");
const timerStateText = document.getElementById("timer-state");
const timerStatusBadge = document.querySelector(".timer-status");
const timerMessage = document.getElementById("timer-message");
const timerStartButton = document.getElementById("timer-start");
const timerPauseButton = document.getElementById("timer-pause");
const timerResumeButton = document.getElementById("timer-resume");
const timerCompleteButton = document.getElementById("timer-complete");

function showFormMessage(message, isError = false) {
  subjectMessage.textContent = message;
  subjectMessage.classList.toggle("is-error", isError);

  if (isError) {
    subjectNameInput.setAttribute("aria-invalid", "true");
  } else {
    subjectNameInput.removeAttribute("aria-invalid");
  }
}

function createActionButton(action, subject) {
  const button = document.createElement("button");
  const label = action === "edit" ? "Edit" : "Delete";

  button.type = "button";
  button.className = "subject-button subject-button-" + action;
  button.textContent = label;
  button.dataset.action = action;
  button.dataset.subjectId = subject.id;
  button.setAttribute("aria-label", label + " " + subject.name);

  if (action === "delete" && currentSession !== null && currentSession.subjectId === subject.id) {
    button.disabled = true;
    button.title = "Complete the session before deleting its subject.";
  }

  return button;
}

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isValidTimestamp(timestamp) {
  return Number.isFinite(timestamp) && Number.isFinite(new Date(timestamp).getTime());
}

function hasValidSegments(segments) {
  if (!Array.isArray(segments)) {
    return false;
  }

  return segments.every((segment) =>
    isPlainObject(segment) &&
    isValidTimestamp(segment.startMs) &&
    isValidTimestamp(segment.endMs) &&
    segment.endMs >= segment.startMs
  );
}

function isValidCompletedSession(session) {
  if (
    !isPlainObject(session) ||
    !Number.isSafeInteger(session.id) ||
    session.id < 1 ||
    !Number.isSafeInteger(session.subjectId) ||
    session.subjectId < 1 ||
    typeof session.subjectName !== "string" ||
    session.subjectName.trim() === "" ||
    !isValidTimestamp(session.startedAt) ||
    !isValidTimestamp(session.completedAt) ||
    session.completedAt < session.startedAt ||
    !Number.isFinite(session.durationMs) ||
    session.durationMs < 0 ||
    !hasValidSegments(session.segments)
  ) {
    return false;
  }

  let segmentDurationMs = 0;

  for (const segment of session.segments) {
    segmentDurationMs += segment.endMs - segment.startMs;
  }

  return segmentDurationMs === session.durationMs;
}

function isValidCurrentSession(session) {
  return (
    isPlainObject(session) &&
    Number.isSafeInteger(session.subjectId) &&
    session.subjectId > 0 &&
    typeof session.subjectName === "string" &&
    session.subjectName.trim() !== "" &&
    isValidTimestamp(session.startedAt) &&
    (session.currentRunStartedAt === null || isValidTimestamp(session.currentRunStartedAt)) &&
    hasValidSegments(session.segments)
  );
}

function isValidAppData(data) {
  if (
    !isPlainObject(data) ||
    !Array.isArray(data.subjects) ||
    !Array.isArray(data.completedSessions) ||
    !Number.isSafeInteger(data.nextSubjectId) ||
    !Number.isSafeInteger(data.nextCompletedSessionId) ||
    !["idle", "running", "paused"].includes(data.timerState)
  ) {
    return false;
  }

  const subjectIds = new Set();
  const subjectNames = new Set();
  let largestSubjectId = 0;

  for (const subject of data.subjects) {
    if (
      !isPlainObject(subject) ||
      !Number.isSafeInteger(subject.id) ||
      subject.id < 1 ||
      typeof subject.name !== "string" ||
      subject.name.trim() === ""
    ) {
      return false;
    }

    const normalizedName = subject.name.trim().replace(/\s+/g, " ").toLowerCase();

    if (subjectIds.has(subject.id) || subjectNames.has(normalizedName)) {
      return false;
    }

    subjectIds.add(subject.id);
    subjectNames.add(normalizedName);
    largestSubjectId = Math.max(largestSubjectId, subject.id);
  }

  if (data.nextSubjectId <= largestSubjectId) {
    return false;
  }

  const completedSessionIds = new Set();
  let largestCompletedSessionId = 0;

  for (const session of data.completedSessions) {
    if (!isValidCompletedSession(session) || completedSessionIds.has(session.id)) {
      return false;
    }

    completedSessionIds.add(session.id);
    largestCompletedSessionId = Math.max(largestCompletedSessionId, session.id);
  }

  if (data.nextCompletedSessionId <= largestCompletedSessionId) {
    return false;
  }

  if (data.timerState === "idle") {
    return data.currentSession === null;
  }

  if (
    !isValidCurrentSession(data.currentSession) ||
    !subjectIds.has(data.currentSession.subjectId)
  ) {
    return false;
  }

  if (data.timerState === "running") {
    return data.currentSession.currentRunStartedAt !== null;
  }

  return data.currentSession.currentRunStartedAt === null;
}

function resetAppData() {
  subjects = [];
  nextSubjectId = 1;
  completedSessions = [];
  nextCompletedSessionId = 1;
  timerState = "idle";
  currentSession = null;
}

function loadAppData() {
  try {
    const storedValue = localStorage.getItem(STORAGE_KEY);

    if (storedValue === null || storedValue.trim() === "") {
      return;
    }

    const savedData = JSON.parse(storedValue);

    if (!isValidAppData(savedData)) {
      resetAppData();
      storageWarningMessage = "Saved data was incomplete or damaged. The tracker started fresh.";
      return;
    }

    subjects = savedData.subjects;
    nextSubjectId = savedData.nextSubjectId;
    completedSessions = savedData.completedSessions;
    nextCompletedSessionId = savedData.nextCompletedSessionId;
    timerState = savedData.timerState;
    currentSession = savedData.currentSession;
  } catch {
    resetAppData();
    storageWarningMessage = "Saved data could not be read. The tracker started fresh.";
  }
}

function saveAppData() {
  const appData = {
    subjects: subjects,
    nextSubjectId: nextSubjectId,
    completedSessions: completedSessions,
    nextCompletedSessionId: nextCompletedSessionId,
    timerState: timerState,
    currentSession: currentSession
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
  } catch {
    showTimerMessage("This browser could not save your changes.", true);
  }
}

function renderSubjects() {
  // Keep the current selection when its subject still exists.
  const selectedId = subjectSelect.value;
  subjectList.replaceChildren();
  subjectSelect.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose a subject";
  subjectSelect.append(placeholder);

  for (const subject of subjects) {
    const listItem = document.createElement("li");
    listItem.className = "subject-list-item";

    const name = document.createElement("span");
    name.className = "subject-list-name";
    name.textContent = subject.name;

    const actions = document.createElement("div");
    actions.className = "subject-list-actions";
    actions.append(createActionButton("edit", subject));
    actions.append(createActionButton("delete", subject));

    listItem.append(name, actions);
    subjectList.append(listItem);

    const option = document.createElement("option");
    option.value = String(subject.id);
    option.textContent = subject.name;
    subjectSelect.append(option);
  }

  const selectionExists = subjects.some((subject) => String(subject.id) === selectedId);
  subjectSelect.value = selectionExists ? selectedId : "";
  subjectEmpty.hidden = subjects.length > 0;
}

function resetSubjectForm() {
  editingSubjectId = null;
  subjectForm.reset();
  subjectSubmit.textContent = "Add subject";
  subjectCancel.hidden = true;
  showFormMessage("");
  subjectNameInput.focus();
}

function handleSubjectInput() {
  // Clear old feedback as soon as the user changes the name.
  showFormMessage("");
}

function handleSubjectSubmit(event) {
  event.preventDefault();
  const wasEditingSubject = editingSubjectId !== null;

  // Remove extra spaces so names such as "Data  Structures" match "Data Structures".
  const name = subjectNameInput.value.trim().replace(/\s+/g, " ");

  if (name === "") {
    showFormMessage("Enter a subject name.", true);
    subjectNameInput.focus();
    return;
  }

  const isDuplicate = subjects.some((subject) =>
    subject.name.toLowerCase() === name.toLowerCase() && subject.id !== editingSubjectId
  );

  if (isDuplicate) {
    showFormMessage("A subject with this name already exists.", true);
    subjectNameInput.focus();
    return;
  }

  let message;

  if (editingSubjectId === null) {
    subjects.push({ id: nextSubjectId, name: name });
    nextSubjectId += 1;
    message = "Subject added.";
  } else {
    const subject = subjects.find((item) => item.id === editingSubjectId);

    if (!subject) {
      resetSubjectForm();
      showFormMessage("Subject could not be found.", true);
      return;
    }

    subject.name = name;
    message = "Subject updated.";
  }

  resetSubjectForm();
  renderSubjects();
  showFormMessage(message);
  renderDashboardStatistics();
  saveAppData();

  if (wasEditingSubject) {
    renderHistory();
  }
}

function startEditingSubject(subjectId) {
  const subject = subjects.find((item) => item.id === subjectId);

  if (!subject) {
    return;
  }

  editingSubjectId = subject.id;
  subjectNameInput.value = subject.name;
  subjectSubmit.textContent = "Save changes";
  subjectCancel.hidden = false;
  showFormMessage("");
  subjectNameInput.focus();
  subjectNameInput.select();
}

function deleteSubject(subjectId) {
  const subject = subjects.find((item) => item.id === subjectId);

  if (!subject) {
    return;
  }

  if (currentSession !== null && currentSession.subjectId === subjectId) {
    showTimerMessage("Complete the session before deleting its subject.", true);
    return;
  }

  subjects = subjects.filter((item) => item.id !== subjectId);

  if (editingSubjectId === subjectId) {
    resetSubjectForm();
  } else {
    subjectNameInput.focus();
  }

  renderSubjects();
  showFormMessage("Deleted " + subject.name + ".");
  renderDashboardStatistics();
  saveAppData();
  renderHistory();
}

function handleSubjectAction(event) {
  // One listener handles the buttons in every subject row.
  const button = event.target.closest("button[data-action]");

  if (!button || !subjectList.contains(button)) {
    return;
  }

  const subjectId = Number(button.dataset.subjectId);

  if (button.dataset.action === "edit") {
    startEditingSubject(subjectId);
  } else if (button.dataset.action === "delete") {
    deleteSubject(subjectId);
  }
}

// Timer functions
function showTimerMessage(message, isError = false) {
  timerMessage.textContent = message;
  timerMessage.classList.toggle("is-error", isError);
}

function calculateElapsedMs(now = Date.now()) {
  if (currentSession === null) {
    return 0;
  }

  let elapsedMs = 0;

  for (const segment of currentSession.segments) {
    elapsedMs += segment.endMs - segment.startMs;
  }

  if (timerState === "running" && currentSession.currentRunStartedAt !== null) {
    elapsedMs += Math.max(0, now - currentSession.currentRunStartedAt);
  }

  return elapsedMs;
}

function formatElapsedTime(elapsedMs) {
  const totalSeconds = Math.floor(Math.max(0, elapsedMs) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return String(hours).padStart(2, "0") + ":" +
    String(minutes).padStart(2, "0") + ":" +
    String(seconds).padStart(2, "0");
}

function updateTimerDisplay() {
  const formattedTime = formatElapsedTime(calculateElapsedMs());

  timerDigits.textContent = formattedTime;
  timerDisplay.setAttribute("aria-label", "Elapsed study time " + formattedTime + ".");
}

function renderTimerControls() {
  const isIdle = timerState === "idle";
  const isRunning = timerState === "running";
  const isPaused = timerState === "paused";

  timerStartButton.hidden = !isIdle;
  timerStartButton.disabled = !isIdle;
  timerPauseButton.hidden = !isRunning;
  timerPauseButton.disabled = !isRunning;
  timerResumeButton.hidden = !isPaused;
  timerResumeButton.disabled = !isPaused;
  timerCompleteButton.hidden = isIdle;
  timerCompleteButton.disabled = isIdle;
  subjectSelect.disabled = !isIdle;

  if (isRunning) {
    timerStateText.textContent = "Running";
  } else if (isPaused) {
    timerStateText.textContent = "Paused";
  } else {
    timerStateText.textContent = "Ready";
  }

  timerStatusBadge.classList.toggle("is-running", isRunning);
  timerStatusBadge.classList.toggle("is-paused", isPaused);
}

function stopTimerDisplayInterval() {
  if (timerIntervalId !== null) {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function startTimerDisplayInterval() {
  stopTimerDisplayInterval();
  updateTimerDisplay();
  timerIntervalId = setInterval(updateTimerDisplay, 1000);
}

function endCurrentRunningSegment(endMs) {
  if (currentSession === null || currentSession.currentRunStartedAt === null) {
    return;
  }

  const segmentEndMs = Math.max(endMs, currentSession.currentRunStartedAt);
  currentSession.segments.push({
    startMs: currentSession.currentRunStartedAt,
    endMs: segmentEndMs
  });
  currentSession.currentRunStartedAt = null;
}

function startStudySession() {
  if (timerState !== "idle") {
    return;
  }

  const subjectId = Number(subjectSelect.value);
  const subject = subjects.find((item) => item.id === subjectId);

  if (!subject) {
    showTimerMessage("Choose a subject before starting.", true);
    subjectSelect.focus();
    return;
  }

  const startedAt = Date.now();
  currentSession = {
    subjectId: subject.id,
    subjectName: subject.name,
    startedAt: startedAt,
    currentRunStartedAt: startedAt,
    segments: []
  };
  timerState = "running";

  renderSubjects();
  renderTimerControls();
  showTimerMessage("Study session started.");
  saveAppData();
  startTimerDisplayInterval();
}

function pauseStudySession() {
  if (timerState !== "running" || currentSession === null) {
    return;
  }

  endCurrentRunningSegment(Date.now());
  timerState = "paused";
  stopTimerDisplayInterval();
  updateTimerDisplay();
  renderTimerControls();
  showTimerMessage("Session paused.");
  saveAppData();
}

function resumeStudySession() {
  if (timerState !== "paused" || currentSession === null) {
    return;
  }

  currentSession.currentRunStartedAt = Date.now();
  timerState = "running";

  renderTimerControls();
  showTimerMessage("Session resumed.");
  saveAppData();
  startTimerDisplayInterval();
}

function completeStudySession() {
  if (timerState === "idle" || currentSession === null) {
    return;
  }

  let completedAt = Math.max(Date.now(), currentSession.startedAt);

  for (const segment of currentSession.segments) {
    completedAt = Math.max(completedAt, segment.endMs);
  }

  if (timerState === "running") {
    completedAt = Math.max(completedAt, currentSession.currentRunStartedAt);
    endCurrentRunningSegment(completedAt);
  }

  stopTimerDisplayInterval();

  const elapsedMs = calculateElapsedMs();
  const completedSession = {
    id: nextCompletedSessionId,
    subjectId: currentSession.subjectId,
    subjectName: currentSession.subjectName,
    startedAt: currentSession.startedAt,
    completedAt: completedAt,
    durationMs: elapsedMs,
    segments: currentSession.segments.map((segment) => ({
      startMs: segment.startMs,
      endMs: segment.endMs
    }))
  };
  const completedSubjectName = currentSession.subjectName;

  completedSessions.push(completedSession);
  nextCompletedSessionId += 1;
  currentSession = null;
  timerState = "idle";

  renderSubjects();
  renderTimerControls();
  updateTimerDisplay();
  showTimerMessage(
    "Completed " + formatElapsedTime(elapsedMs) + " of " + completedSubjectName + "."
  );
  renderHistory();
  renderDashboardStatistics();
  saveAppData();
}

// History and statistics functions
function formatStudyDuration(durationMs) {
  const totalMinutes = Math.floor(Math.max(0, durationMs) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return hours + "h " + String(minutes).padStart(2, "0") + "m";
}

function formatSessionDate(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(timestamp));
}

function formatSessionStartTime(timestamp) {
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(timestamp));
}

function getTodayPeriod() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  return {
    startMs: start.getTime(),
    endMs: end.getTime()
  };
}

function getCurrentWeekPeriod() {
  const now = new Date();
  const daysSinceMonday = (now.getDay() + 6) % 7;
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysSinceMonday
  );
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);

  return {
    startMs: start.getTime(),
    endMs: end.getTime()
  };
}

function addSubjectStudyTime(subjectTotals, session, durationMs) {
  let subjectTotal = subjectTotals.find((item) => item.subjectId === session.subjectId);

  if (!subjectTotal) {
    const currentSubject = subjects.find((subject) => subject.id === session.subjectId);
    const subjectName = currentSubject ? currentSubject.name : session.subjectName;

    subjectTotal = {
      subjectId: session.subjectId,
      subjectName: subjectName,
      durationMs: 0
    };
    subjectTotals.push(subjectTotal);
  }

  subjectTotal.durationMs += durationMs;
}

function calculateStudyStatistics(periodStartMs = null, periodEndMs = null) {
  const statistics = {
    totalMs: 0,
    subjectTotals: []
  };

  for (const session of completedSessions) {
    for (const segment of session.segments) {
      let studiedMs = segment.endMs - segment.startMs;

      if (periodStartMs !== null && periodEndMs !== null) {
        const overlapStart = Math.max(segment.startMs, periodStartMs);
        const overlapEnd = Math.min(segment.endMs, periodEndMs);
        studiedMs = Math.max(0, overlapEnd - overlapStart);
      }

      if (studiedMs === 0) {
        continue;
      }

      statistics.totalMs += studiedMs;
      addSubjectStudyTime(statistics.subjectTotals, session, studiedMs);
    }
  }

  return statistics;
}

function renderHistory() {
  historyList.replaceChildren();

  if (completedSessions.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    const emptyState = document.createElement("div");
    const title = document.createElement("strong");
    const message = document.createElement("p");

    cell.colSpan = 4;
    emptyState.className = "empty-state";
    title.textContent = "No completed sessions yet";
    message.textContent = "Completed sessions will appear here.";
    emptyState.append(title, message);
    cell.append(emptyState);
    row.append(cell);
    historyList.append(row);
    return;
  }

  const newestFirst = completedSessions.slice().sort((first, second) =>
    second.completedAt - first.completedAt
  );

  for (const session of newestFirst) {
    const row = document.createElement("tr");
    const currentSubject = subjects.find((subject) => subject.id === session.subjectId);
    const subjectName = currentSubject ? currentSubject.name : session.subjectName;
    const details = [
      subjectName,
      formatSessionDate(session.startedAt),
      formatSessionStartTime(session.startedAt),
      formatElapsedTime(session.durationMs)
    ];

    for (const detail of details) {
      const cell = document.createElement("td");
      cell.textContent = detail;
      row.append(cell);
    }

    historyList.append(row);
  }
}

function renderSubjectStatistics(subjectTotals) {
  subjectStatisticsList.replaceChildren();
  subjectStatisticsEmpty.hidden = subjectTotals.length > 0;

  if (subjectTotals.length === 0) {
    return;
  }

  let largestSubjectTotal = 0;

  for (const subjectTotal of subjectTotals) {
    largestSubjectTotal = Math.max(largestSubjectTotal, subjectTotal.durationMs);
  }
  const longestFirst = subjectTotals.slice().sort((first, second) =>
    second.durationMs - first.durationMs
  );

  for (const subjectTotal of longestFirst) {
    const item = document.createElement("li");
    const heading = document.createElement("div");
    const name = document.createElement("span");
    const duration = document.createElement("span");
    const track = document.createElement("div");
    const fill = document.createElement("div");

    item.className = "subject-statistics-item";
    heading.className = "subject-statistics-heading";
    name.className = "subject-statistics-name";
    duration.className = "subject-statistics-time";
    track.className = "subject-statistics-track";
    track.setAttribute("aria-hidden", "true");
    fill.className = "subject-statistics-fill";

    name.textContent = subjectTotal.subjectName;
    duration.textContent = formatStudyDuration(subjectTotal.durationMs);
    fill.style.width = String((subjectTotal.durationMs / largestSubjectTotal) * 100) + "%";

    track.append(fill);
    heading.append(name, duration);
    item.append(heading, track);
    subjectStatisticsList.append(item);
  }
}

function renderDashboardStatistics() {
  const today = getTodayPeriod();
  const week = getCurrentWeekPeriod();
  const todayStatistics = calculateStudyStatistics(today.startMs, today.endMs);
  const weekStatistics = calculateStudyStatistics(week.startMs, week.endMs);
  const sessionsCompletedToday = completedSessions.filter((session) =>
    session.completedAt >= today.startMs && session.completedAt < today.endMs
  );
  const allTimeStatistics = calculateStudyStatistics();

  studyTimeTodayText.textContent = formatStudyDuration(todayStatistics.totalMs);
  sessionsTodayText.textContent = String(sessionsCompletedToday.length);
  studyTimeWeekText.textContent = formatStudyDuration(weekStatistics.totalMs);
  renderSubjectStatistics(todayStatistics.subjectTotals);

  let mostStudiedSubject = null;

  for (const subjectTotal of allTimeStatistics.subjectTotals) {
    if (mostStudiedSubject === null || subjectTotal.durationMs > mostStudiedSubject.durationMs) {
      mostStudiedSubject = subjectTotal;
    }
  }

  mostStudiedSubjectText.textContent =
    mostStudiedSubject === null ? "—" : mostStudiedSubject.subjectName;
}

subjectForm.addEventListener("submit", handleSubjectSubmit);
subjectNameInput.addEventListener("input", handleSubjectInput);
subjectCancel.addEventListener("click", resetSubjectForm);
subjectList.addEventListener("click", handleSubjectAction);
timerStartButton.addEventListener("click", startStudySession);
timerPauseButton.addEventListener("click", pauseStudySession);
timerResumeButton.addEventListener("click", resumeStudySession);
timerCompleteButton.addEventListener("click", completeStudySession);

loadAppData();
renderSubjects();

if (currentSession !== null) {
  subjectSelect.value = String(currentSession.subjectId);
}

renderHistory();
renderDashboardStatistics();
renderTimerControls();
updateTimerDisplay();

if (timerState === "running") {
  startTimerDisplayInterval();
}

if (storageWarningMessage !== "") {
  showTimerMessage(storageWarningMessage, true);
}
