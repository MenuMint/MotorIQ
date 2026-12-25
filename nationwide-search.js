const assistantPanel = document.querySelector("#assistant-panel");
const chatMessages = document.querySelector("#chat-messages");
const chatInput = document.querySelector("#chat-input");
const toast = document.querySelector("#toast");
let toastTimer;

function openAssistant(prompt) {
  assistantPanel.hidden = false;
  if (prompt) {
    chatInput.value = prompt;
    sendMessage(prompt);
  } else {
    chatInput.focus();
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function addMessage(text, sender) {
  const bubble = document.createElement("div");
  bubble.className = `chat-bubble ${sender}`;
  bubble.textContent = text;
  chatMessages.append(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getAnswer(question) {
  const text = question.toLowerCase();
  if (/(find|mechanic|repair shop|near me|local shop)/.test(text)) {
    return "Head to “Find a mechanic” and enter a city or ZIP code to search for real repair shops nationwide using Google Maps. Check the listing details before visiting.";
  }
  if (/(check engine|warning light|dashboard light|engine light)/.test(text)) {
    return "A check-engine light can have many causes, from a loose gas cap to an engine or emissions issue. If it’s flashing, or the car is running rough, overheating, or losing power, stop somewhere safe and arrange professional help. Otherwise, a mechanic can read the diagnostic code and explain next steps.";
  }
  if (/(noise|squeak|knock|rattle|sound)/.test(text)) {
    return "A new sound is worth paying attention to. Note when it happens (braking, turning, accelerating, or idling) and where it seems to come from. If you hear grinding, feel a change in steering or braking, or the noise is sudden and severe, stop driving and contact a mechanic.";
  }
  if (/(start|starting|battery|clicking|won't start|wont start)/.test(text)) {
    return "A no-start can come from a weak battery, loose connection, starter, or fuel/ignition issue. Do the dash lights dim when you try? Repeated clicking often points to low battery power, but a proper test can confirm it. Avoid jump-starting a damaged or leaking battery.";
  }
  if (/(oil|maintenance|service|filter)/.test(text)) {
    return "For maintenance intervals and fluid specifications, check your owner’s manual for your exact year, make, and model. MotorIQ’s parts links are starting points; confirm fitment before ordering.";
  }
  if (/(part|shop|buy|affiliate)/.test(text)) {
    return "The Parts & Gear section has starting points for common car essentials. Links currently open store searches; product fitment and availability vary, so verify compatibility before buying.";
  }
  if (/(website|motoriq|motor iq|what can you do|help)/.test(text)) {
    return "MotorIQ brings together plain-language car guidance, mechanic discovery, and links to common car parts. This assistant is a demo and isn’t connected to a live AI service yet.";
  }
  return "I can share general guidance about common car symptoms and help you navigate MotorIQ. Tell me what you’re noticing, including when it happens and any warning lights. I can’t diagnose a vehicle remotely, so a qualified mechanic should check safety concerns.";
}

function sendMessage(text) {
  const question = text.trim();
  if (!question) return;
  addMessage(question, "user");
  chatInput.value = "";
  window.setTimeout(() => addMessage(getAnswer(question), "bot"), 250);
}

document.querySelector("#vehicle-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const year = document.querySelector("#vehicle-year").value.trim();
  const make = document.querySelector("#vehicle-make").value.trim();
  const model = document.querySelector("#vehicle-model").value.trim();
  if (!year || !make || !model) return;
  openAssistant();
  sendMessage(`My vehicle is a ${year} ${make} ${model}. Please use these details when helping me with car questions.`);
});

document.querySelectorAll("[data-open-assistant]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    openAssistant();
  });
});

document.querySelector(".chat-close").addEventListener("click", () => {
  assistantPanel.hidden = true;
});

document.querySelector("#chat-form").addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(chatInput.value);
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => sendMessage(button.dataset.prompt));
});

document.querySelectorAll("[data-symptom]").forEach((button) => {
  button.addEventListener("click", () => {
    const symptom = button.dataset.symptom;
    openAssistant(`I have a question about ${symptom}`);
  });
});



document.querySelector("#mechanic-search").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.querySelector("#location-input");
  const location = input.value.trim();
  const message = document.querySelector("#results-message");
  const results = document.querySelector("#mechanic-results");

  if (!location) {
    message.textContent = "Enter a U.S. city, state, or ZIP code.";
    input.focus();
    return;
  }

  message.textContent = "Live repair shop search for " + location;
  results.replaceChildren();

  const title = document.createElement("h3");
  title.textContent = "Auto repair shops near " + location;
  const note = document.createElement("p");
  note.textContent = "These are live Google Maps search results, not MotorIQ partner listings. Check each shop's details before visiting.";

  const frame = document.createElement("iframe");
  frame.title = "Live auto repair shop map near " + location;
  frame.src = "https://www.google.com/maps?q=" + encodeURIComponent("auto repair shops near " + location) + "&output=embed";
  frame.style.cssText = "display:block;width:100%;height:480px;border:0;border-radius:14px;margin-top:16px;background:#101820";
  frame.setAttribute("loading", "eager");
  frame.setAttribute("allowfullscreen", "");
  frame.setAttribute("referrerpolicy", "no-referrer-when-downgrade");

  const link = document.createElement("a");
  link.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("auto repair shops near " + location);
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "Open live repair shop results in Google Maps";
  link.style.cssText = "display:inline-block;margin-top:14px;color:#55caff;font-weight:700";

  results.append(title, note, frame, link);
  results.scrollIntoView({ behavior: "smooth", block: "start" });
});

const menuToggle = document.querySelector(".menu-toggle");
menuToggle.addEventListener("click", () => {
  const nav = document.querySelector(".main-nav");
  const isOpen = nav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

document.querySelectorAll(".main-nav a").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelector(".main-nav").classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  });
});
