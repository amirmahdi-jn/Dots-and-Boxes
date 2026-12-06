import { state } from "../state.js";

const ADMIN_NAME = "ADMIN";
const ADMIN_AVATAR = "icons/admin-profile.png";

const friendsStyle = document.createElement("style");
friendsStyle.textContent = `
.friend-add-overlay{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.62)}
.friend-add-overlay.hidden{display:none!important}
.friend-add-dialog{width:min(100%,460px);min-height:min(520px,calc(100dvh - 36px));display:flex;flex-direction:column;overflow:hidden;border:4px solid #171a2c;border-radius:32px;background:#202137;box-shadow:0 12px 35px #0008}
.friend-add-header{height:78px;min-height:78px;position:relative;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border:3px solid #24213b;border-radius:25px;background:#906eae;color:#fff}
.friend-add-header button{width:48px;height:54px;display:grid;place-items:center;border:0;background:transparent;color:#fff;padding:0}
.friend-add-header button svg{width:40px;height:40px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.friend-add-header button:disabled{opacity:.32;cursor:not-allowed}
.friend-add-header button:not(:disabled){opacity:1}
.friend-add-header h2{position:absolute;left:70px;right:70px;top:50%;transform:translateY(-50%);margin:0;text-align:center;font-size:clamp(23px,6vw,34px);font-weight:900;color:#fff}
.friend-add-content{flex:1;display:flex;flex-direction:column;justify-content:flex-start;align-items:center;padding:clamp(28px,6vh,60px) 22px 26px;gap:20px}
.friend-add-description{margin:0;color:#fff;text-align:right;direction:rtl;font-size:clamp(16px,4.3vw,23px);line-height:1.85;font-weight:500}
.friend-add-form{width:100%;margin-top:8px}
.friend-add-input{width:100%;height:66px;box-sizing:border-box;border:0;border-radius:38px;padding:0 24px;background:#30303e;color:#fff;text-align:center;direction:rtl;font:inherit;font-size:clamp(20px,5vw,30px);outline:none}
.friend-add-input::placeholder{color:#aaa9b4;opacity:1}
.friend-add-input:focus{box-shadow:0 0 0 2px #a987c7}
.friend-add-error{min-height:22px;margin:10px 8px 0;color:#ff737e;text-align:center;font-size:14px}
.friend-add-error:empty{display:none}
.friend-identity{border:0;background:transparent;color:inherit;padding:0;text-align:left;cursor:pointer}
.friend-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;flex:0 0 48px}
.friend-row-actions{display:flex;align-items:center;gap:6px}
.friend-remove-button{border:0;border-radius:8px;padding:7px 10px;background:#a52c39;color:#fff;font-weight:800}
.friend-pending-label{color:#222;font-size:12px;font-weight:800}
.private-chat-screen{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;min-height:0;background:#dce8e7}
.private-chat-screen.hidden{display:none!important}
.private-chat-header{min-height:68px;display:flex;align-items:center;gap:12px;padding:8px 12px;background:#1766a8;color:#fff;direction:rtl}
.private-chat-back{width:42px;height:42px;display:grid;place-items:center;border:0;background:transparent;color:#fff;padding:0;flex:0 0 42px}
.private-chat-back svg{width:34px;height:34px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.private-chat-menu{width:36px;height:42px;display:flex;align-items:center;justify-content:center;gap:4px;flex:0 0 36px}
.private-chat-menu i{width:7px;height:7px;border-radius:50%;background:#ffcc46;display:block}
.private-chat-identity{display:flex;align-items:center;gap:9px;flex:1;min-width:0}
.private-chat-avatar{width:43px;height:43px;border-radius:50%;object-fit:cover;border:2px solid #fff}
.private-chat-name-wrap{display:flex;align-items:center;gap:6px;font-size:17px;min-width:0}
.private-chat-name-wrap strong{font-size:17px;line-height:1.2}
.private-chat-badge{display:inline-flex;align-items:center;line-height:1}
.private-chat-badge svg{width:17px;height:17px;display:block}
.private-chat-lights{display:flex;gap:5px}
.private-chat-lights i{width:8px;height:8px;border-radius:50%;background:#ffcc46}
.private-chat-date{align-self:center;position:relative;z-index:1;margin:4px auto 10px;padding:0;background:transparent;border:0;border-radius:0;color:#fff;font-size:14px;font-weight:800;text-align:center;text-shadow:0 1px 3px #000,0 1px 8px #000;white-space:nowrap;pointer-events:none}
.private-chat-messages{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:9px;padding:8px 12px;background-image:url("assets/private-chat-wallpaper.png");background-position:center;background-size:cover;background-repeat:no-repeat}
.private-message{max-width:82%;padding:8px 11px 5px;border-radius:13px;box-shadow:0 1px 2px #0002;color:#171717;overflow-wrap:anywhere}
.private-message.mine{align-self:flex-start;background:#d5f5c7}
.private-message.theirs{align-self:flex-end;background:#fff}
.private-message-body{white-space:pre-wrap;line-height:1.65}
.private-message-time{display:block;margin-top:3px;text-align:left;font-size:10px;color:#65716a}
.private-chat-compose{display:flex;flex-direction:row-reverse;direction:rtl;gap:8px;padding:10px;background:#101010}
.private-chat-compose input{flex:1;min-width:0;border:0;border-radius:22px;padding:11px 15px;background:#fff;color:#111;outline:none}
.private-chat-compose button{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;border:0;border-radius:50%;background:#159bd0;color:#fff;padding:0}
.private-chat-compose button svg{width:24px;height:24px;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;fill:none}
.friend-request-actions button{display:inline-flex;align-items:center;justify-content:center;padding:0;line-height:1}
.friend-request-actions button svg{width:22px;height:22px;display:block;stroke:#fff;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;fill:none}
`;
friendsStyle.textContent += `
@media(max-height:700px){.friend-add-dialog{min-height:calc(100dvh - 24px)}.friend-add-content{padding-top:clamp(24px,5vh,48px);gap:18px}.friend-add-description{font-size:clamp(16px,4.3vw,23px)}}
`;

friendsStyle.textContent += `
.private-chat-screen,
.private-chat-screen input,
.private-chat-screen button,
.private-chat-screen .private-message,
.private-chat-screen .private-chat-date {
    font-family: "Vazirmatn", Tahoma, Arial, sans-serif;
}
.private-chat-name-wrap { gap: 3px; }
.private-chat-badge svg { width: 21px; height: 21px; }
.private-chat-date {
    padding: 5px 16px;
    background: #fff;
    border: 1px solid rgba(0,0,0,.12);
    border-radius: 999px;
    color: #111;
    text-shadow: none;
    line-height: 1.5;
    font-weight: 800;
}
.private-message-body {
    font-family: "Vazirmatn", Tahoma, Arial, sans-serif;
    font-size: 14px;
    line-height: 1.8;
}
.private-chat-compose input {
    font-family: "Vazirmatn", Tahoma, Arial, sans-serif;
    font-size: 14px;
}
.friend-add-dialog {
    min-height: 0;
    max-height: calc(100dvh - 36px);
}
.friend-add-content {
    flex: 0 1 auto;
    padding: 20px 22px 18px;
    gap: 12px;
}
.friend-add-description { line-height: 1.65; }
.friend-add-form { margin-top: 0; }
.friend-add-input { height: 58px; }
.friend-add-error { min-height: 0; margin-top: 7px; }
@media(max-height:700px) {
    .friend-add-dialog {
        min-height: 0;
        max-height: calc(100dvh - 24px);
    }
    .friend-add-content {
        padding: 16px 18px 14px;
        gap: 10px;
    }
}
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

    const back = el("button", "private-chat-back");
    back.type = "button";
    back.setAttribute("aria-label", "بازگشت به دوستان");
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8L2 12L6 16"/><path d="M2 12H22"/></svg>';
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

    const lights = el("div", "chat-status-lights");
    lights.setAttribute("aria-label", "گزینه‌های گفتگو");
    for (let i = 0; i < 3; i++) lights.append(el("i"));

    header.append(lights, identity, back);

    const messages = el("div", "private-chat-messages");
    messages.id = "privateChatMessages";

    const date = el("div", "private-chat-date", "");
    date.id = "privateChatDate";

    const compose = el("form", "private-chat-compose");
    compose.id = "privateChatCompose";

    const input = el("input", "");
    input.id = "privateChatInput";
    input.type = "text";
    input.maxLength = 240;
    input.placeholder = "پیامت را بنویس...";
    input.autocomplete = "off";

    const send = el("button", "");
    send.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/></svg>';
    send.type = "submit";
    send.setAttribute("aria-label", "ارسال پیام");

    compose.append(input, send);
    compose.addEventListener("submit", sendPrivateMessage);

    messages.append(date);
    screen.append(header, messages, compose);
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

    const dateParts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }).formatToParts(new Date());

    const dateValue = type =>
        dateParts.find(part => part.type === type)?.value || "";

    document.getElementById("privateChatDate").textContent =
        `${dateValue("weekday")} ${dateValue("day")} ${dateValue("month")} ${dateValue("year")}`;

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

    const date = document.getElementById("privateChatDate");
    container.replaceChildren();
    if (date) container.append(date);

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
        const requestId = friend.request_id || friend.id;

        const reject = createRequestIconButton(
            "friend-request-reject",
            "رد درخواست دوستی",
            ["M18 6 6 18", "m6 6 12 12"]
        );
        const accept = createRequestIconButton(
            "friend-request-accept",
            "پذیرفتن درخواست دوستی",
            ["M20 6 9 17l-5-5"]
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
        const requestId = friend.request_id || friend.id;
        const cancel = createRequestIconButton(
            "friend-request-reject",
            "لغو درخواست دوستی",
            ["M18 6 6 18", "m6 6 12 12"]
        );
        cancel.addEventListener("click", () => cancelOutgoingRequest(requestId));
        actions.append(cancel);
        row.append(actions);
    }

    return row;
}

function createRequestIconButton(className, label, paths) {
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

function closeAddFriendModal() {
    document.getElementById("friendAddOverlay")?.remove();
}

function openAddFriendModal() {
    if (document.getElementById("friendAddOverlay")) return;

    const overlay = el("div", "friend-add-overlay");
    overlay.id = "friendAddOverlay";

    const dialog = el("section", "friend-add-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "friendAddTitle");

    const header = el("header", "friend-add-header");
    header.dir = "ltr";

    const back = el("button", "");
    back.type = "button";
    back.setAttribute("aria-label", "بازگشت");
    back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8L2 12L6 16"/><path d="M2 12H22"/></svg>';
    back.addEventListener("click", closeAddFriendModal);

    const title = el("h2", "", "افزودن دوست");
    title.id = "friendAddTitle";

    const submitTop = el("button", "");
    submitTop.type = "submit";
    submitTop.setAttribute("form", "friendAddForm");
    submitTop.setAttribute("aria-label", "ارسال درخواست");
    submitTop.disabled = true;
    submitTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>';

    header.append(back, title, submitTop);

    const content = el("div", "friend-add-content");
    const description = el(
        "p",
        "friend-add-description",
        "با وارد کردن نام کاربری دوستتون، درخواست دوستی برای اون ارسال میشه. بعد از اینکه درخواست شما رو قبول کنه، می‌تونید بهش پیام خصوصی بدید. دقت کنید نام کاربری رو دقیق و درست وارد کنید."
    );

    const form = el("form", "friend-add-form");
    form.id = "friendAddForm";

    const input = el("input", "friend-add-input");
    input.id = "friendAddUsername";
    input.type = "text";
    input.maxLength = 24;
    input.autocomplete = "off";
    input.placeholder = "اسم دوستت رو وارد کن";
    input.setAttribute("aria-label", "نام کاربری دوست");
    input.addEventListener("input", () => {
        submitTop.disabled = input.value.trim().length === 0;
    });

    const error = el("div", "friend-add-error");
    error.id = "friendAddError";
    error.setAttribute("aria-live", "polite");

    form.append(input, error);
    form.addEventListener("submit", submitFriendRequest);

    content.append(description, form);
    dialog.append(header, content);
    overlay.append(dialog);

    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeAddFriendModal();
    });

    document.querySelector(".app-shell").append(overlay);
    input.focus();
}

async function submitFriendRequest(event) {
    event.preventDefault();

    const input = document.getElementById("friendAddUsername");
    const errorBox = document.getElementById("friendAddError");
    const username = input.value.trim();

    if (!username) {
        errorBox.textContent = "نام کاربری را وارد کن.";
        input.focus();
        return;
    }

    if (!state.backendReady || !state.gameSupabase) {
        errorBox.textContent = "اتصال به سرور برقرار نیست. کمی بعد دوباره تلاش کن.";
        return;
    }

    if (username.toLowerCase() === "admin") {
        closeAddFriendModal();
        showPrivateChat({ isAdmin: true });
        return;
    }

    const submit = document.querySelector(".friend-add-header button[type='submit']");
    if (submit) submit.disabled = true;
    input.disabled = true;
    errorBox.textContent = "";

    const { data, error } = await state.gameSupabase.rpc(
        "send_friend_request",
        {
            p_username: username
        }
    );

    if (submit) submit.disabled = false;
    input.disabled = false;

    if (error) {
        errorBox.textContent = error.message || "ارسال درخواست انجام نشد.";
        return;
    }

    const messages = {
        not_found: "کاربری با این آیدی پیدا نشد.",
        self: "نمی‌توانی برای خودت درخواست بفرستی.",
        already_friends: "این کاربر از قبل در فهرست دوستانت است.",
        accepted: "درخواست متقابل بود؛ اکنون دوست هستید.",
        sent: "درخواست دوستی ارسال شد."
    };

    closeAddFriendModal();
    state.showDialog(
        "درخواست دوستی",
        messages[data] || "عملیات انجام شد."
    );
    await state.refreshFriends();
}

async function addFriend() {
    if (!state.backendReady || !state.gameSupabase) {
        return state.showDialog(
            "اتصال برقرار نیست",
            "ابتدا صبر کن تا اتصال Supabase برقرار شود."
        );
    }

    openAddFriendModal();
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
