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
    state.chatLockButton.innerHTML = locked
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="16" r="1"/><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/></svg>'
        : '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="16" r="1"/><rect width="18" height="12" x="3" y="10" rx="2"/><path d="M7 10V7a5 5 0 0 1 9.33-2.5"/></svg>';
    state.chatLockButton.title = locked
        ? (ownedByMe ? "قفل با شماست؛ برای باز کردن بزنید" : "گفتگو توسط حریف قفل شده")
        : "قفل گفتگو";
    state.chatLockButton.disabled = locked && !ownedByMe;
    state.chatLockButton.setAttribute("aria-label", state.chatLockButton.title);
    state.chatMessageInput.disabled = locked;
    document.getElementById("chatSendButton").disabled = locked;
    document.getElementById("chatExpandedInput").disabled = locked;
    document.getElementById("chatExpandedSend").disabled = locked;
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
    const opponentChanged = String(state.chatOpponentId || "") !== String(opponent.id || "");
    state.chatOpponentId = opponent.id;
    state.chatOpponent = opponent;
    const requestButton = document.getElementById("chatFriendRequestButton");
    if (requestButton && opponentChanged) {
        requestButton.disabled = true;
        requestButton.textContent = "درخواست دوستی";
        requestButton.dataset.state = "loading";
        state.updateChatFriendRequestState();
    }
};

state.updateChatFriendRequestState = async function () {
    const button = document.getElementById("chatFriendRequestButton");
    const opponent = state.chatOpponent || {};
    if (!button || !state.chatOpponentId) return;

    const username = String(opponent.username || opponent.profile_username || opponent.profile?.username || opponent.name || "").trim().toLowerCase();
    const ids = [opponent.id, opponent.user_id, opponent.userId, opponent.auth_user_id, opponent.authUserId, opponent.profile_id, opponent.profileId].filter(Boolean).map(String);

    try {
        if (state.gameSupabase && state.backendReady) {
            const { data, error } = await state.gameSupabase.rpc("get_friends_overview");
            if (error) throw error;
            state.friendList = data?.friends || state.friendList || [];
            state.friendOutgoingRequests = data?.outgoing || state.friendOutgoingRequests || [];
            const isFriend = (state.friendList || []).some(friend => {
                const friendName = String(friend.username || friend.profile_username || "").trim().toLowerCase();
                const friendIds = [friend.id, friend.user_id, friend.friend_id, friend.profile_id].filter(Boolean).map(String);
                return (username && friendName === username) || ids.some(id => friendIds.includes(id));
            });
            const isPending = (state.friendOutgoingRequests || []).some(request => {
                const requestName = String(request.username || request.profile_username || request.friend_username || "").trim().toLowerCase();
                const requestIds = [request.id, request.user_id, request.friend_id, request.profile_id, request.to_user_id].filter(Boolean).map(String);
                return (username && requestName === username) || ids.some(id => requestIds.includes(id));
            });
            if (isFriend) {
                button.textContent = "شما دوست هستید.";
                button.dataset.state = "done";
                button.disabled = true;
                return;
            }
            if (isPending) {
                button.textContent = "درخواست ارسال شد.";
                button.dataset.state = "done";
                button.disabled = true;
                return;
            }
        }
        button.textContent = "درخواست دوستی";
        button.dataset.state = "idle";
        button.disabled = false;
    } catch (error) {
        console.warn("CHAT FRIEND STATUS ERROR:", error);
        button.textContent = "درخواست دوستی";
        button.dataset.state = "idle";
        button.disabled = false;
    }
};

const chatFriendRequestButton = document.getElementById("chatFriendRequestButton");
if (chatFriendRequestButton) {
    chatFriendRequestButton.addEventListener("click", async () => {
        if (chatFriendRequestButton.disabled || chatFriendRequestButton.dataset.state === "done") return;
        const opponent = state.chatOpponent || {};
        const opponentId = state.chatOpponentId;
        if (!opponentId || !state.gameSupabase || !state.backendReady) {
            chatFriendRequestButton.textContent = "ارسال درخواست انجام نشد.";
            return;
        }

        chatFriendRequestButton.disabled = true;
        chatFriendRequestButton.textContent = "در حال درخواست دوستی...";
        chatFriendRequestButton.dataset.state = "sending";
        try {
            let username = opponent.username || opponent.profile_username || opponent.profile?.username || opponent.user?.username || null;
            if (!username) {
                const candidateIds = [opponent.user_id, opponent.userId, opponent.auth_user_id, opponent.authUserId, opponent.profile_id, opponent.profileId, opponent.id].filter(Boolean).map(String);
                for (const candidateId of [...new Set(candidateIds)]) {
                    const byUserId = await state.gameSupabase.from("profiles").select("username").eq("user_id", candidateId).maybeSingle();
                    if (!byUserId.error && byUserId.data?.username) { username = byUserId.data.username; break; }
                    const byProfileId = await state.gameSupabase.from("profiles").select("username").eq("id", candidateId).maybeSingle();
                    if (byProfileId.error) throw byProfileId.error;
                    if (byProfileId.data?.username) { username = byProfileId.data.username; break; }
                }
            }
            if (!username && opponent.name) username = String(opponent.name).trim();
            if (!username) throw new Error("شناسه کاربری حریف برای ارسال درخواست پیدا نشد.");

            const { data, error } = await state.gameSupabase.rpc("send_friend_request", { p_username: username });
            if (error) throw error;

            if (data === "sent") {
                chatFriendRequestButton.textContent = "درخواست ارسال شد.";
                chatFriendRequestButton.dataset.state = "done";
                chatFriendRequestButton.disabled = true;
            } else if (data === "already_friends" || data === "accepted") {
                chatFriendRequestButton.textContent = "شما دوست هستید.";
                chatFriendRequestButton.dataset.state = "done";
                chatFriendRequestButton.disabled = true;
            } else {
                chatFriendRequestButton.textContent = data === "not_found" ? "کاربر پیدا نشد." : "درخواست دوستی";
                chatFriendRequestButton.dataset.state = "idle";
                chatFriendRequestButton.disabled = false;
            }
        } catch (error) {
            chatFriendRequestButton.textContent = "درخواست دوستی";
            chatFriendRequestButton.dataset.state = "idle";
            chatFriendRequestButton.disabled = false;
            console.error("FRIEND REQUEST ERROR:", error);
        }
    });
}

state.getChatAvatar = function (sender) {
    const players = state.dotsMatch?.players || [];
    const me = players.find(player => String(player.id) === String(state.localPlayerId));
    const opponent = players.find(player => String(player.id) !== String(state.localPlayerId));
    const profile = sender === 0
        ? (me || state.currentProfile)
        : opponent;
    return profile?.avatar || profile?.avatar_url || "icons/profile.png";
};

state.appendChatBubble = function (container, message) {
    const row = document.createElement("div");
    row.className = `chat-message-row ${message.sender === 0 ? "chat-message-mine" : "chat-message-theirs"}`;

    const avatar = document.createElement("img");
    avatar.className = "chat-message-avatar";
    avatar.src = state.getChatAvatar(message.sender);
    avatar.alt = "";

    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${message.sender === 0 ? "chat-mine" : "chat-theirs"}`;
    bubble.textContent = message.text;

    const timestamp = document.createElement("time");
    timestamp.className = "chat-message-time";
    timestamp.dateTime = new Date(message.time).toISOString();
    timestamp.textContent = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(message.time));

    row.appendChild(avatar);
    row.appendChild(bubble);
    row.appendChild(timestamp);
    container.appendChild(row);
    container.scrollTop = container.scrollHeight;
};

state.renderOnlineChatMessage = function (row) {
    if (!row || state.renderedChatIds.has(String(row.id)))
        return;
    state.renderedChatIds.add(String(row.id));
    const sender = String(row.sender_id) === String(state.localPlayerId) ? 0 : 1;
    const message = { id: row.id, sender, text: row.body, time: row.created_at };
    state.chatMessages.push(message);
    state.appendChatBubble(state.chatHistory, message);
    const liveRow = document.createElement("div");
    liveRow.className = `chat-message-row ${sender === 0 ? "chat-message-mine" : "chat-message-theirs"}`;

    const liveAvatar = document.createElement("img");
    liveAvatar.className = "chat-message-avatar";
    liveAvatar.src = state.getChatAvatar(sender);
    liveAvatar.alt = "";

    const liveBubble = document.createElement("div");
    liveBubble.className = `chat-bubble ${sender === 0 ? "chat-mine" : "chat-theirs"}`;
    liveBubble.textContent = row.body;
    liveBubble.dataset.messageId = String(row.id);

    liveRow.appendChild(liveAvatar);
    liveRow.appendChild(liveBubble);
    state.chatLiveMessages.appendChild(liveRow);
    state.chatLiveMessages.scrollTop = state.chatLiveMessages.scrollHeight;
    setTimeout(() => liveRow.remove(), 5000);
};

state.loadOnlineChatHistory = async function (matchId) {
    const { data, error } = await state.gameSupabase.from("dots_match_messages").select("*").eq("match_id", matchId).order("created_at", { ascending: true }).limit(100);
    if (!error && data)
        data.forEach(state.renderOnlineChatMessage);
};

state.sendChatMessage = async function (text, sender = 0) {
    const clean = String(text || "").trim();
    if (!clean || state.isChatLocked() || clean.length > 300 || !state.onlineMatchId)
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

const sendIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/></svg>';
const expandIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#20df62" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-move-vertical preview-icon"><path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/></svg>';
const collapseIconSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#20df62" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-move-vertical preview-icon"><path d="M12 2v7"/><path d="m8 5 4 4 4-4"/><path d="M12 22v-7"/><path d="m8 19 4-4 4 4"/></svg>';
document.getElementById("chatSendButton").innerHTML = sendIconSvg;
document.getElementById("chatExpandedSend").innerHTML = sendIconSvg;
document.getElementById("chatExpandButton").innerHTML = expandIconSvg;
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
const chatExpandButton = document.getElementById("chatExpandButton");
const chatExpandedBack = document.getElementById("chatExpandedBack");
const chatExpandedHeader = state.chatExpandedScreen.querySelector(".chat-expanded-header");
const chatExpandedDate = document.getElementById("chatExpandedDate");
const chatExpandedCompose = state.chatExpandedScreen.querySelector(".chat-expanded-compose");
const chatExpandedInput = document.getElementById("chatExpandedInput");
const chatExpandedSend = document.getElementById("chatExpandedSend");

const chatLockOriginalParent = state.chatLockButton.parentNode;
const chatLockOriginalNext = state.chatLockButton.nextSibling;
const chatExpandOriginalParent = chatExpandButton.parentNode;
const chatExpandOriginalNext = chatExpandButton.nextSibling;

if (chatExpandedHeader)
    chatExpandedHeader.remove();
if (chatExpandedDate)
    chatExpandedDate.remove();

const chatExpandedLayoutStyle = document.createElement("style");
chatExpandedLayoutStyle.textContent = `
.app-shell.game-active .dots-board-edge.line-guest.edge-h::before {
    background: repeating-linear-gradient(90deg, #f1263d 0 15px, transparent 15px 23px) !important;
}
.app-shell.game-active .dots-board-edge.line-guest.edge-v::before {
    background: repeating-linear-gradient(180deg, #f1263d 0 15px, transparent 15px 23px) !important;
}
.app-shell.game-active .dots-board-edge.line-host.edge-h::before {
    background: repeating-linear-gradient(90deg, #0878f9 0 15px, transparent 15px 23px) !important;
}
.app-shell.game-active .dots-board-edge.line-host.edge-v::before {
    background: repeating-linear-gradient(180deg, #0878f9 0 15px, transparent 15px 23px) !important;
}
.chat-history {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 12px 0;
    padding: 16px 10px;
    border: 1px solid rgba(255,255,255,.15);
    border-radius: 18px;
    background: rgba(255,255,255,.055);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.08);
}
.chat-message-row {
    display: flex !important;
    flex-direction: row !important;
    align-items: center !important;
    gap: 8px !important;
    width: 100%;
}
.chat-message-mine {
    flex-direction: row !important;
    justify-content: flex-start !important;
}
.chat-message-theirs {
    flex-direction: row !important;
    justify-content: flex-start !important;
}
.chat-message-row .chat-mine {
    border-bottom-left-radius: 3px !important;
    border-bottom-right-radius: 13px !important;
}
.chat-message-row .chat-theirs {
    border-bottom-right-radius: 3px !important;
    border-bottom-left-radius: 13px !important;
}
.chat-message-avatar {
    display: block;
    flex: 0 0 34px;
    width: 34px;
    height: 34px;
    object-fit: cover;
    border-radius: 50%;
    border: 2px solid rgba(255,255,255,.75);
    box-shadow: 0 2px 7px rgba(0,0,0,.25);
}
.chat-message-row .chat-bubble {
    max-width: min(68%, 330px);
}
.chat-expanded-compose {
    direction: ltr;
    gap: 5px !important;
    flex: 0 0 auto !important;
    position: fixed !important;
    left: 12px !important;
    right: 12px !important;
    bottom: max(12px, env(safe-area-inset-bottom)) !important;
    width: auto !important;
    margin: 0 !important;
    z-index: 1002 !important;
}
#chatExpandedScreen .chat-history {
    margin-bottom: 82px !important;
}
#chatExpandedScreen .chat-expanded-compose #chatExpandedSend,
#chatExpandedScreen .chat-expanded-compose #chatExpandButton {
    flex: 0 0 36px !important;
    width: 36px !important;
    min-width: 36px !important;
}
.game-chat-bar {
    margin-top: auto !important;
    align-self: stretch;
    flex: 0 0 58px !important;
    gap: 5px !important;
}
#chatSendButton {
    flex: 0 0 48px !important;
    width: 48px !important;
    min-width: 48px !important;
    height: 48px !important;
    border-radius: 50% !important;
}
#chatExpandButton {
    flex: 0 0 48px !important;
    width: 48px !important;
    min-width: 48px !important;
    height: 48px !important;
    border-radius: 13px !important;
    background: rgba(255,255,255,.13) !important;
    border: 1px solid rgba(255,255,255,.32) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.25), 0 4px 12px rgba(0,0,0,.18) !important;
    backdrop-filter: blur(12px) saturate(150%) !important;
    -webkit-backdrop-filter: blur(12px) saturate(150%) !important;
}
.chat-lock-button,
.chat-expand-button,
#chatExpandedScreen .chat-lock-button,
#chatExpandedScreen .chat-expand-button {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    padding: 0 !important;
    color: #ef3340 !important;
    width: 40px;
    min-width: 40px;
    height: 40px;
}
.chat-expand-button,
#chatExpandedScreen .chat-expand-button {
    color: #20c878 !important;
}
.chat-lock-button svg,
.chat-expand-button svg,
#chatExpandedScreen .chat-lock-button svg,
#chatExpandedScreen .chat-expand-button svg {
    display: block;
    width: 24px;
    height: 24px;
}
.chat-send-button {
    background: #0878f9 !important;
    border: 0 !important;
    box-shadow: none !important;
    color: #fff !important;
}
.chat-send-button svg {
    display: block;
    width: 22px;
    height: 22px;
}
#chatExpandedScreen .chat-expanded-compose #chatExpandedSend {
    flex: 0 0 48px !important;
    width: 48px !important;
    min-width: 48px !important;
    height: 48px !important;
    border: 0 !important;
    border-radius: 50% !important;
    background: #0878f9 !important;
    box-shadow: none !important;
    color: #fff !important;
    padding: 0 !important;
    display: grid !important;
    place-items: center !important;
}
#chatExpandedScreen .chat-expanded-compose #chatExpandedSend svg {
    display: block;
    width: 22px;
    height: 22px;
}
#chatExpandedScreen .chat-expanded-compose #chatExpandButton {
    background: rgba(255,255,255,.13) !important;
    border: 1px solid rgba(255,255,255,.32) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.25), 0 4px 12px rgba(0,0,0,.18) !important;
    backdrop-filter: blur(12px) saturate(150%) !important;
    -webkit-backdrop-filter: blur(12px) saturate(150%) !important;
    color: #20c878 !important;
}
#chatExpandedScreen .chat-expanded-compose #chatLockButton {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    color: #ef3340 !important;
}
#chatExpandButton,
#chatExpandedScreen .chat-expanded-compose #chatExpandButton {
    flex: 0 0 48px !important;
    width: 48px !important;
    min-width: 48px !important;
    height: 48px !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 50% !important;
    background: transparent !important;
    box-shadow: none !important;
    color: #20df62 !important;
    display: grid !important;
    place-items: center !important;
}
#chatExpandButton svg,
#chatExpandedScreen .chat-expanded-compose #chatExpandButton svg {
    display: block !important;
    width: 24px !important;
    height: 24px !important;
    stroke: #20df62 !important;
}
.chat-message-row {
    display: flex !important;
    flex-direction: row !important;
    align-items: center !important;
    width: 100% !important;
    gap: 8px !important;
}
.chat-message-row.chat-message-mine {
    direction: ltr !important;
    flex-direction: row-reverse !important;
    justify-content: flex-start !important;
    margin-left: auto !important;
    margin-right: 0 !important;
}
.chat-message-row.chat-message-theirs {
    direction: ltr !important;
    flex-direction: row !important;
    justify-content: flex-start !important;
    margin-left: 0 !important;
    margin-right: auto !important;
}
.chat-message-row .chat-mine {
    border-bottom-left-radius: 13px !important;
    border-bottom-right-radius: 3px !important;
}
.chat-message-row .chat-theirs {
    border-bottom-right-radius: 13px !important;
    border-bottom-left-radius: 3px !important;
}
.chat-live-messages .chat-message-row {
    display: flex !important;
    flex-direction: row !important;
    align-items: center !important;
    width: 100% !important;
}
.chat-live-messages .chat-message-mine {
    direction: ltr !important;
    flex-direction: row-reverse !important;
    justify-content: flex-start !important;
    margin-left: auto !important;
    margin-right: 0 !important;
}
.chat-live-messages .chat-message-theirs {
    direction: ltr !important;
    flex-direction: row !important;
    justify-content: flex-start !important;
    margin-left: 0 !important;
    margin-right: auto !important;
}
#chatLockButton,
#chatExpandedScreen #chatLockButton {
    color: #f1263d !important;
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
}
#chatLockButton svg,
#chatExpandedScreen #chatLockButton svg {
    stroke: #f1263d !important;
}
#chatExpandButton,
#chatExpandedScreen #chatExpandButton {
    border-radius: 0 !important;
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    outline: none !important;
}
#chatLockButton,
#chatExpandedScreen #chatLockButton {
    color: #f1263d !important;
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
    outline: none !important;
}
#chatLockButton svg,
#chatExpandedScreen #chatLockButton svg {
    color: #f1263d !important;
    stroke: #f1263d !important;
}
#chatExpandButton,
#chatExpandedScreen #chatExpandButton {
    color: #20df62 !important;
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    outline: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
}
#chatExpandButton svg,
#chatExpandedScreen #chatExpandButton svg {
    background: transparent !important;
    border: 0 !important;
    box-shadow: none !important;
}
#chatLockButton,
#chatExpandedScreen #chatLockButton {
    color: #f1263d !important;
    fill: none !important;
    background: transparent !important;
    border: 0 !important;
    outline: none !important;
    box-shadow: none !important;
    opacity: 1 !important;
    filter: none !important;
}
#chatLockButton svg,
#chatExpandedScreen #chatLockButton svg {
    color: #f1263d !important;
    stroke: #f1263d !important;
}
#chatLockButton:disabled,
#chatExpandedScreen #chatLockButton:disabled {
    color: #f1263d !important;
    opacity: 1 !important;
}
#chatExpandButton,
#chatExpandedScreen #chatExpandButton {
    color: #20df62 !important;
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    outline: none !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
}
#chatExpandButton svg,
#chatExpandedScreen #chatExpandButton svg {
    color: #20df62 !important;
    stroke: #20df62 !important;
    background: transparent !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
}
#chatLockButton,
#chatExpandedScreen #chatLockButton {
    display: grid !important;
    place-items: center !important;
    flex: 0 0 48px !important;
    width: 48px !important;
    min-width: 48px !important;
    height: 48px !important;
    padding: 0 !important;
    color: #f1263d !important;
    background: rgba(255,255,255,.13) !important;
    border: 1px solid rgba(255,255,255,.32) !important;
    border-radius: 50% !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.25), 0 4px 12px rgba(0,0,0,.18) !important;
    backdrop-filter: blur(12px) saturate(150%) !important;
    -webkit-backdrop-filter: blur(12px) saturate(150%) !important;
    outline: none !important;
    opacity: 1 !important;
    filter: none !important;
}
#chatLockButton svg,
#chatExpandedScreen #chatLockButton svg {
    display: block !important;
    width: 24px !important;
    height: 24px !important;
    color: #f1263d !important;
    stroke: #f1263d !important;
}
#chatLockButton:disabled,
#chatExpandedScreen #chatLockButton:disabled {
    opacity: 1 !important;
}
`;
document.head.appendChild(chatExpandedLayoutStyle);

state.closeExpandedChat = function () {
    state.chatExpandedScreen.classList.add("hidden");
    state.gameScreen.classList.remove("chat-expanded-active");

    if (state.chatLockButton.parentNode !== chatLockOriginalParent) {
        chatLockOriginalParent.insertBefore(
            state.chatLockButton,
            chatLockOriginalNext && chatLockOriginalNext.parentNode === chatLockOriginalParent
                ? chatLockOriginalNext
                : null
        );
    }

    if (chatExpandButton.parentNode !== chatExpandOriginalParent) {
        chatExpandOriginalParent.insertBefore(
            chatExpandButton,
            chatExpandOriginalNext && chatExpandOriginalNext.parentNode === chatExpandOriginalParent
                ? chatExpandOriginalNext
                : null
        );
    }

    chatExpandButton.innerHTML = expandIconSvg;
    chatExpandButton.setAttribute("aria-label", "بزرگنمایی گفتگو");
    chatExpandButton.title = "نمایش گفتگو";
};

chatExpandButton.addEventListener("click", () => {
    const isExpanded = !state.chatExpandedScreen.classList.contains("hidden");

    if (isExpanded) {
        state.closeExpandedChat();
        return;
    }

    state.updateChatOpponentHeader();
    state.chatExpandedScreen.classList.remove("hidden");
    state.gameScreen.classList.add("chat-expanded-active");

    chatExpandedCompose.insertBefore(state.chatLockButton, chatExpandedInput);
    chatExpandedCompose.appendChild(chatExpandButton);

    chatExpandButton.innerHTML = collapseIconSvg;
    chatExpandButton.setAttribute("aria-label", "کوچک‌نمایی گفتگو");
    chatExpandButton.title = "بازگشت به بازی";

    chatExpandedInput.focus();
});

if (chatExpandedBack) {
    chatExpandedBack.addEventListener("click", state.closeExpandedChat);
}

state.leaveOnlineMatch = async function () {
    const matchId = state.onlineMatchId;
    if (!matchId || !state.gameSupabase)
        return;
    state.stopDotsTimer();
    const { data, error } = await state.gameSupabase.rpc("leave_dots_match", { p_match_id: matchId });
    if (error) {
        state.showDialog("ترک بازی", "خروج از بازی ثبت نشد. اتصال را بررسی کن و دوباره تلاش کن.");
        state.resetDotsTimer();
        return;
    }
    if (data)
        state.applyOnlineMatch(data);
};

state.askLeaveGame = function () {
    state.showConfirmDialog("ترک بازی", "می‌خواهی از بازی خارج شوی؟", state.leaveOnlineMatch);
};

window.addEventListener("popstate", () => {
    if (state.chatExpandedScreen && !state.chatExpandedScreen.classList.contains("hidden")) {
        state.closeExpandedChat();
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
