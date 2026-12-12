const loginView = document.querySelector("#login-view");
const chatView = document.querySelector("#chat-view");
const loginForm = document.querySelector("#login-form");
const loginError = document.querySelector("#login-error");
const passwordInput = document.querySelector("#password");
const messagesEl = document.querySelector("#messages");
const welcomeView = document.querySelector("#welcome-view");
const chatForm = document.querySelector("#chat-form");
const messageInput = document.querySelector("#message-input");
const sendButton = document.querySelector("#send-button");
const statusText = document.querySelector("#status-text");
const toastEl = document.querySelector("#toast");

let history = [];
let busy = false;
let toastTimer;

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
}

function showLogin() {
  loginView.hidden = false;
  chatView.hidden = true;
  statusText.textContent = "LOCKED";
}

function showChat() {
  loginView.hidden = true;
  chatView.hidden = false;
  statusText.textContent = "PRIVATE SESSION";
  messageInput.focus();
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || `Request failed (${response.status}).`);
  return body;
}

function addMessage(role, text, typing = false) {
  welcomeView.hidden = true;
  messagesEl.classList.add("active");
  const article = document.createElement("article");
  article.className = `message ${role}${typing ? " typing" : ""}`;
  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "assistant" ? "U" : "B";
  const body = document.createElement("div");
  body.className = "message-body";
  const label = document.createElement("div");
  label.className = "message-role";
  label.textContent = role === "assistant" ? "Ultron" : "Boss";
  const content = document.createElement("div");
  content.className = "message-text";
  content.textContent = text;
  body.append(label, content);
  article.append(avatar, body);
  messagesEl.append(article);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return { article, content };
}

function setBusy(value) {
  busy = value;
  sendButton.disabled = value;
  messageInput.disabled = value;
  statusText.textContent = value ? "THINKING" : "PRIVATE SESSION";
}

async function sendMessage(rawText) {
  const text = rawText.trim();
  if (!text || busy) return;
  history.push({ role: "user", content: text });
  addMessage("user", text);
  messageInput.value = "";
  messageInput.style.height = "auto";
  setBusy(true);
  const pending = addMessage("assistant", "Composing reply", true);
  try {
    const response = await api("/api/chat", {
      method: "POST",
      body: JSON.stringify({ messages: history.slice(-24) }),
    });
    pending.article.remove();
    history.push({ role: "assistant", content: response.reply });
    addMessage("assistant", response.reply);
  } catch (error) {
    pending.article.remove();
    history.pop();
    addMessage("assistant", error.message || "The channel failed. Try again.");
    if (error.message.includes("Sign in")) showLogin();
  } finally {
    setBusy(false);
    messageInput.focus();
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.textContent = "";
  const button = loginForm.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    await api("/api/login", { method: "POST", body: JSON.stringify({ password: passwordInput.value }) });
    passwordInput.value = "";
    showChat();
  } catch (error) {
    loginError.textContent = error.message || "Could not open the channel.";
  } finally {
    button.disabled = false;
  }
});

document.querySelector("#show-password").addEventListener("click", (event) => {
  const visible = passwordInput.type === "text";
  passwordInput.type = visible ? "password" : "text";
  event.currentTarget.setAttribute("aria-label", visible ? "Show password" : "Hide password");
});

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(messageInput.value);
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 180)}px`;
});

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    chatForm.requestSubmit();
  }
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    messageInput.value = button.dataset.prompt || "";
    messageInput.focus();
    messageInput.dispatchEvent(new Event("input"));
  });
});

document.querySelector("#logout-button").addEventListener("click", async () => {
  try { await api("/api/logout", { method: "POST", body: "{}" }); } catch { /* local lock still applies */ }
  history = [];
  messagesEl.replaceChildren();
  messagesEl.classList.remove("active");
  welcomeView.hidden = false;
  showLogin();
});

(async () => {
  try {
    const session = await api("/api/session");
    if (session.authenticated) showChat(); else showLogin();
  } catch {
    showLogin();
    showToast("Server not ready. Check the Vercel environment settings.");
  }
})();

