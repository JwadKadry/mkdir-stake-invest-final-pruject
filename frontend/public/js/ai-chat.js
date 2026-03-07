const chatToggle = document.getElementById("aiChatToggle");
const chatBox = document.getElementById("aiChatBox");
const chatMessages = document.getElementById("aiChatMessages");
const chatForm = document.getElementById("aiChatForm");
const chatInput = document.getElementById("aiChatInput");

function appendMessage(text, sender = "bot") {
  if (!chatMessages) return;

  const item = document.createElement("div");
  item.className = `ai-msg ${sender}`;
  item.textContent = text;
  chatMessages.appendChild(item);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatToggle?.addEventListener("click", () => {
  chatBox?.classList.toggle("open");
});

chatForm?.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!chatInput) return;

  const message = chatInput.value.trim();
  if (!message) return;

  appendMessage(message, "user");
  chatInput.value = "";
  chatInput.disabled = true;

  try {
    const res = await fetch("/api/ai/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        message,
        page: document.body.dataset.page || "general",
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      appendMessage(
        data.message || "שירות ה-AI זמנית לא זמין. נסה שוב מאוחר יותר.",
        "bot"
      );
    } else {
      appendMessage(data.reply, "bot");
    }
  } catch (err) {
    appendMessage("לא ניתן להתחבר לעוזר כרגע.", "bot");
  } finally {
    chatInput.disabled = false;
    chatInput.focus();
  }
});
