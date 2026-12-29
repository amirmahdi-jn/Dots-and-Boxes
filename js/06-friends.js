import { state } from "../state.js";
import { friendsStyles } from "./friends-styles.js";

const ADMIN_NAME = "ADMIN";
const ADMIN_AVATAR = "icons/admin-profile.png";
const ADMIN_ID = "0fe9035b-8cfb-47ad-8af5-8ae2ed106120";
const ADMIN_USER_ID = "416dafce-4cde-423b-93e6-b296eced6465";
const PRIVATE_MEDIA_BUCKET = "private-chat-media";
const privateMediaUrlCache = new Map();

const friendsStyle = document.createElement("style");
friendsStyle.textContent = friendsStyles;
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
.friend-add-description { line-height: 1.65; white-space: pre-line; }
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
friendsStyle.textContent += `.chat-status-lights{gap:4px}.chat-status-lights i{width:6px;height:6px}`;

state.friendIncomingRequests = [];
state.friendOutgoingRequests = [];
state.friendList = [];
state.friendManagementUsername = ADMIN_NAME;
state.privateChatTarget = null;
state.privateChatPoll = null;
state.privateChatTypingChannel = null;
state.privateChatTypingTimer = null;
state.privateChatTypingHideTimer = null;
state.privateChatNewMessagesButton = null;
state.privateChatMessages = new Map();
state.privateReplyTarget = null;
state.privateEditingMessage = null;
state.privateChatHasMore = false;
state.privateChatLoadingOlder = false;
state.privateChatObserver = null;
state.privateAudioRecorder = null;
state.privateAudioStream = null;
state.privateAudioChunks = [];
state.privateAudioCancelled = false;
state.privateImageUpload = null;
state.privateAudioTimer = null;
state.privateAudioStartedAt = 0;
state.friendUnreadPoll = null;
state.friendPresencePoll = null;
state.friendPresenceVisibilityHandler = null;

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

function menuSvg(color, paths) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

function setupPrivateChatMenu(trigger) {
    const menu = el("div", "chat-options-menu private-chat-options-menu");
    menu.hidden = true;
    menu.setAttribute("role", "menu");
    const entries = [
        ["clear", "پاک کردن پیام ها", "#16a34a", '<path d="M13.5 10.5 22 2"/><path d="M14.734 13.841a2 2 0 0 0-.314-2.42L12.58 9.58a2 2 0 0 0-2.421-.314l-7.657 4.461A1 1 0 0 0 2.3 15.3l6.403 6.403a1 1 0 0 0 1.571-.204z"/><path d="m5 18 2-2"/><path d="m7.699 10.7 5.602 5.601"/>'],
        ["unfriend", "حذف دوستی", "#2563eb", '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 11h-6"/>'],
        ["report", "گزارش تخلف", "#dc2626", '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>'],
        ["rules", "قوانین چت", "#eab308", '<path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/>']
    ];
    function close() { menu.hidden = true; trigger.setAttribute("aria-expanded", "false"); }
    for (const [action, label, color, paths] of entries) {
        const item = el("button", "chat-options-item");
        item.dataset.action = action;
        item.type = "button"; item.setAttribute("role", "menuitem");
        item.innerHTML = `${menuSvg(color, paths)}<span>${label}</span>`;
        item.addEventListener("click", async () => {
            close();
            const target = state.privateChatTarget;
            if (action === "rules") {
                state.showChatRulesDialog();
            } else if (action === "report") {
                state.showReportDialog({
                    chatType: "private",
                    reportedUserId: target?.id,
                    matchId: null
                });
            } else if (action === "unfriend") {
                if (!target || target.isAdmin || !target.id) return;
                state.showConfirmDialog("حذف دوستی", "آیا مطمئن هستید که می‌خواهید این کاربر را از فهرست دوستان حذف کنید؟", async () => {
                    const { error } = await state.gameSupabase.rpc("remove_friend", { p_friend_id: target.id });
                    if (error) state.showDialog("حذف دوستی ناموفق", error.message || "حذف دوستی انجام نشد.");
                    else { await state.refreshFriends(); closePrivateChat(); }
                });
            } else if (action === "clear") {
                if (!target) return;
                state.showConfirmDialog("پاک کردن پیام ها", "آیا تمامی پیام های این چت پاک شوند؟", async () => {
                    const clearKey = getPrivateChatClearStorageKey(target);
                    try { localStorage.setItem(clearKey, String(Date.now())); } catch (_) {}
                    state.privateChatMessages.clear();
                    const container = document.getElementById("privateChatMessages");
                    const dateNode = document.getElementById("privateChatDate");
                    if (dateNode) {
                        dateNode.textContent = "";
                        delete dateNode.dataset.dateKey;
                        dateNode.hidden = true;
                    }
                    if (container) container.replaceChildren(...(dateNode ? [dateNode] : []));
                });
            }
        });
        menu.append(item);
    }
    trigger.parentElement.append(menu);
    trigger.addEventListener("click", event => {
        event.stopPropagation();
        const adminConversation = Boolean(state.privateChatTarget?.isAdmin);
        menu.querySelectorAll('[data-action="unfriend"], [data-action="report"]').forEach(item => {
            item.hidden = adminConversation;
        });
        menu.hidden = !menu.hidden;
        trigger.setAttribute("aria-expanded", String(!menu.hidden));
    });
    document.addEventListener("click", event => { if (!menu.contains(event.target) && !trigger.contains(event.target)) close(); });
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
    const nameLine = el("div", "private-chat-name-line");
    const name = el("strong", "", "");
    name.id = "privateChatName";

    const badge = el("span", "private-chat-badge");
    badge.id = "privateChatBadge";
    const presence = el("span", "friend-presence private-chat-presence offline");
    presence.id = "privateChatPresence";
    presence.append(el("i", "friend-presence-dot"), el("span", "", "آفلاین"));

    nameLine.append(name, badge);
    nameWrap.append(nameLine, presence);
    identity.append(avatar, nameWrap);

    const lights = el("button", "chat-status-lights chat-menu-trigger private-chat-menu-trigger");
    lights.type = "button";
    lights.setAttribute("aria-label", "گزینه‌های گفتگوی خصوصی");
    lights.setAttribute("aria-expanded", "false");
    for (let i = 0; i < 3; i++) lights.append(el("i"));
    header.append(lights, identity, back);
    setupPrivateChatMenu(lights);

    const messages = el("div", "private-chat-messages");
    messages.id = "privateChatMessages";

    const date = el("div", "private-chat-date", "");
    date.id = "privateChatDate";

    const compose = el("form", "private-chat-compose");
    compose.id = "privateChatCompose";

    const recordingPanel = el("div", "private-chat-recording");
    recordingPanel.id = "privateChatRecordingPanel";
    const recordingStatus = el("span", "private-recording-status", "در حال ضبط ویس…");
    const stopRecording = el("button", "private-recording-stop");
    stopRecording.type = "button";
    stopRecording.setAttribute("aria-label", "توقف ضبط");
    stopRecording.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
    stopRecording.addEventListener("click", stopPrivateRecording);
    recordingPanel.append(recordingStatus, stopRecording);

    const voice = el("button", "private-chat-media-button");
    voice.type = "button";
    voice.id = "privateChatVoiceButton";
    voice.setAttribute("aria-label", "ضبط پیام صوتی");
    voice.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg>';
    voice.addEventListener("click", togglePrivateRecording);

    const imageButton = el("button", "private-chat-media-button");
    imageButton.type = "button";
    imageButton.id = "privateChatImageButton";
    imageButton.setAttribute("aria-label", "ارسال تصویر");
    imageButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>';
    imageButton.addEventListener("click", () => document.getElementById("privateChatImageInput").click());

    const imageInput = el("input", "private-chat-file-input");
    imageInput.id = "privateChatImageInput";
    imageInput.type = "file";
    imageInput.accept = "image/*";
    imageInput.addEventListener("change", handlePrivateImageSelection);


    const input = el("textarea", "");
    input.id = "privateChatInput";
    input.rows = 1;
    input.maxLength = 3000;
    input.setAttribute("aria-label", "نوشتن پیام");
    input.placeholder = "پیامت را بنویس...";
    input.autocomplete = "off";

    let privateChatBottomTimers = [];
    let privateChatBottomFrame = 0;
    let privateChatKeyboardWasOpen = false;
    let privateChatContentResizeObserver = null;
    let privateChatMessageMutationObserver = null;
    const scrollPrivateChatToLatest = () => {
        const container = document.getElementById("privateChatMessages");
        if (!container || !container.isConnected) return;
        container.scrollTop = container.scrollHeight;
    };
    const schedulePrivateChatBottom = () => {
        privateChatBottomTimers.forEach(timer => clearTimeout(timer));
        privateChatBottomTimers = [];
        if (privateChatBottomFrame) cancelAnimationFrame(privateChatBottomFrame);
        const run = () => {
            if (document.activeElement === input && !document.getElementById("privateChatScreen")?.classList.contains("hidden")) {
                scrollPrivateChatToLatest();
            }
        };
        privateChatBottomFrame = requestAnimationFrame(() => {
            run();
            requestAnimationFrame(run);
        });
        [60, 120, 200, 320, 500, 750, 1000, 1400].forEach(delay => {
            privateChatBottomTimers.push(setTimeout(run, delay));
        });
    };
    const observePrivateChatMessageSizes = () => {
        const container = document.getElementById("privateChatMessages");
        if (!container || typeof ResizeObserver === "undefined") return;
        if (!privateChatContentResizeObserver) {
            privateChatContentResizeObserver = new ResizeObserver(() => {
                if (document.activeElement === input && !state.privateChatLoadingOlder) schedulePrivateChatBottom();
            });
        }
        [...container.children].forEach(child => {
            if (child instanceof HTMLElement) privateChatContentResizeObserver.observe(child);
        });
        if (!privateChatMessageMutationObserver && typeof MutationObserver !== "undefined") {
            privateChatMessageMutationObserver = new MutationObserver(records => {
                records.forEach(record => {
                    record.removedNodes.forEach(node => {
                        if (node instanceof HTMLElement) privateChatContentResizeObserver.unobserve(node);
                    });
                    record.addedNodes.forEach(node => {
                        if (node instanceof HTMLElement) privateChatContentResizeObserver.observe(node);
                    });
                });
                if (document.activeElement === input && !state.privateChatLoadingOlder) schedulePrivateChatBottom();
            });
            privateChatMessageMutationObserver.observe(container, { childList: true });
        }
    };
    const keepPrivateChatLatestVisible = () => {
        const chatScreen = document.getElementById("privateChatScreen");
        if (!chatScreen || chatScreen.classList.contains("hidden")) return;
        if (document.activeElement !== input) {
            chatScreen.style.removeProperty("top");
            chatScreen.style.removeProperty("height");
            chatScreen.style.removeProperty("bottom");
            return;
        }
        const viewport = window.visualViewport;
        if (viewport) {
            const keyboardVisible = viewport.height < window.innerHeight - 120;
            if (keyboardVisible) {
                privateChatKeyboardWasOpen = true;
                chatScreen.style.top = `${viewport.offsetTop}px`;
                chatScreen.style.height = `${viewport.height}px`;
                chatScreen.style.bottom = "auto";
            } else {
                chatScreen.style.removeProperty("top");
                chatScreen.style.removeProperty("height");
                chatScreen.style.removeProperty("bottom");
                if (privateChatKeyboardWasOpen && document.activeElement === input) {
                    privateChatKeyboardWasOpen = false;
                    input.blur();
                    return;
                }
            }
        }
        schedulePrivateChatBottom();
    };
    const resizePrivateComposer = () => {
        input.style.height = "auto";
        input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
        input.style.overflowY = input.scrollHeight > 120 ? "auto" : "hidden";
        keepPrivateChatLatestVisible();
    };
    input.addEventListener("focus", () => {
        privateChatKeyboardWasOpen = false;
        keepPrivateChatLatestVisible();
        schedulePrivateChatBottom();
        requestAnimationFrame(() => {
            keepPrivateChatLatestVisible();
            schedulePrivateChatBottom();
        });
    });
    input.addEventListener("blur", () => {
        privateChatKeyboardWasOpen = false;
        privateChatBottomTimers.forEach(timer => clearTimeout(timer));
        privateChatBottomTimers = [];
        requestAnimationFrame(() => {
            if (document.activeElement === input) return;
            const chatScreen = document.getElementById("privateChatScreen");
            if (!chatScreen || chatScreen.classList.contains("hidden")) return;
            chatScreen.style.removeProperty("top");
            chatScreen.style.removeProperty("height");
            chatScreen.style.removeProperty("bottom");
        });
    });
    document.addEventListener("pointerdown", event => {
        if (document.activeElement !== input) return;
        const compose = document.getElementById("privateChatCompose");
        if (compose?.contains(event.target)) return;
        input.blur();
    }, true);
    input.addEventListener("pointerdown", () => {
        if (document.activeElement !== input) input.focus({ preventScroll: true });
        keepPrivateChatLatestVisible();
        scrollPrivateChatToLatest();
        schedulePrivateChatBottom();
        requestAnimationFrame(() => {
            keepPrivateChatLatestVisible();
            schedulePrivateChatBottom();
        });
    });
    input.addEventListener("input", () => {
        resizePrivateComposer();
        notifyPrivateChatTyping();
    });
    input.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            input.setRangeText("\n", input.selectionStart, input.selectionEnd, "end");
            resizePrivateComposer();
        }
    });
    window.addEventListener("resize", keepPrivateChatLatestVisible);
    window.visualViewport?.addEventListener("resize", keepPrivateChatLatestVisible);
    window.visualViewport?.addEventListener("scroll", keepPrivateChatLatestVisible);
    state.privateChatViewportHandler = keepPrivateChatLatestVisible;

    const newMessagesButton = el("button", "private-chat-new-messages", "پیام‌های جدید");
    newMessagesButton.type = "button";
    newMessagesButton.hidden = true;
    newMessagesButton.addEventListener("click", () => {
        const container = document.getElementById("privateChatMessages");
        if (container) container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
        newMessagesButton.hidden = true;
    });
    state.privateChatNewMessagesButton = newMessagesButton;
    const send = el("button", "");
    send.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/></svg>';
    send.type = "submit";
    send.setAttribute("aria-label", "ارسال پیام");
    send.addEventListener("pointerdown", event => event.preventDefault());

    const actionBar = el("div", "private-chat-action-bar");
    actionBar.id = "privateChatActionBar";
    actionBar.hidden = true;
    const actionContent = el("div", "private-chat-action-content");
    const actionTitle = el("strong", "", "");
    actionTitle.id = "privateChatActionTitle";
    const actionText = el("span", "", "");
    actionText.id = "privateChatActionText";
    actionContent.append(actionTitle, actionText);
    const actionClose = el("button", "private-chat-action-close");
    actionClose.type = "button";
    actionClose.setAttribute("aria-label", "لغو پاسخ یا ویرایش");
    actionClose.textContent = "×";
    actionClose.addEventListener("click", clearPrivateChatAction);
    actionBar.append(actionContent, actionClose);

    compose.append(actionBar, voice, imageButton, imageInput, input, send, recordingPanel);
    compose.addEventListener("submit", sendPrivateMessage);

    messages.addEventListener("scroll", handlePrivateChatScroll);
    messages.append(date);
    observePrivateChatMessageSizes();
    screen.append(header, messages, newMessagesButton, compose);
    document.querySelector(".app-shell").append(screen);
}

function showPrivateChat(target) {
    ensurePrivateChat();
    state.privateChatSessionId = (Number(state.privateChatSessionId) || 0) + 1;
    clearInterval(state.friendUnreadPoll);
    state.friendUnreadPoll = null;

    document.getElementById("privateChatInput")?.blur();
    state.privateChatTarget = target;
    state.privateChatSending = false;
    state.privateReplyTarget = null;
    state.privateEditingMessage = null;
    state.privateChatObserver?.disconnect();
    state.privateChatObserver = null;
    state.privateChatMessages = new Map();
    state.privateChatHasMore = false;
    state.privateChatLoadingOlder = false;
    const dateNode = document.getElementById("privateChatDate");
    dateNode.textContent = "";
    delete dateNode.dataset.dateKey;
    dateNode.hidden = true;
    document.getElementById("privateChatMessages").replaceChildren(dateNode);

    const chatScreen = document.getElementById("privateChatScreen");
    chatScreen.style.removeProperty("top");
    chatScreen.style.removeProperty("height");
    chatScreen.style.removeProperty("bottom");
    document.getElementById("sectionScreen").classList.add("hidden");
    chatScreen.classList.remove("hidden");

    document.getElementById("privateChatAvatar").src =
        target.isAdmin ? ADMIN_AVATAR : (target.avatar_url || "icons/profile.png");

    document.getElementById("privateChatName").textContent =
        target.isAdmin ? ADMIN_NAME : target.username;

    document.getElementById("privateChatBadge").replaceChildren();
    const presence = document.getElementById("privateChatPresence");
    presence.classList.toggle("hidden", Boolean(target.isAdmin));
    setPresenceElement(presence, Boolean(target.is_online));

    if (target.isAdmin) {
        updateAdminUnreadBadgeCount(state.privateAdminUnreadCount || 0);
        refreshPrivateUnreadCounts(false);
    }

    state.showLoading?.();
    loadPrivateMessages({ reset: true }).then(() => {
        const container = document.getElementById("privateChatMessages");
        if (container) requestAnimationFrame(() => { container.scrollTop = container.scrollHeight; });
    }).finally(() => state.hideLoading?.());

    clearInterval(state.privateChatPoll);
    state.privateChatPoll = setInterval(loadPrivateMessages, 5000);

    document.getElementById("privateChatInput").value = "";
    document.getElementById("privateChatInput").style.height = "auto";
    setupPrivateChatTyping(target);
}


function updateAdminUnreadBadgeCount(count) {
    const badge = document.getElementById("privateChatBadge");
    if (!badge || !state.privateChatTarget?.isAdmin) return;
    badge.replaceChildren(verifiedBadge());
    const safeCount = Math.max(0, Number(count) || 0);
    if (safeCount > 0) badge.append(el("span", "private-chat-message-count", String(safeCount)));
}

function closePrivateChat() {
    state.privateChatSessionId = (Number(state.privateChatSessionId) || 0) + 1;
    document.getElementById("privateChatInput")?.blur();
    document.getElementById("privateImageViewer")?.classList.add("hidden");
    cancelPrivateRecording();
    stopPrivateChatTyping();
    clearInterval(state.privateChatPoll);
    state.privateChatPoll = null;
    state.privateChatTarget = null;
    const chatScreen = document.getElementById("privateChatScreen");
    if (chatScreen) {
        chatScreen.style.removeProperty("top");
        chatScreen.style.removeProperty("height");
        chatScreen.style.removeProperty("bottom");
    }
    clearInterval(state.friendUnreadPoll);
    state.friendUnreadPoll = setInterval(() => refreshPrivateUnreadCounts(true), 10000);
    refreshPrivateUnreadCounts(true);
    state.privateChatMessages = new Map();
    state.privateChatObserver?.disconnect();
    state.privateChatObserver = null;

    document.getElementById("privateChatScreen")?.classList.add("hidden");
    document.getElementById("sectionScreen").classList.remove("hidden");
}

function privateMessageTime(value) {
    return new Intl.DateTimeFormat("fa-IR", {
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(value));
}

function isAdminSenderId(senderId) {
    return senderId === ADMIN_ID;
}

function privateMessageSenderName(message) {
    if (message?.sender_id === getPrivateAuthUserId()) return "شما";
    if (state.privateChatTarget?.isAdmin && isAdminSenderId(message?.sender_id)) return ADMIN_NAME;
    if (state.privateChatTarget?.isAdmin) return ADMIN_NAME;
    return state.privateChatTarget?.username || "طرف مقابل";
}

function privateMessageReceipt(message) {
    // Hide delivery/read ticks for messages sent by the virtual ADMIN identity.
    // Ordinary user-to-user private chats keep their receipt indicators.
    if (state.privateChatTarget?.isAdmin || isAdminSenderId(message.sender_id) || message.sender_id !== getPrivateAuthUserId()) return null;
    if (message._pending) return null;
    const receipt = el("span", "private-message-receipt");
    if (message.read_at) {
        receipt.textContent = "✓✓";
        receipt.classList.add("read");
        receipt.setAttribute("aria-label", "خوانده شده");
    } else if (message.delivered_at) {
        receipt.textContent = "✓✓";
        receipt.setAttribute("aria-label", "تحویل داده شده");
    } else {
        receipt.textContent = "✓";
        receipt.setAttribute("aria-label", "ارسال شده");
    }
    return receipt;
}

function getPrivateAuthUserId() {
    return state.currentProfile?.user_id || state.currentProfile?.auth_user_id || state.currentProfile?.id || null;
}

async function getPrivateMediaUrl(path) {
    if (!path || !state.gameSupabase) return null;
    const cached = privateMediaUrlCache.get(path);
    if (cached && cached.expiresAt > Date.now() + 60_000) return cached.url;
    if (cached?.promise) return cached.promise;
    const promise = state.gameSupabase.storage
        .from(PRIVATE_MEDIA_BUCKET)
        .createSignedUrl(path, 3600)
        .then(({ data, error }) => {
            if (error) throw error;
            const url = data?.signedUrl || null;
            if (url) privateMediaUrlCache.set(path, { url, expiresAt: Date.now() + 55 * 60 * 1000 });
            else privateMediaUrlCache.delete(path);
            return url;
        })
        .catch(error => {
            privateMediaUrlCache.delete(path);
            console.error("PRIVATE MEDIA URL ERROR:", error);
            return null;
        });
    privateMediaUrlCache.set(path, { promise, expiresAt: 0 });
    return promise;
}

function closePrivateImageViewer() {
    const viewer = document.getElementById("privateImageViewer");
    if (!viewer) return;
    viewer.classList.add("hidden");
    document.querySelectorAll(".private-message-action-menu").forEach(menu => menu.remove());
    const optionsMenu = document.querySelector(".private-chat-options-menu");
    if (optionsMenu) optionsMenu.hidden = true;
    document.querySelector(".private-chat-menu-trigger")?.setAttribute("aria-expanded", "false");
    const input = document.getElementById("privateChatInput");
    if (input && document.activeElement === input) input.blur();
    const chatScreen = document.getElementById("privateChatScreen");
    requestAnimationFrame(() => {
        if (!chatScreen || chatScreen.classList.contains("hidden")) return;
        chatScreen.style.removeProperty("top");
        chatScreen.style.removeProperty("height");
        chatScreen.style.removeProperty("bottom");
    });
}

function openPrivateImageViewer(url) {
    const input = document.getElementById("privateChatInput");
    if (input && document.activeElement === input) input.blur();
    document.querySelectorAll(".private-message-action-menu").forEach(menu => menu.remove());
    const optionsMenu = document.querySelector(".private-chat-options-menu");
    if (optionsMenu) optionsMenu.hidden = true;
    document.querySelector(".private-chat-menu-trigger")?.setAttribute("aria-expanded", "false");
    let viewer = document.getElementById("privateImageViewer");
    if (!viewer) {
        viewer = el("div", "private-image-viewer");
        viewer.id = "privateImageViewer";
        const image = el("img", "");
        image.id = "privateImageViewerImage";
        image.addEventListener("contextmenu", event => event.preventDefault());
        image.draggable = false;
        const close = el("button", "private-image-viewer-close");
        close.type = "button";
        close.setAttribute("aria-label", "بستن تصویر");
        close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
        close.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            closePrivateImageViewer();
        });
        viewer.addEventListener("click", event => {
            if (event.target === viewer) closePrivateImageViewer();
            event.stopPropagation();
        });
        viewer.addEventListener("contextmenu", event => event.preventDefault());
        viewer.append(image, close);
        document.body.append(viewer);

        let pointers = new Map();
        let initialDistance = 0;
        let initialScale = 1;
        let scale = 1;
        let translateX = 0;
        let translateY = 0;
        let panStart = null;
        const target = image;
        const applyTransform = () => target.style.transform = `translate(${translateX}px,${translateY}px) scale(${scale})`;
        viewer.addEventListener("pointerdown", event => {
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (pointers.size === 1) panStart = { x: event.clientX, y: event.clientY, tx: translateX, ty: translateY };
            if (pointers.size === 2) {
                const points = [...pointers.values()];
                initialDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
                initialScale = scale;
                panStart = null;
            }
            viewer.setPointerCapture?.(event.pointerId);
        });
        viewer.addEventListener("pointermove", event => {
            if (!pointers.has(event.pointerId)) return;
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (pointers.size === 2 && initialDistance > 0) {
                const points = [...pointers.values()];
                const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
                scale = Math.min(5, Math.max(1, initialScale * distance / initialDistance));
                applyTransform();
            } else if (pointers.size === 1 && scale > 1 && panStart) {
                translateX = panStart.tx + event.clientX - panStart.x;
                translateY = panStart.ty + event.clientY - panStart.y;
                applyTransform();
            }
        });
        const release = event => {
            pointers.delete(event.pointerId);
            if (pointers.size < 2) initialDistance = 0;
            if (pointers.size === 1) {
                const point = [...pointers.values()][0];
                panStart = { x: point.x, y: point.y, tx: translateX, ty: translateY };
            }
        };
        viewer.addEventListener("pointerup", release);
        viewer.addEventListener("pointercancel", release);
        viewer.addEventListener("wheel", event => {
            event.preventDefault();
            scale = Math.min(5, Math.max(1, scale + (event.deltaY < 0 ? .2 : -.2)));
            applyTransform();
        }, { passive: false });
        viewer.addEventListener("dblclick", () => {
            scale = scale > 1 ? 1 : 2;
            if (scale === 1) translateX = translateY = 0;
            applyTransform();
        });
        viewer._resetScale = () => {
            scale = 1;
            translateX = translateY = 0;
            applyTransform();
            pointers.clear();
            initialDistance = 0;
        };
    }
    const image = document.getElementById("privateImageViewerImage");
    image.src = url;
    viewer._resetScale?.();
    viewer.classList.remove("hidden");
}

function createPrivateAudioPlayer(url, mimeType, mediaPath) {
    const wrapper = el("div", "private-message-audio");
    const audio = el("audio", "");
    audio.preload = "none";
    audio.src = url;
    audio.dataset.mediaPath = mediaPath || "";
    audio.dataset.urlCreatedAt = String(Date.now());
    if (mimeType) audio.type = mimeType;

    const play = el("button", "private-message-audio-play");
    play.type = "button";
    play.setAttribute("aria-label", "پخش پیام صوتی");
    const playIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="private-audio-chat-icon" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#000" stroke="#000" stroke-width="2"/><path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z" fill="#fff" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    const pauseIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="private-audio-chat-icon" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#000" stroke="#000" stroke-width="2"/><path d="M9 8v8M15 8v8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';
    play.innerHTML = playIcon;

    const progress = el("input", "");
    progress.type = "range";
    progress.min = "0";
    progress.max = "1000";
    progress.value = "0";
    progress.setAttribute("aria-label", "موقعیت پخش صدا");

    const speedWrap = el("div", "private-recording-speed-wrap private-message-audio-speed-wrap");
    const speedButton = el("button", "private-recording-menu private-message-audio-speed");
    speedButton.type = "button";
    speedButton.setAttribute("aria-label", "تنظیم سرعت پخش");
    speedButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>';
    const speedMenu = el("div", "private-recording-speed-menu");
    speedMenu.hidden = true;
    [1, 1.5, 2].forEach(value => {
        const option = el("button", "private-recording-speed-option", `${value}x`);
        option.type = "button";
        option.setAttribute("aria-pressed", value === 1 ? "true" : "false");
        if (value === 1) option.classList.add("is-selected");
        option.addEventListener("click", () => {
            audio.playbackRate = value;
            speedButton.setAttribute("data-speed", `${value}x`);
            speedMenu.querySelectorAll(".private-recording-speed-option").forEach(item => {
                const selected = item === option;
                item.classList.toggle("is-selected", selected);
                item.setAttribute("aria-pressed", selected ? "true" : "false");
            });
            speedMenu.hidden = true;
        });
        speedMenu.append(option);
    });
    speedButton.addEventListener("click", event => {
        event.stopPropagation();
        speedMenu.hidden = !speedMenu.hidden;
    });
    speedWrap.append(speedButton, speedMenu);

    play.addEventListener("click", async () => {
        if (audio.paused) {
            try {
                if (Date.now() - Number(audio.dataset.urlCreatedAt || 0) > 50 * 60 * 1000 && audio.dataset.mediaPath) {
                    const refreshedUrl = await getPrivateMediaUrl(audio.dataset.mediaPath);
                    if (refreshedUrl) {
                        audio.src = refreshedUrl;
                        audio.dataset.urlCreatedAt = String(Date.now());
                    }
                }
                await audio.play();
            } catch (error) {
                state.showDialog("پخش صدا ناموفق", "این فایل صوتی در دستگاه شما قابل پخش نیست.");
            }
        } else {
            audio.pause();
        }
    });
    audio.addEventListener("play", () => {
        play.innerHTML = pauseIcon;
        play.setAttribute("aria-label", "توقف پخش پیام صوتی");
    });
    audio.addEventListener("pause", () => {
        play.innerHTML = playIcon;
        play.setAttribute("aria-label", "پخش پیام صوتی");
    });
    audio.addEventListener("ended", () => {
        play.innerHTML = playIcon;
        play.setAttribute("aria-label", "پخش پیام صوتی");
        progress.value = "0";
    });
    audio.addEventListener("timeupdate", () => {
        if (audio.duration) progress.value = String(Math.round(audio.currentTime / audio.duration * 1000));
    });
    progress.addEventListener("input", () => {
        if (audio.duration) audio.currentTime = Number(progress.value) / 1000 * audio.duration;
    });

    wrapper.append(audio, play, progress, speedWrap);
    return wrapper;
}

function updatePrivateMessageBubble(message) {
    const container = document.getElementById("privateChatMessages");
    const bubble = container?.querySelector(`[data-message-id="${message.id}"]`);
    if (!bubble) return;
    // Keep existing media elements/URLs during the 5-second message poll.
    if (message.deleted_at) {
        if (!bubble.querySelector(".private-message-deleted")) bubble.replaceWith(createPrivateMessageBubble(message));
        return;
    }
    const oldType = bubble.dataset.messageType || "text";
    const oldPath = bubble.dataset.mediaPath || "";
    const newType = message.message_type || "text";
    const newPath = message.media_path || "";
    if (oldType !== newType || oldPath !== newPath) {
        bubble.replaceWith(createPrivateMessageBubble(message));
        return;
    }
    if (newType === "text") {
        const body = bubble.querySelector(".private-message-body");
        if (body && body.textContent !== (message.body || "")) body.textContent = message.body || "";
    }
    const oldQuote = bubble.querySelector(".private-message-reply-preview");
    const replyData = privateMessageReplyPreviewData(message);
    if (replyData) {
        const freshQuote = el("button", "private-message-reply-preview");
        freshQuote.type = "button";
        freshQuote.dataset.replyToId = String(replyData.id);
        freshQuote.append(el("strong", "", replyData.sender));
        freshQuote.append(el("span", "", replyData.preview));
        freshQuote.addEventListener("click", event => {
            event.stopPropagation();
            const originalBubble = document.querySelector(`#privateChatMessages [data-message-id="${replyData.id}"]`);
            if (originalBubble) {
                originalBubble.scrollIntoView({ behavior: "smooth", block: "center" });
                originalBubble.classList.add("private-message-highlight");
                setTimeout(() => originalBubble.classList.remove("private-message-highlight"), 1400);
            }
        });
        if (oldQuote) oldQuote.replaceWith(freshQuote);
        else bubble.insertBefore(freshQuote, bubble.firstChild);
    } else if (oldQuote) oldQuote.remove();
    const oldMeta = bubble.querySelector(".private-message-meta");
    if (oldMeta) oldMeta.replaceWith(createPrivateMessageMeta(message));
}

function observePrivateIncomingMessage(message, bubble) {
    if (message.sender_id === getPrivateAuthUserId() || message.read_at || !("IntersectionObserver" in window)) return;
    if (!state.privateChatObserver) {
        state.privateChatObserver = new IntersectionObserver(entries => {
            entries.forEach(async entry => {
                if (!entry.isIntersecting || entry.intersectionRatio < .65) return;
                const id = Number(entry.target.dataset.messageId);
                state.privateChatObserver.unobserve(entry.target);
                const { data, error } = await state.gameSupabase.rpc("mark_private_message_read", {
                    p_message_id: id
                });
                if (!error && data) {
                    const message = state.privateChatMessages.get(id);
                    if (message) {
                        message.read_at = new Date().toISOString();
                        message.delivered_at ||= message.read_at;
                        updatePrivateMessageBubble(message);
                    }
                }
            });
        }, { threshold: [.65] });
    }
    state.privateChatObserver.observe(bubble);
}


function privateMessageDeletedText(message) {
    const type = message?.message_type || "text";
    if (type === "audio") return "این صدا حذف شد.";
    if (type === "image") return "این عکس حذف شد.";
    return "این پیام حذف شد.";
}

function privateMessageReplyId(message) {
    const value = message?.reply_to_id ?? message?.reply_to_message_id ?? message?.replyToId;
    const id = Number(value);
    return Number.isFinite(id) && id > 0 ? id : null;
}

function privateMessagePreviewText(message) {
    if (!message) return "پیام";
    if (message.deleted_at) return privateMessageDeletedText(message);
    if (message.message_type === "image") return "عکس";
    if (message.message_type === "audio") return "پیام صوتی";
    return String(message.body || "").slice(0, 100) || "پیام";
}

function privateMessageReplyPreviewData(message) {
    const id = privateMessageReplyId(message);
    if (!id) return null;
    const original = state.privateChatMessages.get(id);
    return {
        id,
        sender: message.reply_to_sender_username || (original ? privateMessageSenderName(original) : "پیام اصلی"),
        preview: message.reply_to_deleted_at
            ? privateMessageDeletedText({ message_type: message.reply_to_message_type, deleted_at: message.reply_to_deleted_at })
            : (message.reply_to_message_type === "image" ? "عکس" : message.reply_to_message_type === "audio" ? "پیام صوتی" : (message.reply_to_body || original?.body || "پیام")),
        original
    };
}

function clearPrivateChatAction() {
    state.privateReplyTarget = null;
    state.privateEditingMessage = null;
    const bar = document.getElementById("privateChatActionBar");
    const input = document.getElementById("privateChatInput");
    document.getElementById("privateChatCompose")?.classList.remove("action-mode");
    if (bar) bar.hidden = true;
    if (input) {
        input.value = "";
        input.placeholder = "پیامت را بنویس...";
    }
}

function showPrivateChatAction(mode, message) {
    const bar = document.getElementById("privateChatActionBar");
    const title = document.getElementById("privateChatActionTitle");
    const text = document.getElementById("privateChatActionText");
    const input = document.getElementById("privateChatInput");
    if (!bar || !input) return;

    state.privateReplyTarget = mode === "reply" ? message : null;
    state.privateEditingMessage = mode === "edit" ? message : null;
    bar.dataset.mode = mode;
    document.getElementById("privateChatCompose")?.classList.add("action-mode");
    title.textContent = mode === "edit" ? "ویرایش پیام" : "پاسخ به پیام";
    text.textContent = privateMessagePreviewText(message);
    bar.hidden = false;

    if (mode === "edit") {
        if (message.message_type !== "text" || message.deleted_at) {
            state.showDialog("ویرایش پیام", "در حال حاضر فقط پیام‌های متنی قابل ویرایش هستند.");
            clearPrivateChatAction();
            return;
        }
        input.value = message.body || "";
        input.placeholder = "متن پیام را ویرایش کن...";
    } else {
        input.value = "";
        input.placeholder = "پاسخت را بنویس...";
    }
    input.focus();
}

async function performPrivateMessageDelete(message) {
    if (!message || message.deleted_at || message.sender_id !== getPrivateAuthUserId()) return;
    const { error } = await state.gameSupabase.rpc("delete_private_message", {
        p_message_id: Number(message.id)
    });
    if (error) {
        state.showDialog("حذف پیام ناموفق", error.message || "حذف پیام انجام نشد.");
        return;
    }
    await loadPrivateMessages();
}

function showPrivateMessageMenu(message, bubble) {
    const existingMenu = bubble?.querySelector(".private-message-action-menu");
    if (existingMenu) {
        existingMenu.remove();
        return;
    }
    document.querySelectorAll(".private-message-action-menu").forEach(menu => menu.remove());
    if (!message || message.deleted_at || !bubble?.isConnected) return;
    const mine = message.sender_id === getPrivateAuthUserId();
    const isText = !message.message_type || message.message_type === "text";

    const menu = el("div", `private-message-action-menu ${mine ? "mine-menu" : "theirs-menu"}`);
    menu.setAttribute("role", "menu");
    const makeItem = (action, label, icon, tone) => {
        const button = el("button", `private-message-action-item ${tone}`);
        button.type = "button";
        button.setAttribute("role", "menuitem");
        button.innerHTML = `${icon}<span>${label}</span>`;
        button.addEventListener("click", async event => {
            event.stopPropagation();
            menu.remove();
            if (action === "delete") await performPrivateMessageDelete(message);
            if (action === "edit") showPrivateChatAction("edit", message);
            if (action === "reply") showPrivateChatAction("reply", message);
        });
        return button;
    };
    const trash = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 11v6"/><path d="M14 11v6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
    const pencil = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 21h8"/><path d="m15 5 4 4"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/></svg>';
    const reply = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 18v-2a4 4 0 0 0-4-4H4"/><path d="m9 17-5-5 5-5"/></svg>';

    if (mine) menu.append(makeItem("delete", "حذف", trash, "delete"));
    if (isText && mine) menu.append(makeItem("edit", "ویرایش", pencil, "edit"));
    // Both participants can reply to any non-deleted message, including images and audio.
    menu.append(makeItem("reply", "پاسخ", reply, "reply"));
    bubble.append(menu);
    requestAnimationFrame(() => menu.classList.add("visible"));
}

function attachPrivateMessageLongPress(message, bubble) {
    let pressTimer = null;
    let longPressed = false;
    const ignored = target => target.closest("button, input, audio, img, .private-message-media, .private-message-reply-preview, .private-message-action-menu");
    const clear = () => { if (pressTimer) clearTimeout(pressTimer); pressTimer = null; };
    bubble.addEventListener("pointerdown", event => {
        if (ignored(event.target)) return;
        longPressed = false;
        clear();
        pressTimer = setTimeout(() => {
            longPressed = true;
            showPrivateMessageMenu(message, bubble);
            pressTimer = null;
        }, 520);
    });
    bubble.addEventListener("pointermove", clear);
    ["pointerup", "pointercancel", "pointerleave"].forEach(name => bubble.addEventListener(name, clear));
    bubble.addEventListener("click", event => {
        if (ignored(event.target)) return;
        if (longPressed) { longPressed = false; return; }
        showPrivateMessageMenu(message, bubble);
    });
    bubble.addEventListener("contextmenu", event => {
        event.preventDefault();
        if (!ignored(event.target)) showPrivateMessageMenu(message, bubble);
    });
}

function createPrivateMessageMeta(message) {
    const meta = el("div", "private-message-meta");
    const time = el("time", "private-message-time", privateMessageTime(message.created_at));
    time.dateTime = message.created_at;
    meta.append(time);
    const editedLabel = message.edited_at
        ? el("small", "private-message-edited", "(ویرایش شده)")
        : null;
    const receipt = privateMessageReceipt(message);
    // Keep metadata on one line: admin chat uses time + edited label;
    // ordinary chats use time + receipt ticks + edited label.
    if (state.privateChatTarget?.isAdmin) {
        if (editedLabel) meta.append(editedLabel);
    } else {
        if (receipt) meta.append(receipt);
        if (editedLabel) meta.append(editedLabel);
    }
    return meta;
}

function createPrivateMessageBubble(message) {
    const mine = message.sender_id === getPrivateAuthUserId();
    const bubble = el("article", `private-message ${mine ? "mine" : "theirs"}`);
    bubble.dataset.messageId = String(message.id);
    bubble.dataset.messageType = message.message_type || "text";
    bubble.dataset.mediaPath = message.media_path || "";

    const replyPreview = privateMessageReplyPreviewData(message);
    if (replyPreview) {
        const quote = el("button", "private-message-reply-preview");
        quote.type = "button";
        quote.dataset.replyToId = String(replyPreview.id);
        quote.setAttribute("aria-label", `رفتن به پیام ${replyPreview.sender}`);
        quote.append(el("strong", "", replyPreview.sender));
        quote.append(el("span", "", replyPreview.preview));
        quote.addEventListener("click", event => {
            event.stopPropagation();
            const originalBubble = document.querySelector(`#privateChatMessages [data-message-id="${replyPreview.id}"]`);
            if (originalBubble) {
                originalBubble.scrollIntoView({ behavior: "smooth", block: "center" });
                originalBubble.classList.add("private-message-highlight");
                setTimeout(() => originalBubble.classList.remove("private-message-highlight"), 1400);
            }
        });
        bubble.append(quote);
    }

    if (message.deleted_at) {
        const deleted = el("div", "private-message-deleted");
        deleted.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-ban preview-icon"><circle cx="12" cy="12" r="10"/><path d="M4.929 4.929 19.07 19.071"/></svg>';
        deleted.append(el("span", "", privateMessageDeletedText(message)));
        bubble.append(deleted);
    } else if (message.message_type === "image" && message.media_path) {
        const placeholder = el("div", "private-message-body", "در حال بارگذاری تصویر...");
        bubble.append(placeholder);
        getPrivateMediaUrl(message.media_path).then(url => {
            if (!url || !bubble.isConnected || message.deleted_at) {
                if (placeholder.isConnected && !url) placeholder.textContent = "بارگذاری تصویر ناموفق بود";
                return;
            }
            const image = el("img", "private-message-media-image");
            image.alt = "تصویر پیام خصوصی";
            image.src = url;
            image.addEventListener("click", event => {
                event.preventDefault();
                event.stopPropagation();
                openPrivateImageViewer(url);
            });
            image.addEventListener("pointerdown", event => event.stopPropagation());
            image.addEventListener("contextmenu", event => {
                event.preventDefault();
                event.stopPropagation();
            });
            image.draggable = false;
            placeholder.replaceWith(image);
        });
    } else if (message.message_type === "audio" && message.media_path) {
        const placeholder = el("div", "private-message-body", "در حال آماده‌سازی صدا...");
        bubble.append(placeholder);
        getPrivateMediaUrl(message.media_path).then(url => {
            if (!url || !bubble.isConnected || message.deleted_at) {
                if (placeholder.isConnected && !url) placeholder.textContent = "بارگذاری صدا ناموفق بود";
                return;
            }
            placeholder.replaceWith(createPrivateAudioPlayer(url, message.media_type, message.media_path));
        });
    } else {
        bubble.append(el("div", "private-message-body", message.body || ""));
    }

    bubble.append(createPrivateMessageMeta(message));

    attachPrivateMessageLongPress(message, bubble);
    observePrivateIncomingMessage(message, bubble);
    return bubble;
}

function privateMessageDateInfo(value) {
    const date = new Date(value);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const dateParts = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }).formatToParts(date);
    const dateValue = type => dateParts.find(part => part.type === type)?.value || "";
    const label = `${dateValue("weekday")} ${dateValue("day")} ${dateValue("month")} ${dateValue("year")}`;
    return { dateKey, label };
}

function createPrivateChatDateSeparator(message) {
    const { dateKey, label } = privateMessageDateInfo(message.created_at || message.createdAt);
    const separator = el("div", "private-chat-date", label);
    separator.dataset.dateKey = dateKey;
    return separator;
}

function renderMessages(messages, prepend = false) {
    const container = document.getElementById("privateChatMessages");
    const date = document.getElementById("privateChatDate");
    const oldHeight = container.scrollHeight;
    const oldTop = container.scrollTop;
    const atBottom = container.scrollHeight - container.clientHeight - oldTop < 70;
    const fresh = [];

    messages.forEach(message => {
        const id = Number(message.id);
        const previous = state.privateChatMessages.get(id);
        if (previous) {
            Object.assign(previous, message);
            updatePrivateMessageBubble(previous);
        } else {
            const pendingBubble = message.sender_id === getPrivateAuthUserId()
                ? [...container.querySelectorAll(".private-message-pending[data-message-id^='pending-']")]
                    .find(node => node.querySelector(".private-message-body")?.textContent === (message.body || ""))
                : null;
            state.privateChatMessages.set(id, message);
            if (pendingBubble) {
                pendingBubble.dataset.messageId = String(id);
                pendingBubble.classList.remove("private-message-pending", "private-message-failed");
                updatePrivateMessageBubble(message);
            } else {
                fresh.push(message);
            }
        }
    });

    if (fresh.length) {
        const fragment = document.createDocumentFragment();
        let previousDateKey = null;
        fresh.forEach(message => {
            const { dateKey } = privateMessageDateInfo(message.created_at || message.createdAt);
            if (dateKey !== previousDateKey) {
                fragment.append(createPrivateChatDateSeparator(message));
                previousDateKey = dateKey;
            }
            fragment.append(createPrivateMessageBubble(message));
        });

        if (prepend) {
            const firstExisting = container.querySelector(":scope > .private-chat-date");
            const firstNew = fragment.firstElementChild;
            if (firstExisting && firstNew?.classList.contains("private-chat-date") &&
                firstExisting.dataset.dateKey === firstNew.dataset.dateKey) {
                firstNew.remove();
            }
            container.insertBefore(fragment, firstExisting || date || container.firstChild);
            container.scrollTop = oldTop + (container.scrollHeight - oldHeight);
        } else {
            const lastSeparator = [...container.children].reverse().find(child => child.classList.contains("private-chat-date"));
            const firstNew = fragment.firstElementChild;
            if (lastSeparator && firstNew?.classList.contains("private-chat-date") &&
                lastSeparator.dataset.dateKey === firstNew.dataset.dateKey) {
                firstNew.remove();
            }
            if (date?.isConnected && !date.dataset.dateKey) {
                const firstMessage = fresh[0];
                const info = privateMessageDateInfo(firstMessage.created_at || firstMessage.createdAt);
                date.textContent = info.label;
                date.dataset.dateKey = info.dateKey;
                date.hidden = false;
                const firstNewSeparator = fragment.firstElementChild;
                if (firstNewSeparator?.classList.contains("private-chat-date") &&
                    firstNewSeparator.dataset.dateKey === info.dateKey) {
                    firstNewSeparator.remove();
                }
                container.prepend(date);
            }
            container.append(fragment);
            if (atBottom) {
                requestAnimationFrame(() => { container.scrollTop = container.scrollHeight; });
                if (state.privateChatNewMessagesButton) state.privateChatNewMessagesButton.hidden = true;
            } else if (fresh.some(message => message.sender_id !== getPrivateAuthUserId())) {
                if (state.privateChatNewMessagesButton) state.privateChatNewMessagesButton.hidden = false;
            }
        }
    }

    if (!date.isConnected) container.prepend(date);
    if (!date.dataset.dateKey) date.hidden = true;
    state.privateChatOldestAt = state.privateChatMessages.size
        ? [...state.privateChatMessages.values()].sort((a, b) => new Date(a.created_at) - new Date(b.created_at))[0].created_at
        : null;
}
async function acknowledgePendingPrivateMessages() {
    if (!state.backendReady || !state.gameSupabase) return;
    const { error } = await state.gameSupabase.rpc("acknowledge_pending_private_messages");
    if (error) console.error("PRIVATE MESSAGE DELIVERY ACK ERROR:", error);
}

state.privateDeliveryPoll = setInterval(acknowledgePendingPrivateMessages, 15000);

async function acknowledgePrivateDelivery(messages) {
    const ids = messages
        .filter(message => message.sender_id !== getPrivateAuthUserId() && !message.delivered_at)
        .map(message => Number(message.id));
    if (!ids.length) return;
    const { error } = await state.gameSupabase.rpc("acknowledge_private_message_delivered", {
        p_message_ids: ids
    });
    if (!error) {
        const deliveredAt = new Date().toISOString();
        ids.forEach(id => {
            const message = state.privateChatMessages.get(id);
            if (message) {
                message.delivered_at = deliveredAt;
                updatePrivateMessageBubble(message);
            }
        });
    }
}

function getPrivateChatClearStorageKey(target = state.privateChatTarget) {
    const otherId = target?.isAdmin ? "admin" : String(target?.id || "");
    return `private-chat-cleared-before:${getPrivateAuthUserId()}:${otherId}`;
}

function getPrivateChatClearTimestamp(target = state.privateChatTarget) {
    try { return Number(localStorage.getItem(getPrivateChatClearStorageKey(target)) || 0); }
    catch (_) { return 0; }
}

async function loadPrivateMessages(options = {}) {
    const target = state.privateChatTarget;
    const sessionId = Number(state.privateChatSessionId) || 0;
    if (!target || !state.backendReady || !state.gameSupabase) return;

    const { data, error } = await state.gameSupabase.rpc("get_private_messages_page", {
        p_other_user_id: target.isAdmin ? null : target.id,
        p_admin: Boolean(target.isAdmin),
        p_before: options.before || null,
        p_limit: 40
    });

    if (error) {
        console.error("PRIVATE CHAT LOAD ERROR:", error);
        return;
    }

    if (state.privateChatTarget !== target || (Number(state.privateChatSessionId) || 0) !== sessionId) return;
    const clearedBefore = getPrivateChatClearTimestamp(target);
    const rows = (data || []).filter(message => {
        if (!clearedBefore) return true;
        const createdAt = new Date(message.created_at || message.createdAt || 0).getTime();
        return createdAt > clearedBefore;
    }).sort((a, b) => new Date(a.created_at || a.createdAt || 0) - new Date(b.created_at || b.createdAt || 0));
    if (options.prepend) {
        state.privateChatHasMore = rows.length === 40;
        renderMessages(rows, true);
    } else {
        if (options.reset) {
            state.privateChatMessages.clear();
            const container = document.getElementById("privateChatMessages");
            container.replaceChildren(document.getElementById("privateChatDate"));
        }
        state.privateChatHasMore = rows.length === 40;
        renderMessages(rows, false);
    }
    await acknowledgePrivateDelivery(rows);
}

async function loadOlderPrivateMessages() {
    if (state.privateChatLoadingOlder || !state.privateChatHasMore || !state.privateChatOldestAt) return;
    state.privateChatLoadingOlder = true;
    await loadPrivateMessages({ before: state.privateChatOldestAt, prepend: true });
    state.privateChatLoadingOlder = false;
}

function handlePrivateChatScroll() {
    const container = document.getElementById("privateChatMessages");
    if (container && container.scrollTop < 45) loadOlderPrivateMessages();
}

function schedulePrivateChatBottomForInput(input) {
    const scroll = () => {
        const container = document.getElementById("privateChatMessages");
        if (container && document.activeElement === input && !document.getElementById("privateChatScreen")?.classList.contains("hidden")) container.scrollTop = container.scrollHeight;
    };
    requestAnimationFrame(() => {
        scroll();
        requestAnimationFrame(scroll);
    });
    [60, 120, 200, 320, 500, 750, 1000, 1400].forEach(delay => setTimeout(scroll, delay));
}

async function sendPrivateMessage(event) {
    event.preventDefault();
    const target = state.privateChatTarget;
    const sessionId = Number(state.privateChatSessionId) || 0;
    const input = document.getElementById("privateChatInput");
    const body = input.value.trim();
    if (!target || !body || !state.backendReady || state.privateChatSending) return;
    state.privateChatSending = true;

    const isEditing = Boolean(state.privateEditingMessage);
    const isReply = Boolean(state.privateReplyTarget);
    const optimisticId = `pending-${Date.now()}`;
    let optimisticBubble = null;
    if (!isEditing) {
        const optimistic = {
            id: optimisticId, sender_id: getPrivateAuthUserId(), receiver_id: target.id,
            body, message_type: "text", created_at: new Date().toISOString(),
            _pending: true
        };
        optimisticBubble = createPrivateMessageBubble(optimistic);
        optimisticBubble.classList.add("private-message-pending");
        const container = document.getElementById("privateChatMessages");
        container.append(optimisticBubble);
        container.scrollTop = container.scrollHeight;
    }

    input.value = "";
    input.style.height = "auto";
    let error = null;
    try {
        if (isEditing) {
            const result = await state.gameSupabase.rpc("edit_private_message", {
                p_message_id: Number(state.privateEditingMessage.id), p_body: body
            });
            error = result.error;
        } else if (isReply) {
            const result = await state.gameSupabase.rpc("send_private_message_reply", {
                p_body: body, p_receiver_id: target.isAdmin ? null : target.id,
                p_to_admin: Boolean(target.isAdmin), p_reply_to_id: Number(state.privateReplyTarget.id)
            });
            error = result.error;
        } else {
            const result = await state.gameSupabase.rpc("send_private_message", {
                p_body: body, p_receiver_id: target.isAdmin ? null : target.id,
                p_to_admin: Boolean(target.isAdmin)
            });
            error = result.error;
        }
    } catch (sendError) { error = sendError; }
    if ((Number(state.privateChatSessionId) || 0) !== sessionId || state.privateChatTarget !== target) return;
    state.privateChatSending = false;
    if (!error) stopNotifyingPrivateChatTyping();

    if (error) {
        if (optimisticBubble) {
            optimisticBubble.classList.remove("private-message-pending");
            optimisticBubble.classList.add("private-message-failed");
            const retry = el("button", "private-message-retry", "ارسال مجدد");
            retry.type = "button";
            retry.addEventListener("click", () => {
                input.value = body;
                optimisticBubble.remove();
                sendPrivateMessage(new Event("submit", { cancelable: true }));
            });
            optimisticBubble.append(retry);
        } else {
            input.value = body;
        }
        state.showDialog("ارسال پیام ناموفق", error.message || "پیام ارسال نشد. اتصال را بررسی کن و دوباره تلاش کن.");
        input.focus({ preventScroll: true });
        schedulePrivateChatBottomForInput(input);
        return;
    }

    clearPrivateChatAction();
    await loadPrivateMessages();
    input.focus({ preventScroll: true });
    const container = document.getElementById("privateChatMessages");
    if (container) {
        container.scrollTop = container.scrollHeight;
        requestAnimationFrame(() => { container.scrollTop = container.scrollHeight; });
        setTimeout(() => { container.scrollTop = container.scrollHeight; }, 120);
        setTimeout(() => { container.scrollTop = container.scrollHeight; }, 300);
    }
}

function privateTypingTopic(target) {
    const ids = [String(getPrivateAuthUserId()), target?.isAdmin ? "admin" : String(target?.id || "")].sort();
    return `private-chat-typing:${ids.join(":")}`;
}

function setupPrivateChatTyping(target) {
    stopPrivateChatTyping();
    if (!state.gameSupabase || target?.isAdmin) return;
    const status = el("span", "private-chat-typing", "در حال نوشتن...");
    status.id = "privateChatTyping";
    const nameWrap = document.querySelector(".private-chat-name-wrap");
    nameWrap?.append(status);
    state.privateChatTypingChannel = state.gameSupabase.channel(privateTypingTopic(target));
    state.privateChatTypingChannel
        .on("broadcast", { event: "typing" }, ({ payload }) => {
            if (payload?.userId === getPrivateAuthUserId()) return;
            const isTyping = Boolean(payload?.typing);
            status.classList.toggle("active", isTyping);
            document.getElementById("privateChatPresence")?.classList.toggle("typing-hidden", isTyping);
            clearTimeout(state.privateChatTypingHideTimer);
            if (isTyping) {
                state.privateChatTypingHideTimer = setTimeout(() => {
                    status.classList.remove("active");
                    document.getElementById("privateChatPresence")?.classList.remove("typing-hidden");
                }, 3000);
            }
        })
        .subscribe();
}

function notifyPrivateChatTyping() {
    const channel = state.privateChatTypingChannel;
    if (!channel) return;
    channel.send({ type: "broadcast", event: "typing", payload: { userId: getPrivateAuthUserId(), typing: true } });
    clearTimeout(state.privateChatTypingTimer);
    state.privateChatTypingTimer = setTimeout(stopNotifyingPrivateChatTyping, 1100);
}

function stopNotifyingPrivateChatTyping() {
    clearTimeout(state.privateChatTypingTimer);
    state.privateChatTypingTimer = null;
    const channel = state.privateChatTypingChannel;
    if (channel) channel.send({ type: "broadcast", event: "typing", payload: { userId: getPrivateAuthUserId(), typing: false } });
}

function stopPrivateChatTyping() {
    clearTimeout(state.privateChatTypingTimer);
    clearTimeout(state.privateChatTypingHideTimer);
    if (state.privateChatTypingChannel && state.gameSupabase) state.gameSupabase.removeChannel(state.privateChatTypingChannel);
    state.privateChatTypingChannel = null;
    document.getElementById("privateChatTyping")?.remove();
    document.getElementById("privateChatPresence")?.classList.remove("typing-hidden");
}

async function compressPrivateImage(file) {
    if (!file || !file.type.startsWith("image/")) throw new Error("فایل انتخاب‌شده تصویر نیست.");
    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch (error) {
        throw new Error("این قالب تصویر در دستگاه پشتیبانی نمی‌شود. تصویر را به JPG یا PNG تبدیل کن.");
    }

    let width = bitmap.width;
    let height = bitmap.height;
    const maxDimension = 1920;
    if (Math.max(width, height) > maxDimension) {
        const scale = maxDimension / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    let blob = null;
    for (const quality of [.86, .76, .66, .56, .46, .36]) {
        blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= 1024 * 1024) break;
    }
    if (!blob || blob.size > 1024 * 1024) {
        throw new Error("حجم تصویر پس از فشرده‌سازی هنوز بیشتر از ۱ مگابایت است.");
    }
    return blob;
}

async function handlePrivateImageSelection(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    const upload = { blob: null, sourceFile: file, cancelled: false, status: "preparing", messageId: null, path: null, previewUrl: null, bubble: null };
    state.privateImageUpload = upload;
    setPrivateComposeMediaBusy(true);

    try {
        upload.blob = await compressPrivateImage(file);
        if (upload.cancelled) {
            if (state.privateImageUpload === upload) state.privateImageUpload = null;
            return;
        }
        upload.previewUrl = URL.createObjectURL(upload.blob);
        createPrivateImageUploadBubble(upload);
        await runPrivateImageUpload(upload);
    } catch (error) {
        if (error?.name !== "AbortError" && !upload.cancelled) {
            console.error("PRIVATE IMAGE UPLOAD FAILED:", error);
            state.showDialog("آماده‌سازی عکس ناموفق بود", error?.message || "خطای نامشخص هنگام آماده‌سازی تصویر");
            removePrivateImageUploadBubble(upload);
            if (state.privateImageUpload === upload) state.privateImageUpload = null;
        }
    } finally {
        setPrivateComposeMediaBusy(false);
    }
}

function createPrivateImageUploadBubble(upload) {
    const container = document.getElementById("privateChatMessages");
    if (!container) return;
    const bubble = el("article", "private-message mine private-image-upload-bubble");
    const media = el("div", "private-image-upload-media");
    const image = el("img", "private-message-media-image");
    image.alt = "تصویر در حال ارسال";
    image.src = upload.previewUrl;
    image.draggable = false;
    const action = el("button", "private-image-upload-action");
    action.type = "button";
    action.setAttribute("aria-label", "لغو ارسال تصویر");
    action.innerHTML = '<span class="private-image-upload-glass"><span class="private-image-upload-ring"></span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-x preview-icon"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg></span>';
    action.addEventListener("click", () => {
        if (upload.status === "failed") {
            retryPrivateImageUpload(upload);
        } else {
            cancelPrivateImageUpload(upload);
        }
    });
    media.append(image, action);
    bubble.append(media);
    upload.bubble = bubble;
    container.append(bubble);
    container.scrollTop = container.scrollHeight;
}

function setPrivateImageUploadBubbleState(upload, status) {
    const action = upload.bubble?.querySelector(".private-image-upload-action");
    const glass = action?.querySelector(".private-image-upload-glass");
    if (!action || !glass) return;
    action.classList.toggle("failed", status === "failed");
    if (status === "failed") {
        action.setAttribute("aria-label", "تلاش مجدد برای ارسال تصویر");
        glass.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-arrow-down preview-icon"><circle cx="12" cy="12" r="10"/><path d="M12 8v8"/><path d="m8 12 4 4 4-4"/></svg>';
    } else {
        action.setAttribute("aria-label", "لغو ارسال تصویر");
        glass.innerHTML = '<span class="private-image-upload-ring"></span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-x preview-icon"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>';
    }
}

async function runPrivateImageUpload(upload) {
    if (upload.cancelled || !upload.blob) return;
    upload.status = "uploading";
    upload.messageId = null;
    upload.path = null;
    setPrivateImageUploadBubbleState(upload, "uploading");
    try {
        await uploadPrivateMedia(upload.blob, "image", "image/jpeg", "jpg", upload);
        if (upload.cancelled) return;
        upload.status = "completed";
        removePrivateImageUploadBubble(upload);
        if (state.privateImageUpload === upload) state.privateImageUpload = null;
    } catch (error) {
        if (error?.name === "AbortError" || upload.cancelled) {
            removePrivateImageUploadBubble(upload);
            if (state.privateImageUpload === upload) state.privateImageUpload = null;
            return;
        }
        console.error("PRIVATE IMAGE UPLOAD FAILED:", error);
        upload.status = "failed";
        setPrivateImageUploadBubbleState(upload, "failed");
        state.showDialog("ارسال عکس ناموفق بود", error?.message || "خطای نامشخص هنگام ارسال تصویر");
    }
}

async function retryPrivateImageUpload(upload) {
    if (!upload?.blob || upload.status !== "failed") return;
    upload.cancelled = false;
    state.privateImageUpload = upload;
    setPrivateComposeMediaBusy(true);
    try {
        await runPrivateImageUpload(upload);
    } finally {
        setPrivateComposeMediaBusy(false);
    }
}

function cancelPrivateImageUpload(upload) {
    if (!upload || upload.status === "completed") return;
    upload.cancelled = true;
    upload.status = "cancelled";
    removePrivateImageUploadBubble(upload);
    if (state.privateImageUpload === upload) state.privateImageUpload = null;
    setPrivateComposeMediaBusy(false);
}

function removePrivateImageUploadBubble(upload) {
    upload.bubble?.remove();
    upload.bubble = null;
    if (upload.previewUrl) URL.revokeObjectURL(upload.previewUrl);
    upload.previewUrl = null;
}

function setPrivateComposeMediaBusy(busy) {
    const ids = ["privateChatImageButton", "privateChatVoiceButton", "privateChatInput"];
    ids.forEach(id => {
        const control = document.getElementById(id);
        if (control) control.disabled = busy;
    });
    const send = document.querySelector("#privateChatCompose > button[type='submit']");
    if (send) send.disabled = busy;
}


async function uploadPrivateMedia(blob, messageType, mimeType, extension, uploadState = null) {
    const target = state.privateChatTarget;
    if (!state.backendReady || !state.gameSupabase) {
        throw new Error("اتصال Supabase آماده نیست. اتصال و تنظیمات پروژه را بررسی کن.");
    }
    if (!target || !getPrivateAuthUserId()) {
        throw new Error("چت مقصد یا حساب کاربری احراز هویت‌شده در دسترس نیست.");
    }

    const { data: authData, error: authError } = await state.gameSupabase.auth.getUser();
    const authenticatedUser = authData?.user;
    if (authError || !authenticatedUser?.id) {
        throw new Error(`اعتبارسنجی نشست Supabase ناموفق بود: ${authError?.message || "کاربر واردشده پیدا نشد."}`);
    }

    if (messageType === "image" && blob.size > 1024 * 1024) {
        throw new Error("حجم تصویر نباید بیشتر از ۱ مگابایت باشد.");
    }
    if (messageType === "audio" && blob.size > 5 * 1024 * 1024) {
        throw new Error("حجم پیام صوتی نباید بیشتر از ۵ مگابایت باشد.");
    }

    const receiverId = target.isAdmin ? null : target.id;
    const path = `${authenticatedUser.id}/${target.isAdmin ? ADMIN_ID : target.id}/${createPrivateMediaToken()}.${extension}`;
    const { data: messageId, error: createError } = await state.gameSupabase.rpc("send_private_media_message", {
        p_receiver_id: receiverId,
        p_to_admin: Boolean(target.isAdmin),
        p_message_type: messageType,
        p_media_type: mimeType,
        p_media_path: path,
        p_reply_to_id: state.privateReplyTarget ? Number(state.privateReplyTarget.id) : null
    });
    if (createError) throw new Error(`ثبت پیام در دیتابیس ناموفق بود: ${createError.message || createError}`);
    if (uploadState) {
        uploadState.messageId = messageId;
        uploadState.path = path;
    }

    if (uploadState?.cancelled) {
        await state.gameSupabase.rpc("fail_private_media_message", { p_message_id: messageId });
        throw new DOMException("ارسال تصویر لغو شد.", "AbortError");
    }

    const { error: uploadError } = await state.gameSupabase.storage
        .from(PRIVATE_MEDIA_BUCKET)
        .upload(path, blob, { contentType: mimeType, upsert: false });

    if (uploadError) {
        await state.gameSupabase.rpc("fail_private_media_message", { p_message_id: messageId });
        throw new Error(`بارگذاری فایل در Storage ناموفق بود: ${uploadError.message || uploadError}`);
    }

    if (uploadState?.cancelled) {
        await state.gameSupabase.rpc("fail_private_media_message", { p_message_id: messageId });
        await state.gameSupabase.storage.from(PRIVATE_MEDIA_BUCKET).remove([path]);
        throw new DOMException("ارسال تصویر لغو شد.", "AbortError");
    }

    if (uploadState) uploadState.status = "finalizing";

    const { data: completed, error: completeError } = await state.gameSupabase.rpc("complete_private_media_message", {
        p_message_id: messageId
    });
    if (completeError || !completed) {
        await state.gameSupabase.rpc("fail_private_media_message", { p_message_id: messageId });
        throw new Error(completeError?.message ? `ثبت نهایی فایل در دیتابیس ناموفق بود: ${completeError.message}` : "فایل بارگذاری شد اما دیتابیس آن را نهایی نکرد.");
    }

    if (state.privateReplyTarget) clearPrivateChatAction();
    await loadPrivateMessages();
}

function createPrivateMediaToken() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(value => value.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function getSupportedAudioMimeType() {
    if (!window.MediaRecorder) return "";
    const types = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
        "audio/webm",
        "audio/ogg"
    ];
    return types.find(type => MediaRecorder.isTypeSupported?.(type)) || "";
}

function formatPrivateRecordingTime(seconds) {
    const safeSeconds = Math.max(0, Math.min(60, Math.floor(seconds)));
    return `00:${String(safeSeconds).padStart(2, "0")}`;
}

function updatePrivateRecordingTimer() {
    const timer = document.getElementById("privateRecordingTimer");
    if (!timer || !state.privateAudioStartedAt) return;
    const elapsed = Math.min(60, Math.floor((Date.now() - state.privateAudioStartedAt) / 1000));
    timer.textContent = formatPrivateRecordingTime(elapsed);
}

function showPrivateRecordingPanel(mode) {
    const compose = document.getElementById("privateChatCompose");
    const panel = document.getElementById("privateChatRecordingPanel");
    if (!compose || !panel) return;
    compose.classList.add("voice-mode");
    panel.classList.add("active");
    panel.replaceChildren();
    if (mode === "recording") {
        const status = el("span", "private-recording-status", "در حال ضبط");
        const timer = el("time", "private-recording-timer", "00:00");
        timer.id = "privateRecordingTimer";
        timer.dateTime = "PT0S";
        const visualizer = el("span", "private-recording-visualizer");
        for (let i = 0; i < 7; i++) visualizer.append(el("i"));
        const stop = el("button", "private-recording-stop");
        stop.type = "button";
        stop.setAttribute("aria-label", "توقف ضبط");
        stop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
        stop.addEventListener("click", stopPrivateRecording);
        panel.append(timer, visualizer, status, stop);
        updatePrivateRecordingTimer();
        clearInterval(state.privateAudioTimer);
        state.privateAudioTimer = setInterval(updatePrivateRecordingTimer, 200);
        return;
    }

    const player = el("div", "private-recording-player");
    const preview = document.createElement("audio");
    preview.className = "private-recording-preview";
    preview.preload = "metadata";
    preview.src = state.privateAudioPreviewUrl;

    const play = el("button", "private-recording-play");
    play.type = "button";
    play.setAttribute("aria-label", "پخش ویس");
    const playIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-play preview-icon"><path d="M9 9.003a1 1 0 0 1 1.517-.859l4.997 2.997a1 1 0 0 1 0 1.718l-4.997 2.997A1 1 0 0 1 9 14.996z"/><circle cx="12" cy="12" r="10"/></svg>';
    const pauseIcon = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-pause preview-icon"><circle cx="12" cy="12" r="10"/><line x1="10" x2="10" y1="15" y2="9"/><line x1="14" x2="14" y1="15" y2="9"/></svg>';
    play.innerHTML = playIcon;
    play.addEventListener("click", async () => {
        if (preview.paused) {
            try {
                await preview.play();
            } catch (error) {
                state.showDialog("پخش ویس ناموفق", "امکان پخش پیش‌نمایش صدا وجود ندارد.");
            }
        } else {
            preview.pause();
        }
    });
    preview.addEventListener("play", () => {
        play.innerHTML = pauseIcon;
        play.setAttribute("aria-label", "توقف پخش");
    });
    preview.addEventListener("pause", () => {
        play.innerHTML = playIcon;
        play.setAttribute("aria-label", "پخش ویس");
        setPreviewProgress(0);
    });
    preview.addEventListener("ended", () => {
        play.innerHTML = playIcon;
        play.setAttribute("aria-label", "پخش ویس");
        setPreviewProgress(0);
    });

    const progress = el("input", "private-recording-progress");
    progress.type = "range";
    progress.min = "0";
    progress.max = "1000";
    progress.value = "0";
    const setPreviewProgress = value => {
        const normalized = Math.max(0, Math.min(1000, Number(value) || 0));
        progress.value = String(normalized);
        progress.style.setProperty("--voice-progress", `${normalized / 10}%`);
    };
    setPreviewProgress(0);
    progress.setAttribute("aria-label", "موقعیت پخش ویس");
    // Normalize MediaRecorder timestamps, but never let metadata/timeupdate
    // events move the thumb while the preview is idle. Some browsers report a
    // small encoder offset immediately after creating the audio Blob.
    let previewStartTime = 0;
    const resetPreviewToStart = () => {
        if (!preview.paused) return;
        previewStartTime = preview.seekable?.length ? preview.seekable.start(0) : 0;
        try { preview.currentTime = previewStartTime; } catch {}
        setPreviewProgress(0);
    };
    setPreviewProgress(0);
    progress.defaultValue = "0";
    preview.addEventListener("loadedmetadata", resetPreviewToStart);
    preview.addEventListener("loadeddata", resetPreviewToStart);
    preview.addEventListener("durationchange", resetPreviewToStart);
    preview.addEventListener("canplay", resetPreviewToStart);
    preview.addEventListener("timeupdate", () => {
        if (preview.paused) {
            setPreviewProgress(0);
            return;
        }
        const playableDuration = preview.duration - previewStartTime;
        if (Number.isFinite(playableDuration) && playableDuration > 0) {
            const elapsed = Math.max(0, preview.currentTime - previewStartTime);
            setPreviewProgress(Math.min(1000, Math.round(elapsed / playableDuration * 1000)));
        }
    });
    progress.addEventListener("input", () => {
        setPreviewProgress(progress.value);
        const playableDuration = preview.duration - previewStartTime;
        if (Number.isFinite(playableDuration) && playableDuration > 0) {
            preview.currentTime = previewStartTime + Number(progress.value) / 1000 * playableDuration;
        }
    });

    const speedWrap = el("div", "private-recording-speed-wrap");
    const speedButton = el("button", "private-recording-menu");
    speedButton.type = "button";
    speedButton.setAttribute("aria-label", "تنظیم سرعت پخش");
    speedButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/></svg>';
    const speedMenu = el("div", "private-recording-speed-menu");
    speedMenu.hidden = true;
    [1, 1.5, 2].forEach(value => {
        const option = el("button", "private-recording-speed-option", `${value}x`);
        option.type = "button";
        option.setAttribute("aria-pressed", value === 1 ? "true" : "false");
        if (value === 1) option.classList.add("is-selected");
        option.addEventListener("click", () => {
            preview.playbackRate = value;
            speedButton.setAttribute("data-speed", `${value}x`);
            speedMenu.querySelectorAll(".private-recording-speed-option").forEach(item => {
                const selected = item === option;
                item.classList.toggle("is-selected", selected);
                item.setAttribute("aria-pressed", selected ? "true" : "false");
            });
            speedMenu.hidden = true;
        });
        speedMenu.append(option);
    });
    speedButton.addEventListener("click", event => {
        event.stopPropagation();
        speedMenu.hidden = !speedMenu.hidden;
    });
    speedWrap.append(speedButton, speedMenu);

    player.append(preview, play, progress, speedWrap);

    const cancel = el("button", "private-recording-cancel");
    cancel.type = "button";
    cancel.setAttribute("aria-label", "حذف ویس");
    cancel.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    cancel.addEventListener("click", cancelPrivateRecording);

    const send = el("button", "private-recording-send");
    send.type = "button";
    send.setAttribute("aria-label", "ارسال ویس");
    send.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z"/><path d="M20.7 3.3 9.34 14.66"/></svg>';
    send.addEventListener("click", sendPrivateAudioPreview);
    panel.append(player, cancel, send);
}

function clearPrivateRecordingPreview() {
    if (state.privateAudioPreviewUrl) URL.revokeObjectURL(state.privateAudioPreviewUrl);
    state.privateAudioPreviewUrl = null;
    state.privateAudioPreviewBlob = null;
    document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
    const panel = document.getElementById("privateChatRecordingPanel");
    if (panel) {
        panel.classList.remove("active");
        panel.replaceChildren();
    }
}

async function sendPrivateAudioPreview() {
    const blob = state.privateAudioPreviewBlob;
    if (!blob) return;
    const mimeType = (blob.type || "audio/webm").split(";")[0].toLowerCase();
    const extension = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "m4a" : mimeType.includes("mpeg") ? "mp3" : mimeType.includes("3gpp") ? "3gp" : "webm";
    setPrivateComposeMediaBusy(true);
    try {
        await uploadPrivateMedia(blob, "audio", mimeType, extension);
        clearPrivateRecordingPreview();
    } catch (error) {
        console.error("PRIVATE AUDIO UPLOAD FAILED:", error);
        state.showDialog("ارسال ویس ناموفق بود", error?.message || "خطای نامشخص هنگام ارسال ویس");
    } finally {
        setPrivateComposeMediaBusy(false);
    }
}

async function togglePrivateRecording() {
    if (state.privateAudioRecorder?.state === "recording") {
        stopPrivateRecording();
        return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        state.showDialog(
            "ضبط ویس امکان‌پذیر نیست",
            "برای ضبط ویس، صفحه باید در مرورگر و از طریق HTTPS باز شده باشد و مرورگر از ضبط صدا پشتیبانی کند."
        );
        return;
    }

    try {
        // The browser requests microphone access only after the user taps the voice button.
        // No permission is requested on page load or when opening a private conversation.
        state.privateAudioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeType = getSupportedAudioMimeType();
        state.privateAudioRecorder = mimeType
            ? new MediaRecorder(state.privateAudioStream, { mimeType })
            : new MediaRecorder(state.privateAudioStream);
        state.privateAudioChunks = [];
        state.privateAudioCancelled = false;
        state.privateAudioStartedAt = Date.now();
        state.privateAudioRecorder.addEventListener("dataavailable", event => {
            if (event.data?.size) state.privateAudioChunks.push(event.data);
        });
        state.privateAudioRecorder.addEventListener("stop", finishPrivateRecording, { once: true });
        state.privateAudioRecorder.start();
        clearPrivateRecordingPreview();
        showPrivateRecordingPanel("recording");

        document.getElementById("privateChatInput").disabled = true;
        document.getElementById("privateChatVoiceButton").disabled = false;
        document.getElementById("privateChatImageButton").disabled = true;

        state.privateAudioMaxTimer = setTimeout(stopPrivateRecording, 60000);
    } catch (error) {
        stopPrivateAudioTracks();
        state.privateAudioRecorder = null;
        state.privateAudioChunks = [];
        console.error("PRIVATE AUDIO RECORDING FAILED:", error);
        const permissionDenied = error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError";
        const permissionBlocked = error?.name === "SecurityError";
        state.showDialog(
            "دسترسی به میکروفون ناموفق بود",
            permissionDenied
                ? "درخواست دسترسی میکروفون را در پنجره مرورگر تأیید کنید. اگر قبلاً آن را مسدود کرده‌اید، مجوز میکروفون این سایت را از تنظیمات خود مرورگر روی Allow قرار دهید و دوباره تلاش کنید."
                : permissionBlocked
                    ? "مرورگر اجازه دسترسی به میکروفون این صفحه را نمی‌دهد. صفحه را مستقیماً در مرورگر و با HTTPS باز کنید."
                    : (error?.message || "امکان شروع ضبط صدا وجود ندارد. اتصال میکروفون را بررسی کنید و دوباره تلاش کنید.")
        );
    }
}


function stopPrivateRecording() {
    updatePrivateRecordingTimer();
    clearInterval(state.privateAudioTimer);
    clearTimeout(state.privateAudioMaxTimer);
    state.privateAudioTimer = null;
    state.privateAudioMaxTimer = null;
    if (state.privateAudioRecorder?.state === "recording") state.privateAudioRecorder.stop();
}

function stopPrivateAudioTracks() {
    state.privateAudioStream?.getTracks().forEach(track => track.stop());
    state.privateAudioStream = null;
}

async function finishPrivateRecording() {
    stopPrivateAudioTracks();
    if (state.privateAudioCancelled) {
        state.privateAudioCancelled = false;
        state.privateAudioRecorder = null;
        state.privateAudioChunks = [];
        return;
    }

    const recorder = state.privateAudioRecorder;
    const mimeType = recorder?.mimeType || state.privateAudioChunks[0]?.type || "audio/webm";
    const blob = new Blob(state.privateAudioChunks, { type: mimeType });
    state.privateAudioRecorder = null;
    state.privateAudioChunks = [];

    if (!blob.size) {
        setPrivateComposeMediaBusy(false);
        state.showDialog(
            "ضبط ویس ناموفق بود",
            "فایل صوتی خالی است. دوباره ضبط کنید."
        );
        return;
    }
    if (blob.size > 5 * 1024 * 1024) {
        setPrivateComposeMediaBusy(false);
        state.showDialog(
            "حجم ویس بیش از حد مجاز است",
            "حداکثر حجم پیام صوتی ۵ مگابایت است."
        );
        return;
    }

    state.privateAudioPreviewBlob = blob;
    state.privateAudioPreviewUrl = URL.createObjectURL(blob);
    showPrivateRecordingPanel("preview");
    const input = document.getElementById("privateChatInput");
    if (input) input.disabled = false;
    const imageButton = document.getElementById("privateChatImageButton");
    if (imageButton) imageButton.disabled = false;
}

function cancelPrivateRecording() {
    state.privateAudioCancelled = true;
    clearInterval(state.privateAudioTimer);
    state.privateAudioTimer = null;
    clearPrivateRecordingPreview();
    clearInterval(state.privateAudioTimer);
    clearTimeout(state.privateAudioMaxTimer);
    state.privateAudioTimer = null;
    state.privateAudioMaxTimer = null;
    if (state.privateAudioRecorder) {
        state.privateAudioRecorder.onstop = null;
        if (state.privateAudioRecorder.state !== "inactive") state.privateAudioRecorder.stop();
    }
    state.privateAudioRecorder = null;
    state.privateAudioChunks = [];
    stopPrivateAudioTracks();
    const input = document.getElementById("privateChatInput");
    if (input) input.disabled = false;
    const voice = document.getElementById("privateChatVoiceButton");
    const imageButton = document.getElementById("privateChatImageButton");
    if (voice) voice.disabled = false;
    if (imageButton) imageButton.disabled = false;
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

    if (!friend.isAdmin && Number(friend.unread_count) > 0) {
        identity.append(el("span", "private-chat-unread", String(friend.unread_count)));
    }

    if (friend.isAdmin) {
        identity.append(verifiedBadge());
        const adminUnreadCount = Math.max(0, Number(state.privateAdminUnreadCount) || 0);
        if (adminUnreadCount > 0) identity.append(el("span", "private-chat-message-count", String(adminUnreadCount)));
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
        const presence = createPresenceElement(Boolean(friend.is_online));
        actions.append(presence);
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

function createPresenceElement(isOnline) {
    const element = el("span", "friend-presence");
    element.append(el("i", "friend-presence-dot"), el("span", "", isOnline ? "آنلاین" : "آفلاین"));
    setPresenceElement(element, isOnline);
    return element;
}

function setPresenceElement(element, isOnline) {
    if (!element) return;
    element.classList.toggle("online", isOnline);
    element.classList.toggle("offline", !isOnline);
    const label = element.querySelector("span:last-child");
    if (label) label.textContent = isOnline ? "آنلاین" : "آفلاین";
}

async function refreshFriendPresence() {
    if (!state.backendReady || !state.gameSupabase || !getPrivateAuthUserId()) return;

    if (getPrivateAuthUserId() !== ADMIN_ID) {
        const { error: heartbeatError } = await state.gameSupabase.rpc("set_my_presence");
        if (heartbeatError) {
            console.error("PRESENCE HEARTBEAT ERROR:", heartbeatError);
            return;
        }
    }

    const { data, error } = await state.gameSupabase.rpc("get_friend_presence");
    if (error) {
        console.error("FRIEND PRESENCE ERROR:", error);
        return;
    }

    const presenceById = new Map((data || []).map(item => [item.friend_id, Boolean(item.is_online)]));
    state.friendList = state.friendList.map(friend => ({
        ...friend,
        is_online: presenceById.get(friend.id || friend.user_id) || false
    }));

    if (state.privateChatTarget && !state.privateChatTarget.isAdmin) {
        state.privateChatTarget.is_online = presenceById.get(state.privateChatTarget.id) || false;
        setPresenceElement(document.getElementById("privateChatPresence"), state.privateChatTarget.is_online);
    }

    if (state.renderFriends) state.renderFriends();
}

function startFriendPresenceUpdates() {
    if (state.friendPresencePoll) return;

    const update = () => {
        if (document.visibilityState === "visible") refreshFriendPresence();
    };

    state.friendPresenceVisibilityHandler = update;
    document.addEventListener("visibilitychange", update);
    update();
    state.friendPresencePoll = setInterval(update, 10000);
}

async function refreshPrivateUnreadCounts(render = true) {
    if (!state.backendReady || !state.gameSupabase) return;
    const { data, error } = await state.gameSupabase.rpc("get_private_unread_counts");
    if (error) {
        console.error("PRIVATE UNREAD COUNT ERROR:", error);
        return;
    }
    const counts = new Map((data || []).map(row => [row.friend_id, Number(row.unread_count || 0)]));
    state.privateAdminUnreadCount = counts.get(ADMIN_ID) || 0;
    if (state.privateChatTarget?.isAdmin) updateAdminUnreadBadgeCount(state.privateAdminUnreadCount);
    state.friendList = state.friendList.map(friend => ({
        ...friend,
        unread_count: counts.get(friend.id || friend.user_id) || 0
    }));
    if (render && state.renderFriends) state.renderFriends();
}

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
    startFriendPresenceUpdates();
    await refreshPrivateUnreadCounts(false);
    await refreshFriendPresence();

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
        "با وارد کردن نام کاربری دوستتون، درخواست دوستی برای اون ارسال میشه. بعد از اینکه درخواست شما رو قبول کنه، می‌تونید بهش پیام خصوصی بدید.\nدقت کنید نام کاربری رو دقیق و درست وارد کنید."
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
    state.privateChatSending = false;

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
    if (state.privateChatTarget) closePrivateChat();
    state.stopDotsTimer?.();
    clearInterval(state.friendUnreadPoll);
    state.friendUnreadPoll = setInterval(() => refreshPrivateUnreadCounts(true), 10000);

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

    state.showLoading?.();
    try {
        await state.refreshFriends();
    } finally {
        state.hideLoading?.();
    }
};

document.getElementById("friendsAddButton").addEventListener(
    "click",
    addFriend
);

friendsStyle.textContent += `
.private-chat-name-wrap{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-width:0}
.private-chat-name-line{display:flex;align-items:center;gap:4px;min-width:0}
.private-chat-presence{display:inline-flex;align-items:center;gap:5px;color:#111;font-size:11px;font-weight:700;line-height:1.2}
`;
