(function () {
  "use strict";

  const CONFIG = {
    apiUrl: window.MI_CHATBOT_API_URL || "http://localhost:4000",
    storeId: null,
    position: "bottom-right",
    primaryColor: "#007bff",
    textColor: "#333333",
    backgroundColor: "#ffffff",
  };

  let isOpen = false;
  let messageHistory = [];
  let storeConfig = null;

  function init(config) {
    if (config.storeId) CONFIG.storeId = config.storeId;
    if (config.apiUrl) CONFIG.apiUrl = config.apiUrl;
    if (config.position) CONFIG.position = config.position;
    if (config.primaryColor) CONFIG.primaryColor = config.primaryColor;
    if (config.textColor) CONFIG.textColor = config.textColor;
    if (config.backgroundColor) CONFIG.backgroundColor = config.backgroundColor;

    if (!CONFIG.storeId) {
      console.error("mi-chatbot: Se requiere storeId");
      return;
    }

    loadStoreConfig();
    createWidget();
  }

  async function loadStoreConfig() {
    try {
      const res = await fetch(`${CONFIG.apiUrl}/api/sellers/${CONFIG.storeId}/config`);
      if (res.ok) {
        storeConfig = await res.json();
      }
    } catch (err) {
      console.error("mi-chatbot: Error al cargar configuración:", err);
    }
  }

  function createWidget() {
    const widget = document.createElement("div");
    widget.id = "mi-chatbot-widget";
    widget.innerHTML = `
      <div id="mi-chatbot-button" class="mi-chatbot-button">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      </div>
      <div id="mi-chatbot-modal" class="mi-chatbot-modal" style="display: none;">
        <div class="mi-chatbot-header">
          <div class="mi-chatbot-header-content">
            <h3 id="mi-chatbot-title">${storeConfig?.name || "Chat de ayuda"}</h3>
            <p id="mi-chatbot-subtitle">${storeConfig?.description || "¿En qué puedo ayudarte?"}</p>
          </div>
          <button id="mi-chatbot-close" class="mi-chatbot-close" aria-label="Cerrar chat">×</button>
        </div>
        <div id="mi-chatbot-messages" class="mi-chatbot-messages"></div>
        <div class="mi-chatbot-input-container">
          <input
            type="text"
            id="mi-chatbot-input"
            class="mi-chatbot-input"
            placeholder="Escribe tu mensaje..."
            autocomplete="off"
          />
          <button id="mi-chatbot-send" class="mi-chatbot-send" aria-label="Enviar mensaje">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(widget);
    injectStyles();
    attachEvents();
    addWelcomeMessage();
  }

  function injectStyles() {
    const style = document.createElement("style");
    style.textContent = `
      #mi-chatbot-widget {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        box-sizing: border-box;
      }

      .mi-chatbot-button {
        position: fixed;
        ${CONFIG.position.includes("right") ? "right: 20px;" : "left: 20px;"}
        ${CONFIG.position.includes("bottom") ? "bottom: 20px;" : "top: 20px;"}
        width: 60px;
        height: 60px;
        background-color: ${CONFIG.primaryColor};
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 9998;
        transition: transform 0.2s, box-shadow 0.2s;
      }

      .mi-chatbot-button:hover {
        transform: scale(1.05);
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
      }

      .mi-chatbot-modal {
        position: fixed;
        ${CONFIG.position.includes("right") ? "right: 20px;" : "left: 20px;"}
        ${CONFIG.position.includes("bottom") ? "bottom: 100px;" : "top: 100px;"}
        width: 380px;
        max-width: calc(100vw - 40px);
        height: 600px;
        max-height: calc(100vh - 140px);
        background-color: ${CONFIG.backgroundColor};
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        display: flex;
        flex-direction: column;
        z-index: 9999;
        overflow: hidden;
      }

      .mi-chatbot-header {
        background-color: ${CONFIG.primaryColor};
        color: white;
        padding: 16px;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
      }

      .mi-chatbot-header-content h3 {
        margin: 0 0 4px 0;
        font-size: 18px;
        font-weight: 600;
      }

      .mi-chatbot-header-content p {
        margin: 0;
        font-size: 12px;
        opacity: 0.9;
      }

      .mi-chatbot-close {
        background: none;
        border: none;
        color: white;
        font-size: 28px;
        line-height: 1;
        cursor: pointer;
        padding: 0;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
        transition: background-color 0.2s;
      }

      .mi-chatbot-close:hover {
        background-color: rgba(255, 255, 255, 0.2);
      }

      .mi-chatbot-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        background-color: #f8f9fa;
      }

      .mi-chatbot-message {
        max-width: 80%;
        padding: 10px 14px;
        border-radius: 12px;
        word-wrap: break-word;
        animation: fadeIn 0.3s;
      }

      @keyframes fadeIn {
        from {
          opacity: 0;
          transform: translateY(4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .mi-chatbot-message.user {
        align-self: flex-end;
        background-color: ${CONFIG.primaryColor};
        color: white;
        border-bottom-right-radius: 4px;
      }

      .mi-chatbot-message.bot {
        align-self: flex-start;
        background-color: white;
        color: ${CONFIG.textColor};
        border-bottom-left-radius: 4px;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
      }

      .mi-chatbot-message.typing {
        align-self: flex-start;
        background-color: white;
        padding: 12px 16px;
      }

      .mi-chatbot-typing-indicator {
        display: flex;
        gap: 4px;
      }

      .mi-chatbot-typing-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: #999;
        animation: typingDot 1.4s infinite;
      }

      .mi-chatbot-typing-dot:nth-child(2) {
        animation-delay: 0.2s;
      }

      .mi-chatbot-typing-dot:nth-child(3) {
        animation-delay: 0.4s;
      }

      @keyframes typingDot {
        0%, 60%, 100% {
          transform: translateY(0);
          opacity: 0.7;
        }
        30% {
          transform: translateY(-8px);
          opacity: 1;
        }
      }

      .mi-chatbot-input-container {
        display: flex;
        padding: 12px;
        background-color: white;
        border-top: 1px solid #e0e0e0;
        gap: 8px;
      }

      .mi-chatbot-input {
        flex: 1;
        border: 1px solid #e0e0e0;
        border-radius: 20px;
        padding: 10px 16px;
        font-size: 14px;
        outline: none;
        transition: border-color 0.2s;
      }

      .mi-chatbot-input:focus {
        border-color: ${CONFIG.primaryColor};
      }

      .mi-chatbot-send {
        width: 40px;
        height: 40px;
        border: none;
        background-color: ${CONFIG.primaryColor};
        color: white;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background-color 0.2s, transform 0.2s;
        flex-shrink: 0;
      }

      .mi-chatbot-send:hover {
        background-color: ${CONFIG.primaryColor}dd;
        transform: scale(1.05);
      }

      .mi-chatbot-send:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
      }

      @media (max-width: 480px) {
        .mi-chatbot-modal {
          width: calc(100vw - 20px);
          height: calc(100vh - 20px);
          ${CONFIG.position.includes("right") ? "right: 10px;" : "left: 10px;"}
          ${CONFIG.position.includes("bottom") ? "bottom: 10px;" : "top: 10px;"}
          max-height: calc(100vh - 20px);
        }

        .mi-chatbot-button {
          ${CONFIG.position.includes("right") ? "right: 10px;" : "left: 10px;"}
          ${CONFIG.position.includes("bottom") ? "bottom: 10px;" : "top: 10px;"}
        }
      }
    `;
    document.head.appendChild(style);
  }

  function attachEvents() {
    const button = document.getElementById("mi-chatbot-button");
    const modal = document.getElementById("mi-chatbot-modal");
    const closeBtn = document.getElementById("mi-chatbot-close");
    const input = document.getElementById("mi-chatbot-input");
    const sendBtn = document.getElementById("mi-chatbot-send");

    button.addEventListener("click", toggleModal);
    closeBtn.addEventListener("click", toggleModal);

    function handleSend() {
      const text = input.value.trim();
      if (!text) return;
      sendMessage(text);
      input.value = "";
    }

    sendBtn.addEventListener("click", handleSend);
    input.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        handleSend();
      }
    });
  }

  function toggleModal() {
    isOpen = !isOpen;
    const modal = document.getElementById("mi-chatbot-modal");
    const button = document.getElementById("mi-chatbot-button");
    if (isOpen) {
      modal.style.display = "flex";
      button.style.display = "none";
      document.getElementById("mi-chatbot-input").focus();
    } else {
      modal.style.display = "none";
      button.style.display = "flex";
    }
  }

  function addWelcomeMessage() {
    const welcomeText =
      storeConfig?.description || "¡Hola! Soy tu asistente virtual. ¿En qué puedo ayudarte hoy?";
    addMessage("bot", welcomeText);
  }

  function addMessage(role, text, isTyping = false) {
    const messagesContainer = document.getElementById("mi-chatbot-messages");
    const messageDiv = document.createElement("div");
    messageDiv.className = `mi-chatbot-message ${role}${isTyping ? " typing" : ""}`;

    if (isTyping) {
      messageDiv.innerHTML = `
        <div class="mi-chatbot-typing-indicator">
          <div class="mi-chatbot-typing-dot"></div>
          <div class="mi-chatbot-typing-dot"></div>
          <div class="mi-chatbot-typing-dot"></div>
        </div>
      `;
    } else {
      messageDiv.textContent = text;
    }

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  async function sendMessage(text) {
    addMessage("user", text);
    messageHistory.push({ role: "user", content: text });

    const typingId = "typing-" + Date.now();
    addMessage("bot", "", true);

    try {
      const res = await fetch(`${CONFIG.apiUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          storeId: CONFIG.storeId,
          message: text,
          history: messageHistory.slice(-10),
        }),
      });

      const messagesContainer = document.getElementById("mi-chatbot-messages");
      const typingMessages = messagesContainer.querySelectorAll(".typing");
      typingMessages.forEach((m) => m.remove());

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      const answer = data.answer || "Lo siento, no pude procesar tu mensaje en este momento.";

      addMessage("bot", answer);
      messageHistory.push({ role: "assistant", content: answer });
    } catch (err) {
      console.error("mi-chatbot: Error al enviar mensaje:", err);
      const messagesContainer = document.getElementById("mi-chatbot-messages");
      const typingMessages = messagesContainer.querySelectorAll(".typing");
      typingMessages.forEach((m) => m.remove());
      addMessage(
        "bot",
        "Lo siento, hubo un error al procesar tu mensaje. Por favor, intenta de nuevo en un momento."
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      if (window.MI_CHATBOT_CONFIG) {
        init(window.MI_CHATBOT_CONFIG);
      }
    });
  } else {
    if (window.MI_CHATBOT_CONFIG) {
      init(window.MI_CHATBOT_CONFIG);
    }
  }

  window.MiChatbot = {
    init: init,
    open: function () {
      if (!isOpen) toggleModal();
    },
    close: function () {
      if (isOpen) toggleModal();
    },
  };
})();
