// Relative URL: Nginx forwards /api/... to the Flask backend,
// so this works the same on your laptop and on EC2.
const API_URL = "/api/notes";

const form = document.getElementById("note-form");
const input = document.getElementById("note-input");
const addButton = document.getElementById("add-button");
const list = document.getElementById("notes-list");
const count = document.getElementById("count");
const empty = document.getElementById("empty");
const message = document.getElementById("message");

let messageTimer;

// Show a green (success) or red (error) message for 3 seconds
function showMessage(text, type) {
  message.textContent = text;
  message.className = "message " + type;
  message.hidden = false;
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => (message.hidden = true), 3000);
}

// Call the backend. Returns the JSON reply, or throws a readable error.
async function api(url, options = {}) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("Cannot reach the server");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new Error(data?.error || `Request failed (HTTP ${response.status})`);
  }
  return data;
}

// Draw the notes on the page
function render(notes) {
  list.replaceChildren();
  count.textContent = notes.length;
  empty.hidden = notes.length > 0;

  for (const note of notes) {
    const item = document.createElement("li");

    const text = document.createElement("span");
    text.textContent = note.text; // textContent prevents HTML injection

    const button = document.createElement("button");
    button.textContent = "Delete";
    button.addEventListener("click", () => deleteNote(note.id));

    item.append(text, button);
    list.append(item);
  }
}

async function loadNotes() {
  try {
    render(await api(API_URL));
  } catch (error) {
    showMessage(error.message, "error");
  }
}

async function deleteNote(id) {
  try {
    await api(`${API_URL}/${id}`, { method: "DELETE" });
    showMessage("Note deleted", "success");
  } catch (error) {
    showMessage(error.message, "error");
  }
  loadNotes();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault(); // don't reload the page

  const text = input.value.trim();
  if (!text) {
    showMessage("Please type a note first", "error");
    return;
  }

  addButton.disabled = true;
  try {
    await api(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    input.value = "";
    showMessage("Note added", "success");
    loadNotes();
  } catch (error) {
    showMessage(error.message, "error");
  } finally {
    addButton.disabled = false;
  }
});

loadNotes(); // load existing notes when the page opens
