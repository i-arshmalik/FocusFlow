// Subject data lives in memory and resets when the page is refreshed.
let subjects = [];
let nextSubjectId = 1;
let editingSubjectId = null;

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
const subjectCount = document.getElementById("subject-count");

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
  subjectCount.textContent = String(subjects.length);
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

  subjects = subjects.filter((item) => item.id !== subjectId);

  if (editingSubjectId === subjectId) {
    resetSubjectForm();
  } else {
    subjectNameInput.focus();
  }

  renderSubjects();
  showFormMessage("Deleted " + subject.name + ".");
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
}

function resumeStudySession() {
  if (timerState !== "paused" || currentSession === null) {
    return;
  }

  currentSession.currentRunStartedAt = Date.now();
  timerState = "running";

  renderTimerControls();
  showTimerMessage("Session resumed.");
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
}

subjectForm.addEventListener("submit", handleSubjectSubmit);
subjectNameInput.addEventListener("input", handleSubjectInput);
subjectCancel.addEventListener("click", resetSubjectForm);
subjectList.addEventListener("click", handleSubjectAction);
timerStartButton.addEventListener("click", startStudySession);
timerPauseButton.addEventListener("click", pauseStudySession);
timerResumeButton.addEventListener("click", resumeStudySession);
timerCompleteButton.addEventListener("click", completeStudySession);

renderSubjects();
renderTimerControls();
updateTimerDisplay();
