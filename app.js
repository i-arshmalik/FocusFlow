// Subject data lives in memory and resets when the page is refreshed.
let subjects = [];
let nextSubjectId = 1;
let editingSubjectId = null;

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

subjectForm.addEventListener("submit", handleSubjectSubmit);
subjectNameInput.addEventListener("input", handleSubjectInput);
subjectCancel.addEventListener("click", resetSubjectForm);
subjectList.addEventListener("click", handleSubjectAction);

renderSubjects();
