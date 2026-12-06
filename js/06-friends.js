import { state } from "../state.js";

const ADMIN_NAME = "ADMIN";
const ADMIN_AVATAR = "icons/admin-profile.png";

const friendsStyle = document.createElement("style");
friendsStyle.textContent = `
.friend-identity{border:0;background:transparent;color:inherit;padding:0;text-align:left;cursor:pointer}
.friend-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;flex:0 0 48px}
.friend-row-actions{display:flex;align-items:center;gap:6px}
.friend-remove-button{border:0;border-radius:8px;padding:7px 10px;background:#a52c39;color:#fff;font-weight:800}
.friend-pending-label{color:#222;font-size:12px;font-weight:800}
.friend-request-actions button{display:inline-flex;align-items:center;justify-content:center;padding:0;line-height:1}
.friend-request-actions button svg{width:22px;height:22px;display:block;stroke:#fff;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;fill:none}
.private-chat-screen{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;min-height:0;background:#dce8e7}
.private-chat-screen.hidden{display:none!important}
.private-chat-header{min-height:68px;display:flex;align-items:center;gap:12px;padding:8px 12px;background:#1766a8;color:#fff}
.private-chat-back{border:0;background:transparent;color:#fff;font-size:30px}
.private-chat-identity{display:flex;align-items:center;gap:9px;flex:1;min-width:0}
.private-chat-avatar{width:43px;height:43px;border-radius:50%;object-fit:cover;border:2px solid #fff}
.private-chat-name-wrap{display:flex;align-items:center;gap:6px;font-size:17px}
.private-chat-badge svg{width:20px;height:20px}
.private-chat-lights{display:flex;gap:5px}
.private-chat-lights i{width:8px;height:8px;border-radius:50%;background:#ffcc46}
.private-chat-date{align-self:center;margin:12px auto;padding:6px 15px;border-radius:20px;background:#fff;color:#111;font-size:12px}
.private-chat-messages{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:9px;padding:12px}
.private-message{max-width:82%;padding:8px 11px 5px;border-radius:13px;box-shadow:0 1px 2px #0002;color:#171717;overflow-wrap:anywhere}
.private-message.mine{align-self:flex-start;background:#d5f5c7}
.private-message.theirs{align-self:flex-end;background:#fff}
.private-message-body{white-space:pre-wrap;line-height:1.65}
.private-message-time{display:block;margin-top:3px;text-align:left;font-size:10px;color:#65716a}
.private-chat-compose{display:flex;gap:8px;padding:10px;background:#101010}
.private-chat-compose input{flex:1;min-width:0;border:0;border-radius:22px;padding:11px 15px;background:#fff;color:#111;outline:none}
.private-chat-compose button{width:44px;height:44px;border:0;border-radius:50%;background:#188bd2;color:#fff;font-size:22px}
`;
document.head.append(friendsStyle);

state.friendIncomingRequests = [];
state.friendOutgoingRequests = [];
state.friendList = [];
state.friendManagementUsername = ADMIN_NAME;
state.privateChatTarget = null;
state.privateChatPoll = null;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function verifiedBadge() {
    const badge = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    badge.setAttribute("viewBox", "0 0 24 24");
    badge.setAttribute("aria-label", "حساب رسمی تأییدشده");
    badge.classList.add("friend-verified-badge");

    const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shape.setAttribute("d", "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76");

    const check = document.createElementNS("http://www.w3.org/2000/svg", "path");
    check.setAttribute("d", "m16 9-5.5 5.5L8 12");
    check.setAttribute("stroke", "#fff");
    check.setAttribute("fill", "none");
    check.setAttribute("stroke-width", "2");
    check.setAttribute("stroke-linecap", "round");
    check.setAttribute("stroke-linejoin", "round");

    badge.append(shape, check);
    return badge;
}

function ensurePrivateChat() {
    if (document.getElementById("privateChatScreen")) return;

    const screen = el("section", "private-chat-screen hidden");
    screen.id = "privateChatScreen";
    screen.dir = "rtl";

    const header = el("header", "private-chat-header");

    const back = el("button", "private-chat-back", "←");
    back.type = "button";
    back.setAttribute("aria-label", "بازگشت به دوستان");
    back.addEventListener("click", closePrivateChat);

    const identity = el("div", "private-chat-identity");
    const avatar = el("img", "private-chat-avatar");
    avatar.id = "privateChatAvatar";

    const nameWrap = el("div", "private-chat-name-wrap");
    const name = el("strong", "", "");
    name.id = "privateChatName";

    const badge = el("span", "private-chat-badge");
    badge.id = "privateChatBadge";

    nameWrap.append(name, badge);
    identity.append(avatar, nameWrap);

    const lights = el("div", "private-chat-lights");
    for (let i = 0; i < 3; i++) lights.append(el("i"));

    header.append(back, identity, lights);

    const date = el("div", "private-chat-date", "");
    date.id = "privateChatDate";

    const messages = el("div", "private-chat-messages");
    messages.id = "privateChatMessages";

    const compose = el("form", "private-chat-compose");
    compose.id = "privateChatCompose";

    const input = el("input", "");
    input.id = "privateChatInput";
    input.type = "text";
    input.maxLength = 240;
    input.placeholder = "پیامت را بنویس...";
    input.autocomplete = "off";

    const send = el("button", "", "➤");
    send.type = "submit";
    send.setAttribute("aria-label", "ارسال پیام");

    compose.append(input, send);
    compose.addEventListener("submit", sendPrivateMessage);

    screen.append(header, date, messages, compose);
    document.querySelector(".app-shell").append(screen);
}

function showPrivateChat(target) {
    ensurePrivateChat();

    state.privateChatTarget = target;

    document.getElementById("sectionScreen").classList.add("hidden");
    document.getElementById("privateChatScreen").classList.remove("hidden");

    document.getElementById("privateChatAvatar").src =
        target.isAdmin ? ADMIN_AVATAR : (target.avatar_url || "icons/profile.png");

    document.getElementById("privateChatName").textContent =
        target.isAdmin ? ADMIN_NAME : target.username;

    document.getElementById("privateChatBadge").replaceChildren();

    if (target.isAdmin) {
        document.getElementById("privateChatBadge").append(verifiedBadge());
    }

    document.getElementById("privateChatDate").textContent =
        new Intl.DateTimeFormat("fa-IR", { dateStyle: "full" }).format(new Date());

    loadPrivateMessages();

    clearInterval(state.privateChatPoll);
    state.privateChatPoll = setInterval(loadPrivateMessages, 5000);

    document.getElementById("privateChatInput").focus();
}

function closePrivateChat() {
    clearInterval(state.privateChatPoll);
    state.privateChatPoll = null;
    state.privateChatTarget = null;

    document.getElementById("privateChatScreen")?.classList.add("hidden");
    document.getElementById("sectionScreen").classList.remove("hidden");
}

function renderMessages(messages) {
    const container = document.getElementById("privateChatMessages");

    const oldScroll = container.scrollTop;
    const atBottom =
        container.scrollHeight - container.clientHeight - oldScroll < 70;

    container.replaceChildren();

    messages.forEach(message => {
        const mine = message.sender_id === state.currentProfile?.id;

        const bubble = el(
            "article",
            `private-message ${mine ? "mine" : "theirs"}`
        );

        const text = el("div", "private-message-body", message.body);

        const time = el(
            "time",
            "private-message-time",
            new Intl.DateTimeFormat("fa-IR", {
                hour: "2-digit",
                minute: "2-digit"
            }).format(new Date(message.created_at))
        );

        bubble.append(text, time);
        container.append(bubble);
    });

    if (atBottom) container.scrollTop = container.scrollHeight;
}

async function loadPrivateMessages() {
    const target = state.privateChatTarget;

    if (!target || !state.backendReady || !state.gameSupabase) return;

    const { data, error } = await state.gameSupabase.rpc(
        "get_private_messages",
        {
            p_other_user_id: target.isAdmin ? null : target.id,
            p_admin: Boolean(target.isAdmin)
        }
    );

    if (error) {
        console.error("PRIVATE CHAT LOAD ERROR:", error);
        return;
    }

    if (state.privateChatTarget === target) {
        renderMessages(data || []);
    }
}

async function sendPrivateMessage(event) {
    event.preventDefault();

    const target = state.privateChatTarget;
    const input = document.getElementById("privateChatInput");
    const body = input.value.trim();

    if (!target || !body || !state.backendReady) return;

    input.disabled = true;

    const { error } = await state.gameSupabase.rpc(
        "send_private_message",
        {
            p_body: body,
            p_receiver_id: target.isAdmin ? null : target.id,
            p_to_admin: Boolean(target.isAdmin)
        }
    );

    input.disabled = false;

    if (error) {
        state.showDialog(
            "ارسال پیام ناموفق",
            error.message || "پیام ارسال نشد. دوباره تلاش کن."
        );
        return;
    }

    input.value = "";
    await loadPrivateMessages();
    input.focus();
}

function createFriendRow(friend, type) {
    const row = el("div", "friend-row");
    const requestId = friend.request_id || friend.id;

    friend.id = friend.id || friend.user_id;
    row.dir = "ltr";

    const identity = el("button", "friend-identity");
    identity.type = "button";

    identity.addEventListener("click", () => {
        if (type === "friend") showPrivateChat(friend);
        if (type === "admin") showPrivateChat({ isAdmin: true });
    });

    const avatar = el("img", "friend-avatar");

    avatar.src = friend.isAdmin
        ? ADMIN_AVATAR
        : (friend.avatar_url || "icons/profile.png");

    avatar.alt = "";

    avatar.onerror = () => {
        avatar.onerror = null;
        avatar.src = "icons/profile.png";
    };

    const name = el(
        "span",
        "friend-name",
        friend.isAdmin ? ADMIN_NAME : (friend.username || "")
    );

    identity.append(avatar, name);

    if (friend.isAdmin) {
        identity.append(verifiedBadge());
    }

    row.append(identity);

    if (type === "incoming") {
        const actions = el("div", "friend-request-actions");

        const reject = createRequestIconButton(
            "friend-request-reject",
            "رد درخواست دوستی",
            "M18 6 6 18",
            "m6 6 12 12"
        );
        const accept = createRequestIconButton(
            "friend-request-accept",
            "پذیرفتن درخواست دوستی",
            "M20 6 9 17l-5-5"
        );

        reject.addEventListener("click", () => respondRequest(requestId, false));
        accept.addEventListener("click", () => respondRequest(requestId, true));

        actions.append(reject, accept);
        row.append(actions);

    } else if (type === "friend") {
        const actions = el("div", "friend-row-actions");

        const remove = el("button", "friend-remove-button", "حذف");
        remove.type = "button";

        remove.addEventListener("click", () => removeFriend(friend.id));

        actions.append(remove);
        row.append(actions);

    } else if (type === "outgoing") {
        const actions = el("div", "friend-request-actions");
        const cancel = createRequestIconButton(
            "friend-request-reject",
            "لغو درخواست دوستی",
            "M18 6 6 18",
            "m6 6 12 12"
        );
        cancel.addEventListener("click", () => cancelOutgoingRequest(requestId));
        actions.append(cancel);
        row.append(actions);
    }

    return row;
}

function createRequestIconButton(className, label, ...paths) {
    const button = el("button", className);
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");

    paths.forEach(pathData => {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", pathData);
        svg.append(path);
    });

    button.append(svg);
    return button;
}

function renderFriendGroup(sectionId, listId, data, type) {
    const section = document.getElementById(sectionId);
    const list = document.getElementById(listId);

    list.replaceChildren();
    section.classList.toggle("hidden", data.length === 0);

    data.forEach(friend => {
        list.append(createFriendRow(friend, type));
    });
}

state.renderFriends = function () {
    renderFriendGroup(
        "incomingFriendRequests",
        "incomingFriendsList",
        state.friendIncomingRequests,
        "incoming"
    );

    renderFriendGroup(
        "outgoingFriendRequests",
        "outgoingFriendsList",
        state.friendOutgoingRequests,
        "outgoing"
    );

    renderFriendGroup(
        "friendsListSection",
        "friendsList",
        state.friendList,
        "friend"
    );

    document.getElementById("friendsManagementList").replaceChildren(
        createFriendRow({ isAdmin: true }, "admin")
    );

    document.getElementById("friendsManagementSection").dataset.adminUsername =
        ADMIN_NAME;
};

state.refreshFriends = async function () {
    if (!state.backendReady || !state.gameSupabase) return;

    const { data, error } = await state.gameSupabase.rpc(
        "get_friends_overview"
    );

    if (error) {
        console.error("FRIENDS LOAD ERROR:", error);

        state.showDialog(
            "دریافت دوستان ناموفق",
            error.message || "اطلاعات دوستان دریافت نشد."
        );

        return;
    }

    state.friendIncomingRequests = data?.incoming || [];
    state.friendOutgoingRequests = data?.outgoing || [];
    state.friendList = data?.friends || [];

    state.renderFriends();
};

async function respondRequest(requestId, accept) {
    const { data, error } = await state.gameSupabase.rpc(
        "respond_friend_request",
        {
            p_request_id: requestId,
            p_accept: accept
        }
    );

    if (error) {
        return state.showDialog(
            "خطا",
            error.message || "درخواست انجام نشد."
        );
    }

    await state.refreshFriends();
}

async function removeFriend(friendId) {
    if (!confirm("این کاربر از فهرست دوستان حذف شود؟")) return;

    const { error } = await state.gameSupabase.rpc(
        "remove_friend",
        {
            p_friend_id: friendId
        }
    );

    if (error) {
        return state.showDialog(
            "حذف دوست ناموفق",
            error.message || "حذف انجام نشد."
        );
    }

    await state.refreshFriends();
}

async function cancelOutgoingRequest(requestId) {
    if (!requestId) {
        return state.showDialog(
            "لغو درخواست ناموفق",
            "شناسه درخواست پیدا نشد. فهرست را دوباره بارگذاری کن."
        );
    }

    const { error } = await state.gameSupabase.rpc(
        "cancel_friend_request",
        {
            p_request_id: requestId
        }
    );

    if (error) {
        return state.showDialog(
            "لغو درخواست ناموفق",
            error.message || "لغو درخواست انجام نشد."
        );
    }

    await state.refreshFriends();
}

async function addFriend() {
    if (!state.backendReady) {
        return state.showDialog(
            "اتصال برقرار نیست",
            "ابتدا صبر کن تا اتصال Supabase برقرار شود."
        );
    }

    const username = prompt("آیدی کاربر را وارد کن:");

    if (!username?.trim()) return;

    if (username.trim().toLowerCase() === "admin") {
        showPrivateChat({ isAdmin: true });
        return;
    }

    const { data, error } = await state.gameSupabase.rpc(
        "send_friend_request",
        {
            p_username: username.trim()
        }
    );

    if (error) {
        return state.showDialog(
            "ارسال درخواست ناموفق",
            error.message || "درخواست ارسال نشد."
        );
    }

    const messages = {
        not_found: "کاربری با این آیدی پیدا نشد.",
        self: "نمی‌توانی برای خودت درخواست بفرستی.",
        already_friends: "این کاربر از قبل در فهرست دوستانت است.",
        accepted: "درخواست متقابل بود؛ اکنون دوست هستید.",
        sent: "درخواست دوستی ارسال شد."
    };

    state.showDialog(
        "درخواست دوستی",
        messages[data] || "عملیات انجام شد."
    );

    await state.refreshFriends();
}

state.showFriendsSection = async function () {
    state.stopDotsTimer?.();

    state.matchmakingScreen.classList.add("hidden");

    state.appShell.classList.remove(
        "game-active",
        "matchmaking-active",
        "shop-open",
        "wheel-open"
    );

    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");

    state.leaderboardScreen?.classList.add("hidden");

    document.getElementById("privateChatScreen")?.classList.add("hidden");

    state.sectionScreen.classList.remove("hidden");
    state.sectionTitle.textContent = "دوستان";

    await state.refreshFriends();
};

document.getElementById("friendsAddButton").addEventListener(
    "click",
    addFriend
);
