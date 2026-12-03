import { state } from "../state.js";

state.chatMessages = [];
state.chatLockOwner = null;
state.chatMessageSequence = 0;
state.chatLiveMessages = document.getElementById("chatLiveMessages");
state.chatMessageInput = document.getElementById("chatMessageInput");
state.chatLockButton = document.getElementById("chatLockButton");
state.chatExpandedScreen = document.getElementById("chatExpandedScreen");
state.chatHistory = document.getElementById("chatHistory");
state.isChatLocked = function () { return state.chatLockOwner !== null; };

state.updateChatLockUI = function () {
    const locked = state.isChatLocked();
    const ownedByMe = locked && state.chatLockOwner === state.localPlayerId;
    state.chatLockButton.textContent = locked ? "🔒" : "🔓";
    state.chatLockButton.title = locked
        ? (ownedByMe ? "قفل با شماست؛ برای باز کردن بزنید" : "گفتگو توسط حریف قفل شده")
        : "قفل گفتگو";
    state.chatLockButton.disabled = locked && !ownedByMe;
    state.chatLockButton.setAttribute("aria-label", state.chatLockButton.title);
    state.chatMessageInput.disabled = locked;
    document.getElementById("chatSendButton").disabled = locked;
    document.getElementById("chatExpandedInput").disabled = locked;
    document.getElementById("chatExpandedSend").disabled = locked;
    document.getElementById("chatExpandedLockState").textContent = locked
        ? (ownedByMe ? "گفتگو را شما قفل کرده‌اید" : "گفتگو توسط حریف قفل شده")
        : "گفتگو باز است";
};

state.toggleChatLock = async function () {
    if (!state.onlineMatchId || !state.gameSupabase || !state.localPlayerId)
        return;
    if (state.chatLockOwner && state.chatLockOwner !== state.localPlayerId)
        return;
    state.chatLockButton.disabled = true;
    const { data, error } = await state.gameSupabase.rpc("toggle_dots_chat_lock", { p_match_id: state.onlineMatchId });
    if (error) {
        state.showDialog("قفل گفتگو", "تغییر وضعیت قفل انجام نشد. دوباره تلاش کن.");
        state.chatLockButton.disabled = false;
        return;
    }
    if (data) {
        state.chatLockOwner = data.chat_locked_by || null;
        if (state.dotsMatch)
            state.dotsMatch.chatLockedBy = state.chatLockOwner;
    }
    state.updateChatLockUI();
};

state.chatLockButton.addEventListener("click", state.toggleChatLock);
state.updateChatOpponentHeader = function () {
    if (!state.dotsMatch || !state.localPlayerId)
        return;
    const opponent = state.dotsMatch.players.find(player => player.id !== state.localPlayerId);
    if (!opponent)
        return;
    document.getElementById("chatOpponentName").textContent = opponent.name || "بازیکن حریف";
    document.getElementById("chatOpponentAvatar").src = opponent.avatar || "icons/profile.png";
};

state.appendChatBubble = function (container, message) {
    const row = document.createElement("div");
    row.className = `chat-message-row ${message.sender === 0 ? "chat-message-mine" : "chat-message-theirs"}`;
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${message.sender === 0 ? "chat-mine" : "chat-theirs"}`;
    bubble.textContent = message.text;
    const timestamp = document.createElement("time");
    timestamp.className = "chat-message-time";
    timestamp.dateTime = new Date(message.time).toISOString();
    timestamp.textContent = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(message.time));
    row.appendChild(bubble);
    row.appendChild(timestamp);
    container.appendChild(row);
    container.scrollTop = container.scrollHeight;
};

state.renderOnlineChatMessage = function (row) {
    if (!row || state.renderedChatIds.has(String(row.id)))
        return;
    state.renderedChatIds.add(String(row.id));
    const sender = row.sender_id === state.localPlayerId ? 0 : 1;
    const message = { id: row.id, sender, text: row.body, time: row.created_at };
    state.chatMessages.push(message);
    state.appendChatBubble(state.chatHistory, message);
    const liveBubble = document.createElement("div");
    liveBubble.className = `chat-bubble ${sender === 0 ? "chat-mine" : "chat-theirs"}`;
    liveBubble.textContent = row.body;
    liveBubble.dataset.messageId = String(row.id);
    state.chatLiveMessages.appendChild(liveBubble);
    state.chatLiveMessages.scrollTop = state.chatLiveMessages.scrollHeight;
    setTimeout(() => liveBubble.remove(), 5000);
};

state.loadOnlineChatHistory = async function (matchId) {
    const { data, error } = await state.gameSupabase.from("dots_match_messages").select("*").eq("match_id", matchId).order("created_at", { ascending: true }).limit(100);
    if (!error && data)
        data.forEach(state.renderOnlineChatMessage);
};

state.sendChatMessage = async function (text, sender = 0) {
    const clean = String(text || "").trim();
    if (!clean || state.isChatLocked() || clean.length > 240 || !state.onlineMatchId)
        return false;
    const { error } = await state.gameSupabase.from("dots_match_messages").insert({
        match_id: state.onlineMatchId,
        sender_id: state.localPlayerId,
        body: clean
    });
    if (error) {
        state.showDialog("ارسال پیام ناموفق", "پیام ارسال نشد. دوباره تلاش کن.");
        return false;
    }
    return true;
};

state.submitChatInput = async function (input) {
    if (await state.sendChatMessage(input.value, 0))
        input.value = "";
};

document.getElementById("chatSendButton").addEventListener("click", () => state.submitChatInput(state.chatMessageInput));
state.chatMessageInput.addEventListener("keydown", event => {
    if (event.key === "Enter")
        state.submitChatInput(state.chatMessageInput);
});
document.getElementById("chatExpandedSend").addEventListener("click", () => state.submitChatInput(document.getElementById("chatExpandedInput")));
document.getElementById("chatExpandedInput").addEventListener("keydown", event => {
    if (event.key === "Enter")
        state.submitChatInput(document.getElementById("chatExpandedInput"));
});
document.getElementById("chatExpandButton").addEventListener("click", () => {
    document.getElementById("chatExpandedDate").textContent = new Intl.DateTimeFormat("fa-IR", { dateStyle: "full" }).format(new Date());
    state.updateChatOpponentHeader();
    state.chatExpandedScreen.classList.remove("hidden");
    state.gameScreen.classList.add("chat-expanded-active");
    document.getElementById("chatExpandedInput").focus();
});
document.getElementById("chatExpandedBack").addEventListener("click", () => {
    state.chatExpandedScreen.classList.add("hidden");
    state.gameScreen.classList.remove("chat-expanded-active");
});
state.leaveOnlineMatch = async function () {
    const matchId = state.onlineMatchId;
    state.stopDotsTimer();
    state.stopMatchPolling();
    if (state.matchChannel) {
        state.gameSupabase.removeChannel(state.matchChannel);
        state.matchChannel = null;
    }
    if (matchId && state.gameSupabase) {
        const { error } = await state.gameSupabase.rpc("leave_dots_match", { p_match_id: matchId });
        if (error)
            state.showDialog("ترک بازی", "خروج از بازی ثبت نشد. دوباره تلاش کن.");
    }
    state.onlineMatchId = null;
    state.dotsMatch = null;
    state.chatLockOwner = null;
    state.gameScreen.classList.add("hidden");
    state.gameScreen.classList.remove("chat-expanded-active");
    state.chatExpandedScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active");
    state.showHome();
};

state.askLeaveGame = function () {
    state.showConfirmDialog("ترک بازی؟", "می‌خواهی از بازی خارج شوی؟", state.leaveOnlineMatch);
};

window.addEventListener("popstate", () => {
    if (state.chatExpandedScreen && !state.chatExpandedScreen.classList.contains("hidden")) {
        state.chatExpandedScreen.classList.add("hidden");
        state.gameScreen.classList.remove("chat-expanded-active");
    }
    else if (!state.gameScreen.classList.contains("hidden")) {
        state.askLeaveGame();
    }
    if (!state.gameScreen.classList.contains("hidden")) {
        history.pushState({ dotsGameGuard: true }, "", location.href);
    }
    else {
        state.gameBackGuardActive = false;
    }
});
window.addEventListener("keydown", event => {
    if (event.key === "Escape" && !state.gameScreen.classList.contains("hidden") && state.chatExpandedScreen.classList.contains("hidden")) {
        event.preventDefault();
        state.askLeaveGame();
    }
});
state.receiveDotsChatMessage = () => false;
state.updateChatLockUI();
state.startButton.addEventListener("click", state.startGame);
