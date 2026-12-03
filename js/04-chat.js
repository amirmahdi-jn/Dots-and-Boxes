import { state } from "../state.js";

state.chatMessages = [];
state.chatLockOwner = null;
state.chatMessageSequence = 0;
state.chatLiveMessages = document.getElementById("chatLiveMessages");
state.chatMessageInput = document.getElementById("chatMessageInput");
state.chatLockButton = document.getElementById("chatLockButton");
state.chatExpandedScreen = document.getElementById("chatExpandedScreen");
state.chatHistory = document.getElementById("chatHistory");

const expandedHeader = state.chatExpandedScreen.querySelector(".chat-opponent-header");
const expandedTitleHeader = state.chatExpandedScreen.querySelector(".chat-expanded-header");
const expandedDate = document.getElementById("chatExpandedDate");
const expandedCompose = state.chatExpandedScreen.querySelector(".chat-expanded-compose");
const expandedBackButton = document.getElementById("chatExpandedBack");
const expandedLockButton = document.createElement("button");

expandedLockButton.id = "chatExpandedLockButton";
expandedLockButton.type = "button";
expandedLockButton.className = "chat-expanded-lock";
expandedLockButton.setAttribute("aria-label", "قفل گفتگو");
expandedLockButton.title = "قفل گفتگو";
expandedLockButton.textContent = "🔓";

expandedCompose.insertBefore(expandedBackButton, expandedCompose.firstChild);
expandedCompose.insertBefore(expandedLockButton, document.getElementById("chatExpandedSend"));

expandedHeader.remove();
expandedTitleHeader.remove();
expandedDate.remove();

const chatVisualFix = document.createElement("style");

chatVisualFix.textContent = `
.player-one .dots-player-avatar {
    border-color: #0878f9 !important;
}

.player-two .dots-player-avatar {
    border-color: #f1263d !important;
}

.chat-expanded-compose {
    direction: ltr;
    align-items: center;
    gap: 8px;
    padding: 9px;
    background: rgba(255,255,255,.09) !important;
    border: 1px solid rgba(255,255,255,.2);
    border-radius: 18px;
    box-shadow: 0 8px 28px rgba(0,0,0,.16), inset 0 1px 0 rgba(255,255,255,.12);
    -webkit-backdrop-filter: blur(15px) saturate(135%);
    backdrop-filter: blur(15px) saturate(135%);
}

.chat-expanded-compose input {
    flex: 1 1 auto;
    min-width: 0;
    height: 44px;
    border: 0;
    border-radius: 12px;
    outline: 0;
    background: rgba(255,255,255,.1);
    color: #fff;
    direction: rtl;
    text-align: right;
    padding: 0 12px;
}

.chat-expanded-compose button {
    flex: 0 0 44px;
    width: 44px;
    height: 44px;
    border: 1px solid rgba(255,255,255,.2);
    border-radius: 13px;
    background: rgba(255,255,255,.14);
    color: #fff;
    font-size: 22px;
}

.chat-expanded-compose button:disabled {
    opacity: .45;
}

.chat-expanded-compose #chatExpandedBack {
    font-size: 27px;
}

.chat-expanded-compose #chatExpandedSend {
    transform: none;
}

.chat-expanded-compose #chatExpandedLockButton {
    font-size: 20px;
}
`;

document.head.appendChild(chatVisualFix);

state.isChatLocked = false;

state.updateChatOpponentHeader = function () {};

state.updateChatLockUI = function () {
    const locked = state.isChatLocked;
    const ownedByMe = state.chatLockOwner === state.localPlayerId;

    state.chatLockButton.textContent = locked ? "🔒" : "🔓";
    state.chatLockButton.title = locked
        ? (ownedByMe ? "باز کردن قفل گفتگو" : "گفتگو قفل است")
        : "قفل کردن گفتگو";

    state.chatLockButton.setAttribute("aria-label", state.chatLockButton.title);

    expandedLockButton.textContent = locked ? "🔒" : "🔓";
    expandedLockButton.title = state.chatLockButton.title;
    expandedLockButton.setAttribute("aria-label", state.chatLockButton.title);
    expandedLockButton.disabled = locked && !ownedByMe;

    state.chatMessageInput.disabled = locked && !ownedByMe;
    document.getElementById("chatExpandedInput").disabled = locked && !ownedByMe;
};

state.toggleChatLock = function () {
    if (state.isChatLocked && state.chatLockOwner !== state.localPlayerId)
        return;

    state.isChatLocked = !state.isChatLocked;
    state.chatLockOwner = state.isChatLocked ? state.localPlayerId : null;

    state.updateChatLockUI();
};

state.chatLockButton.addEventListener("click", state.toggleChatLock);
expandedLockButton.addEventListener("click", state.toggleChatLock);

state.updateChatOpponentHeader();

document.getElementById("chatExpandedButton").addEventListener("click", () => {
    state.chatExpandedScreen.classList.add("active");
    state.updateChatOpponentHeader();
});

expandedBackButton.addEventListener("click", () => {
    state.chatExpandedScreen.classList.remove("active");
});

document.getElementById("chatExpandedSend").addEventListener("click", () => {
    const input = document.getElementById("chatExpandedInput");
    const message = input.value.trim();

    if (!message || state.isChatLocked)
        return;

    state.sendChatMessage(message);
    input.value = "";
});

document.getElementById("chatSendButton").addEventListener("click", () => {
    const message = state.chatMessageInput.value.trim();

    if (!message || state.isChatLocked)
        return;

    state.sendChatMessage(message);
    state.chatMessageInput.value = "";
});

state.chatMessageInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        document.getElementById("chatSendButton").click();
    }
});

document.getElementById("chatExpandedInput").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        document.getElementById("chatExpandedSend").click();
    }
});

state.sendChatMessage = function (message) {
    if (!message || state.isChatLocked)
        return;

    const chatMessage = {
        id: ++state.chatMessageSequence,
        text: message,
        sender: state.localPlayerId,
        timestamp: Date.now()
    };

    state.chatMessages.push(chatMessage);
    state.renderChatMessages();

    if (state.sendMessageToOpponent)
        state.sendMessageToOpponent(chatMessage);
};

state.renderChatMessages = function () {
    state.chatLiveMessages.innerHTML = "";
    state.chatHistory.innerHTML = "";

    state.chatMessages.forEach(message => {
        const isMine = message.sender === state.localPlayerId;

        const messageElement = document.createElement("div");
        messageElement.className = isMine
            ? "chat-message mine"
            : "chat-message opponent";

        const messageText = document.createElement("span");
        messageText.textContent = message.text;

        messageElement.appendChild(messageText);

        state.chatLiveMessages.appendChild(messageElement);

        const historyElement = messageElement.cloneNode(true);
        state.chatHistory.appendChild(historyElement);
    });

    state.chatLiveMessages.scrollTop = state.chatLiveMessages.scrollHeight;
    state.chatHistory.scrollTop = state.chatHistory.scrollHeight;
};

state.updateChatLockUI();
