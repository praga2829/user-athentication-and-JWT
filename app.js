const $ = (id) => document.getElementById(id);
const auth = $("auth");
const dashboard = $("dashboard");
const message = $("message");

function say(text) { message.textContent = text; }

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

$("showLogin").onclick = () => {
  $("loginForm").classList.remove("hidden");
  $("registerForm").classList.add("hidden");
  $("showLogin").classList.add("active");
  $("showRegister").classList.remove("active");
  say("");
};

$("showRegister").onclick = () => {
  $("registerForm").classList.remove("hidden");
  $("loginForm").classList.add("hidden");
  $("showRegister").classList.add("active");
  $("showLogin").classList.remove("active");
  say("");
};

$("loginForm").onsubmit = async (event) => {
  event.preventDefault();
  try {
    const result = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: $("loginEmail").value, password: $("loginPassword").value })
    });
    say(result.message);
    await openDashboard(result.user);
  } catch (error) { say(error.message); }
};

$("registerForm").onsubmit = async (event) => {
  event.preventDefault();
  try {
    const result = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: $("registerName").value,
        email: $("registerEmail").value,
        password: $("registerPassword").value
      })
    });
    say(result.message);
    await openDashboard(result.user);
  } catch (error) { say(error.message); }
};

async function openDashboard(user) {
  auth.classList.add("hidden");
  dashboard.classList.remove("hidden");
  $("welcomeText").textContent = `Welcome, ${user.name}`;
  await loadGoals();
}

async function loadGoals() {
  try {
    const result = await api("/api/goals");
    $("goalList").innerHTML = "";
    result.goals.forEach(addGoalToPage);
  } catch (error) { say(error.message); }
}

function addGoalToPage(goal) {
  const li = document.createElement("li");
  if (goal.completed) li.classList.add("done");
  const span = document.createElement("span");
  span.textContent = goal.title;
  const toggle = document.createElement("button");
  toggle.textContent = goal.completed ? "Undo" : "Done";
  toggle.onclick = async () => {
    try {
      await api(`/api/goals/${goal.id}`, {
        method: "PATCH",
        body: JSON.stringify({ completed: !goal.completed })
      });
      await loadGoals();
    } catch (error) { say(error.message); }
  };
  const remove = document.createElement("button");
  remove.textContent = "Delete";
  remove.className = "secondary";
  remove.onclick = async () => {
    try {
      await api(`/api/goals/${goal.id}`, { method: "DELETE" });
      await loadGoals();
    } catch (error) { say(error.message); }
  };
  li.append(span, toggle, remove);
  $("goalList").appendChild(li);
}

$("goalForm").onsubmit = async (event) => {
  event.preventDefault();
  try {
    await api("/api/goals", {
      method: "POST",
      body: JSON.stringify({ title: $("goalTitle").value })
    });
    $("goalTitle").value = "";
    await loadGoals();
    say("Goal added.");
  } catch (error) { say(error.message); }
};

$("logout").onclick = async () => {
  try {
    const result = await api("/api/auth/logout", { method: "POST" });
    dashboard.classList.add("hidden");
    auth.classList.remove("hidden");
    say(result.message);
  } catch (error) { say(error.message); }
};

// If a valid login cookie already exists, restore the dashboard.
(async () => {
  try {
    const result = await api("/api/auth/me");
    await openDashboard(result.user);
  } catch { /* User is not logged in. */ }
})();
