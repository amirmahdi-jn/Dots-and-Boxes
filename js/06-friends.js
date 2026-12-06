import { state } from "../state.js";

const ADMIN_NAME = "ADMIN";
const ADMIN_AVATAR = "icons/admin-profile.png";
const ADMIN_ID = "0fe9035b-8cfb-47ad-8af5-8ae2ed106120";
const PRIVATE_MEDIA_BUCKET = "private-chat-media";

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
.friend-row-actions{display:flex;align-items:center;justify-content:flex-start;gap:6px;direction:rtl;text-align:right}
.friend-row-actions .friend-presence{direction:rtl;flex-direction:row;justify-content:flex-start;text-align:right}
.friend-presence{display:inline-flex;align-items:center;gap:5px;color:#111;font-size:12px;font-weight:700;white-space:nowrap}
.friend-presence-dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex:0 0 7px}
.friend-presence.online .friend-presence-dot{background:#20b34b}
.friend-presence.offline .friend-presence-dot{background:#e53935}
.private-chat-presence{font-size:11px}
.private-chat-presence .friend-presence-dot{width:6px;height:6px;flex-basis:6px}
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
.private-message.theirs{align-self:flex-end;background:#fff2b8}
.private-message-body{white-space:pre-wrap;line-height:1.65}
.private-message-time{display:block;margin-top:3px;text-align:left;font-size:10px;color:#65716a}
.private-chat-compose{position:relative;display:flex;flex-direction:row;direction:ltr;gap:7px;padding:10px;background:#101010}
.private-chat-compose input{flex:1;min-width:0;border:0;border-radius:22px;padding:11px 15px;background:#fff;color:#111;outline:none}
.private-chat-compose button{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;border:0;border-radius:50%;background:#159bd0;color:#fff;padding:0}
.private-chat-compose .private-chat-media-button{background:#626262}
.private-chat-compose .private-chat-media-button:disabled{opacity:.45}
.private-chat-compose input{direction:rtl}
.private-chat-file-input{display:none!important}
.private-chat-recording,.private-chat-audio-preview{display:none;align-items:center;gap:8px;color:#fff;font-size:12px;min-width:0;flex:1}
.private-chat-recording.active,.private-chat-audio-preview.active{display:flex}
.private-chat-compose.voice-mode > #privateChatVoiceButton,.private-chat-compose.voice-mode > #privateChatImageButton,.private-chat-compose.voice-mode > #privateChatInput,.private-chat-compose.voice-mode > button[type="submit"]{display:none!important}
.private-image-upload-status{position:absolute;z-index:5;left:50%;top:50%;transform:translate(-50%,-50%);width:42px;height:42px;display:grid;place-items:center;border:0;border-radius:50%;background:#159bd0;color:#fff;padding:0}
.private-image-upload-status.hidden{display:none!important}
.private-image-upload-ring{position:absolute;inset:2px;border:3px solid #ffffff55;border-top-color:#fff;border-radius:50%;animation:private-image-upload-spin .8s linear infinite}
.private-image-upload-icon{position:relative;z-index:1;font-size:23px;line-height:1;font-weight:700}
.private-image-upload-status.failed{background:#d68a20}
.private-image-upload-status.failed .private-image-upload-ring{display:none}
@keyframes private-image-upload-spin{to{transform:rotate(360deg)}}
.private-chat-recording span{white-space:nowrap}
.private-chat-recording button,.private-chat-audio-preview button{width:36px;height:36px;flex:0 0 36px;background:#555}
.private-chat-audio-preview audio{display:none}
.private-chat-image-preview{width:44px;height:44px;object-fit:cover;border-radius:7px}
.private-chat-audio-preview .preview-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.private-message-meta{display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;justify-content:flex-end;gap:5px;margin-top:3px;direction:ltr;white-space:nowrap;min-width:max-content}
.private-message-meta>*{flex:0 0 auto;white-space:nowrap}
.private-message-time{margin:0}
.private-message-receipt{font-size:11px;line-height:1;color:#87918b;letter-spacing:-3px;padding-right:2px}
.private-message-receipt.read{color:#1688e8}
.private-message-media-image{display:block;max-width:min(65vw,280px);max-height:320px;border-radius:9px;object-fit:contain;cursor:zoom-in}
.private-message-audio{display:flex;align-items:center;gap:8px;min-width:180px;max-width:260px;direction:ltr}
.private-message-audio button{border:0;border-radius:50%;width:32px;height:32px;background:#555;color:#fff;flex:0 0 32px}
.private-message-audio input[type=range]{width:100%;min-width:45px}
.private-message-audio select{max-width:58px;border:0;border-radius:8px;background:#eee;color:#222;font-size:11px}
.private-message-deleted{color:#777;font-style:italic}
.private-chat-unread{display:inline-flex;min-width:18px;height:18px;align-items:center;justify-content:center;padding:0 5px;border-radius:20px;background:#e33b4d;color:#fff;font-size:11px;font-weight:800;margin-inline-start:6px}
.private-image-viewer{position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:#000f;overflow:hidden;touch-action:none}
.private-image-viewer.hidden{display:none}
.private-image-viewer img{max-width:100%;max-height:100%;object-fit:contain;transform-origin:center;user-select:none;-webkit-user-drag:none}
.private-image-viewer button{position:absolute;top:16px;right:16px;width:42px;height:42px;border:0;border-radius:50%;background:#ffffff30;color:#fff;font-size:28px}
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
state.privateChatMessages = new Map();
state.privateChatHasMore = false;
state.privateChatLoadingOlder = false;
state.privateChatObserver = null;
state.privateAudioRecorder = null;
state.privateAudioStream = null;
state.privateAudioChunks = [];
state.privateAudioCancelled = false;
state.privateAudioPreview = null;
state.privateImagePreview = null;
state.privateImagePreviewUrl = null;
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

    const imageUploadStatus = el("button", "private-image-upload-status hidden");
    imageUploadStatus.id = "privateChatImageUploadStatus";
    imageUploadStatus.type = "button";
    imageUploadStatus.setAttribute("aria-label", "لغو ارسال تصویر");
    imageUploadStatus.innerHTML = '<span class="private-image-upload-ring"></span><span class="private-image-upload-icon">×</span>';
    imageUploadStatus.addEventListener("click", handlePrivateImageUploadStatusClick);

    const imagePreview = el("div", "private-chat-audio-preview");
    imagePreview.id = "privateChatImagePreview";
    const imagePreviewElement = el("img", "private-chat-image-preview");
    imagePreviewElement.id = "privateChatImagePreviewElement";
    const imagePreviewCancel = el("button", "private-chat-media-button", "×");
    imagePreviewCancel.type = "button";
    imagePreviewCancel.setAttribute("aria-label", "لغو تصویر");
    imagePreviewCancel.addEventListener("click", cancelPrivateImagePreview);
    const imagePreviewSend = el("button", "", "ارسال");
    imagePreviewSend.type = "button";
    imagePreviewSend.addEventListener("click", sendPrivateImagePreview);
    imagePreview.append(imagePreviewElement, imagePreviewCancel, imagePreviewSend);

    const recording = el("div", "private-chat-recording");
    recording.id = "privateChatRecording";
    const recordingText = el("span", "", "در حال ضبط 00:00");
    recordingText.id = "privateChatRecordingText";
    const stopRecording = el("button", "private-chat-media-button");
    stopRecording.type = "button";
    stopRecording.setAttribute("aria-label", "پایان ضبط");
    stopRecording.textContent = "■";
    stopRecording.addEventListener("click", stopPrivateRecording);
    const cancelRecording = el("button", "private-chat-media-button");
    cancelRecording.type = "button";
    cancelRecording.setAttribute("aria-label", "لغو ضبط");
    cancelRecording.textContent = "×";
    cancelRecording.addEventListener("click", cancelPrivateRecording);
    recording.append(recordingText, stopRecording, cancelRecording);

    const preview = el("div", "private-chat-audio-preview");
    preview.id = "privateChatAudioPreview";
    const previewAudio = el("audio", "");
    previewAudio.id = "privateChatPreviewAudio";
    const previewPlay = el("button", "private-chat-media-button");
    previewPlay.type = "button";
    previewPlay.textContent = "▶";
    previewPlay.setAttribute("aria-label", "پخش پیش‌نمایش صدا");
    previewPlay.addEventListener("click", togglePrivateAudioPreview);
    const previewName = el("span", "preview-name", "پیش‌نمایش پیام صوتی");
    const previewCancel = el("button", "private-chat-media-button");
    previewCancel.type = "button";
    previewCancel.textContent = "×";
    previewCancel.setAttribute("aria-label", "لغو پیام صوتی");
    previewCancel.addEventListener("click", cancelPrivateAudioPreview);
    const previewSend = el("button", "");
    previewSend.type = "button";
    previewSend.textContent = "ارسال";
    previewSend.addEventListener("click", sendPrivateAudioPreview);
    preview.append(previewAudio, previewPlay, previewName, previewCancel, previewSend);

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

    compose.append(voice, imageButton, imageInput, imageUploadStatus, imagePreview, recording, preview, input, send);
    compose.addEventListener("submit", sendPrivateMessage);

    messages.addEventListener("scroll", handlePrivateChatScroll);
    messages.append(date);
    screen.append(header, messages, compose);
    document.querySelector(".app-shell").append(screen);
}

function showPrivateChat(target) {
    ensurePrivateChat();
    clearInterval(state.friendUnreadPoll);
    state.friendUnreadPoll = null;

    state.privateChatTarget = target;
    state.privateChatObserver?.disconnect();
    state.privateChatObserver = null;
    state.privateChatMessages = new Map();
    state.privateChatHasMore = false;
    state.privateChatLoadingOlder = false;
    document.getElementById("privateChatMessages").replaceChildren(document.getElementById("privateChatDate"));

    document.getElementById("sectionScreen").classList.add("hidden");
    document.getElementById("privateChatScreen").classList.remove("hidden");

    document.getElementById("privateChatAvatar").src =
        target.isAdmin ? ADMIN_AVATAR : (target.avatar_url || "icons/profile.png");

    document.getElementById("privateChatName").textContent =
        target.isAdmin ? ADMIN_NAME : target.username;

    document.getElementById("privateChatBadge").replaceChildren();
    const presence = document.getElementById("privateChatPresence");
    presence.classList.toggle("hidden", Boolean(target.isAdmin));
    setPresenceElement(presence, Boolean(target.is_online));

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

    loadPrivateMessages({ reset: true });

    clearInterval(state.privateChatPoll);
    state.privateChatPoll = setInterval(loadPrivateMessages, 5000);

    document.getElementById("privateChatInput").focus();
}

function closePrivateChat() {
    document.getElementById("privateImageViewer")?.classList.add("hidden");
    cancelPrivateRecording();
    cancelPrivateAudioPreview();
    cancelPrivateImagePreview();
    clearInterval(state.privateChatPoll);
    state.privateChatPoll = null;
    state.privateChatTarget = null;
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

function privateMessageReceipt(message) {
    if (message.sender_id !== state.currentProfile?.id) return null;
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

async function getPrivateMediaUrl(path) {
    if (!path || !state.gameSupabase) return null;
    const { data, error } = await state.gameSupabase.storage
        .from(PRIVATE_MEDIA_BUCKET)
        .createSignedUrl(path, 3600);
    if (error) {
        console.error("PRIVATE MEDIA URL ERROR:", error);
        return null;
    }
    return data?.signedUrl || null;
}

function openPrivateImageViewer(url) {
    let viewer = document.getElementById("privateImageViewer");
    if (!viewer) {
        viewer = el("div", "private-image-viewer");
        viewer.id = "privateImageViewer";
        const image = el("img", "");
        image.id = "privateImageViewerImage";
        image.addEventListener("contextmenu", event => event.preventDefault());
        image.draggable = false;
        const close = el("button", "", "×");
        close.type = "button";
        close.setAttribute("aria-label", "بستن تصویر");
        close.addEventListener("click", () => viewer.classList.add("hidden"));
        viewer.addEventListener("click", event => {
            if (event.target === viewer) viewer.classList.add("hidden");
        });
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
    const play = el("button", "", "▶");
    play.type = "button";
    play.setAttribute("aria-label", "پخش پیام صوتی");
    const progress = el("input", "");
    progress.type = "range";
    progress.min = "0";
    progress.max = "1000";
    progress.value = "0";
    progress.setAttribute("aria-label", "موقعیت پخش صدا");
    const speed = el("select", "");
    [1, 1.5, 2].forEach(value => {
        const option = el("option", "", `${value}x`);
        option.value = String(value);
        speed.append(option);
    });
    speed.value = "1";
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
    audio.addEventListener("play", () => play.textContent = "Ⅱ");
    audio.addEventListener("pause", () => play.textContent = "▶");
    audio.addEventListener("ended", () => {
        play.textContent = "▶";
        progress.value = "0";
    });
    audio.addEventListener("timeupdate", () => {
        if (audio.duration) progress.value = String(Math.round(audio.currentTime / audio.duration * 1000));
    });
    progress.addEventListener("input", () => {
        if (audio.duration) audio.currentTime = Number(progress.value) / 1000 * audio.duration;
    });
    speed.addEventListener("change", () => audio.playbackRate = Number(speed.value));
    wrapper.append(audio, play, progress, speed);
    return wrapper;
}

function updatePrivateMessageBubble(message) {
    const container = document.getElementById("privateChatMessages");
    const bubble = container.querySelector(`[data-message-id="${message.id}"]`);
    if (!bubble) return;
    if (message.deleted_at && !bubble.querySelector(".private-message-deleted")) {
        bubble.replaceWith(createPrivateMessageBubble(message));
        return;
    }
    const receipt = bubble.querySelector(".private-message-receipt");
    const nextReceipt = privateMessageReceipt(message);
    if (receipt && nextReceipt) {
        receipt.className = nextReceipt.className;
        receipt.textContent = nextReceipt.textContent;
        receipt.setAttribute("aria-label", nextReceipt.getAttribute("aria-label"));
    }
}

function observePrivateIncomingMessage(message, bubble) {
    if (message.sender_id === state.currentProfile?.id || message.read_at || !("IntersectionObserver" in window)) return;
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

function createPrivateMessageBubble(message) {
    const mine = message.sender_id === state.currentProfile?.id;
    const bubble = el("article", `private-message ${mine ? "mine" : "theirs"}`);
    bubble.dataset.messageId = String(message.id);

    if (message.deleted_at) {
        const deleted = el("div", "private-message-deleted", "این پیام حذف شد");
        const kind = message.message_type === "image" ? "پیام تصویری" : message.message_type === "audio" ? "پیام صوتی" : "پیام متنی";
        const type = el("small", "private-message-deleted", kind);
        bubble.append(deleted, type);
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
            image.addEventListener("click", () => openPrivateImageViewer(url));
            image.addEventListener("contextmenu", event => event.preventDefault());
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

    const meta = el("div", "private-message-meta");
    const time = el("time", "private-message-time", privateMessageTime(message.created_at));
    time.dateTime = message.created_at;
    meta.append(time);
    const receipt = privateMessageReceipt(message);
    if (receipt) meta.append(receipt);
    bubble.append(meta);

    observePrivateIncomingMessage(message, bubble);
    return bubble;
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
            state.privateChatMessages.set(id, message);
            fresh.push(message);
        }
    });

    const fragment = document.createDocumentFragment();
    fresh.forEach(message => fragment.append(createPrivateMessageBubble(message)));

    if (prepend && fresh.length) {
        const firstMessage = container.querySelector(".private-message");
        container.insertBefore(fragment, firstMessage || date.nextSibling);
        container.scrollTop = oldTop + (container.scrollHeight - oldHeight);
    } else if (fresh.length) {
        container.append(fragment);
        if (atBottom) container.scrollTop = container.scrollHeight;
    }

    if (!date.isConnected) container.prepend(date);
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
        .filter(message => message.sender_id !== state.currentProfile?.id && !message.delivered_at)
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

async function loadPrivateMessages(options = {}) {
    const target = state.privateChatTarget;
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

    if (state.privateChatTarget !== target) return;
    const rows = data || [];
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

    const upload = { blob: null, sourceFile: file, cancelled: false, status: "uploading", messageId: null, path: null };
    state.privateImageUpload = upload;
    setPrivateImageUploadStatus("uploading");
    setPrivateComposeMediaBusy(true);

    try {
        upload.blob = await compressPrivateImage(file);
        if (upload.cancelled) return;
        await uploadPrivateMedia(upload.blob, "image", "image/jpeg", "jpg", upload);
        if (state.privateImageUpload === upload) {
            state.privateImageUpload = null;
            setPrivateImageUploadStatus("hidden");
        }
    } catch (error) {
        if (upload.cancelled) {
            if (state.privateImageUpload === upload) {
                state.privateImageUpload = null;
                setPrivateImageUploadStatus("hidden");
            }
        } else if (upload.blob || upload.sourceFile) {
            upload.status = "failed";
            upload.error = error?.message || "ارسال تصویر ناموفق بود.";
            setPrivateImageUploadStatus("failed", upload.error);
        } else {
            if (state.privateImageUpload === upload) state.privateImageUpload = null;
            setPrivateImageUploadStatus("hidden");
            state.showDialog("آماده‌سازی تصویر ناموفق", error.message || "تصویر آماده ارسال نشد.");
        }
    } finally {
        if (state.privateImageUpload !== upload || upload.status !== "uploading") {
            setPrivateComposeMediaBusy(false);
        }
    }
}

function setPrivateImageUploadStatus(status, message = "") {
    const button = document.getElementById("privateChatImageUploadStatus");
    if (!button) return;
    button.classList.toggle("hidden", status === "hidden");
    button.classList.toggle("failed", status === "failed");
    button.disabled = false;
    button.title = message || (status === "failed" ? "برای ارسال دوباره لمس کنید" : "برای لغو ارسال لمس کنید");
    button.setAttribute("aria-label", status === "failed" ? "ارسال دوباره تصویر" : "لغو ارسال تصویر");
    const icon = button.querySelector(".private-image-upload-icon");
    if (icon) icon.textContent = status === "failed" ? "↓" : "×";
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

function handlePrivateImageUploadStatusClick() {
    const upload = state.privateImageUpload;
    if (!upload) return;
    if (upload.status === "failed") {
        retryPrivateImageUpload();
        return;
    }
    if (upload.status !== "uploading") return;
    upload.cancelled = true;
    upload.status = "cancelled";
    state.privateImageUpload = null;
    setPrivateImageUploadStatus("hidden");
    setPrivateComposeMediaBusy(false);
}

async function retryPrivateImageUpload() {
    const upload = state.privateImageUpload;
    if (!upload || (!upload.blob && !upload.sourceFile) || upload.status !== "failed") return;
    upload.cancelled = false;
    upload.status = "uploading";
    upload.messageId = null;
    upload.path = null;
    setPrivateImageUploadStatus("uploading");
    setPrivateComposeMediaBusy(true);
    try {
        if (!upload.blob && upload.sourceFile) upload.blob = await compressPrivateImage(upload.sourceFile);
        if (upload.cancelled) return;
        await uploadPrivateMedia(upload.blob, "image", "image/jpeg", "jpg", upload);
        if (state.privateImageUpload === upload) {
            state.privateImageUpload = null;
            setPrivateImageUploadStatus("hidden");
        }
    } catch (error) {
        if (upload.cancelled) {
            if (state.privateImageUpload === upload) {
                state.privateImageUpload = null;
                setPrivateImageUploadStatus("hidden");
            }
        } else {
            upload.status = "failed";
            upload.error = error?.message || "ارسال تصویر ناموفق بود.";
            setPrivateImageUploadStatus("failed", upload.error);
        }
    } finally {
        if (state.privateImageUpload !== upload || upload.status !== "uploading") {
            setPrivateComposeMediaBusy(false);
        }
    }
}

function cancelPrivateImagePreview() {
    state.privateImagePreview = null;
    if (state.privateImagePreviewUrl) URL.revokeObjectURL(state.privateImagePreviewUrl);
    state.privateImagePreviewUrl = null;
    const image = document.getElementById("privateChatImagePreviewElement");
    if (image) image.removeAttribute("src");
    document.getElementById("privateChatImagePreview")?.classList.remove("active");
    const voice = document.getElementById("privateChatVoiceButton");
    const imageButton = document.getElementById("privateChatImageButton");
    const input = document.getElementById("privateChatInput");
    const send = document.querySelector("#privateChatCompose > button[type='submit']");
    if (voice) voice.disabled = false;
    if (imageButton) imageButton.disabled = false;
    if (input) input.disabled = false;
    if (send) send.disabled = false;
}

async function sendPrivateImagePreview() {
    const blob = state.privateImagePreview;
    if (!blob) return;
    const send = document.querySelector("#privateChatImagePreview button:last-child");
    if (send) send.disabled = true;
    try {
        await uploadPrivateMedia(blob, "image", "image/jpeg", "jpg");
        cancelPrivateImagePreview();
    } catch (error) {
        state.showDialog("ارسال تصویر ناموفق", error.message || "تصویر ارسال نشد.");
    } finally {
        if (send) send.disabled = false;
    }
}

async function uploadPrivateMedia(blob, messageType, mimeType, extension, uploadState = null) {
    const target = state.privateChatTarget;
    if (!target || !state.currentProfile?.id || !state.gameSupabase) {
        throw new Error("اتصال چت یا حساب کاربری آماده نیست.");
    }
    if (messageType === "image" && blob.size > 1024 * 1024) {
        throw new Error("حجم تصویر نباید بیشتر از ۱ مگابایت باشد.");
    }
    if (messageType === "audio" && blob.size > 5 * 1024 * 1024) {
        throw new Error("حجم پیام صوتی نباید بیشتر از ۵ مگابایت باشد.");
    }

    const receiverId = target.isAdmin ? null : target.id;
    const path = `${state.currentProfile.id}/${target.isAdmin ? ADMIN_ID : target.id}/${createPrivateMediaToken()}.${extension}`;
    const { data: messageId, error: createError } = await state.gameSupabase.rpc("send_private_media_message", {
        p_receiver_id: receiverId,
        p_to_admin: Boolean(target.isAdmin),
        p_message_type: messageType,
        p_media_type: mimeType,
        p_media_path: path
    });
    if (createError) throw createError;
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
        throw uploadError;
    }

    if (uploadState?.cancelled) {
        await state.gameSupabase.rpc("fail_private_media_message", { p_message_id: messageId });
        throw new DOMException("ارسال تصویر لغو شد.", "AbortError");
    }

    if (uploadState) {
        uploadState.status = "finalizing";
        const statusButton = document.getElementById("privateChatImageUploadStatus");
        if (statusButton) statusButton.disabled = true;
    }

    const { data: completed, error: completeError } = await state.gameSupabase.rpc("complete_private_media_message", {
        p_message_id: messageId
    });
    if (completeError || !completed) {
        await state.gameSupabase.rpc("fail_private_media_message", { p_message_id: messageId });
        throw completeError || new Error("ثبت فایل پیام انجام نشد.");
    }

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

async function togglePrivateRecording() {
    if (state.privateAudioRecorder?.state === "recording") {
        stopPrivateRecording();
        return;
    }
    if (state.privateAudioPreview) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        state.showDialog("ضبط صدا پشتیبانی نمی‌شود", "مرورگر یا WebView دستگاه امکان ضبط صدا را فراهم نمی‌کند.");
        return;
    }

    try {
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
        document.getElementById("privateChatCompose")?.classList.add("voice-mode");
        document.getElementById("privateChatRecording")?.classList.add("active");
        document.getElementById("privateChatInput").disabled = true;
        document.getElementById("privateChatVoiceButton").disabled = false;
        document.getElementById("privateChatImageButton").disabled = true;
        updatePrivateRecordingTimer();
        state.privateAudioTimer = setInterval(updatePrivateRecordingTimer, 250);
        state.privateAudioMaxTimer = setTimeout(stopPrivateRecording, 60000);
    } catch (error) {
        stopPrivateAudioTracks();
        document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
        state.showDialog("ضبط صدا ناموفق", error.message || "دسترسی به میکروفون ممکن نیست.");
    }
}

function updatePrivateRecordingTimer() {
    const elapsed = Math.min(60, Math.floor((Date.now() - state.privateAudioStartedAt) / 1000));
    const minutes = String(Math.floor(elapsed / 60)).padStart(2, "0");
    const seconds = String(elapsed % 60).padStart(2, "0");
    const label = document.getElementById("privateChatRecordingText");
    if (label) label.textContent = `در حال ضبط ${minutes}:${seconds}`;
}

function stopPrivateRecording() {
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
    document.getElementById("privateChatRecording")?.classList.remove("active");
    if (state.privateAudioCancelled) {
        state.privateAudioCancelled = false;
        state.privateAudioRecorder = null;
        state.privateAudioChunks = [];
        document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
        return;
    }

    const recorder = state.privateAudioRecorder;
    const mimeType = recorder?.mimeType || state.privateAudioChunks[0]?.type || "audio/webm";
    const blob = new Blob(state.privateAudioChunks, { type: mimeType });
    state.privateAudioRecorder = null;
    state.privateAudioChunks = [];

    if (!blob.size) {
        document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
        setPrivateComposeMediaBusy(false);
        return;
    }
    if (blob.size > 5 * 1024 * 1024) {
        document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
        setPrivateComposeMediaBusy(false);
        state.showDialog("حجم صدا زیاد است", "حجم پیام صوتی نباید بیشتر از ۵ مگابایت باشد.");
        return;
    }

    const normalizedMime = (mimeType || "audio/webm").split(";")[0].toLowerCase();
    const extension = normalizedMime.includes("ogg") ? "ogg" : normalizedMime.includes("mp4") ? "m4a" : normalizedMime.includes("mpeg") ? "mp3" : normalizedMime.includes("3gpp") ? "3gp" : "webm";
    const compose = document.getElementById("privateChatCompose");
    compose?.classList.add("voice-mode");
    setPrivateComposeMediaBusy(true);
    setPrivateImageUploadStatus("uploading", "در حال ارسال پیام صوتی");
    const statusButton = document.getElementById("privateChatImageUploadStatus");
    if (statusButton) statusButton.disabled = true;

    try {
        await uploadPrivateMedia(blob, "audio", normalizedMime, extension);
    } catch (error) {
        state.showDialog("ارسال صدا ناموفق", error.message || "پیام صوتی ارسال نشد.");
    } finally {
        setPrivateImageUploadStatus("hidden");
        if (statusButton) statusButton.disabled = false;
        compose?.classList.remove("voice-mode");
        setPrivateComposeMediaBusy(false);
    }
}

async function togglePrivateAudioPreview() {
    const audio = document.getElementById("privateChatPreviewAudio");
    const button = document.querySelector("#privateChatAudioPreview button[aria-label='پخش پیش‌نمایش صدا']");
    if (!audio || !button) return;
    if (audio.paused) {
        try {
            await audio.play();
            button.textContent = "Ⅱ";
        } catch (error) {
            state.showDialog("پخش صدا ناموفق", "پیش‌نمایش صدا در این دستگاه قابل پخش نیست.");
        }
    } else {
        audio.pause();
        button.textContent = "▶";
    }
    audio.onended = () => button.textContent = "▶";
}

function cancelPrivateAudioPreview() {
    clearInterval(state.privateAudioTimer);
    clearTimeout(state.privateAudioMaxTimer);
    const audio = document.getElementById("privateChatPreviewAudio");
    if (audio) {
        audio.pause();
        if (audio.src.startsWith("blob:")) URL.revokeObjectURL(audio.src);
        audio.removeAttribute("src");
    }
    state.privateAudioPreview = null;
    document.getElementById("privateChatAudioPreview")?.classList.remove("active");
    document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
    const voice = document.getElementById("privateChatVoiceButton");
    const image = document.getElementById("privateChatImageButton");
    const input = document.getElementById("privateChatInput");
    const send = document.querySelector("#privateChatCompose > button[type='submit']");
    if (voice) voice.disabled = false;
    if (image) image.disabled = false;
    if (input) input.disabled = false;
    if (send) send.disabled = false;
}

function cancelPrivateRecording() {
    state.privateAudioCancelled = true;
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
    document.getElementById("privateChatRecording")?.classList.remove("active");
    document.getElementById("privateChatCompose")?.classList.remove("voice-mode");
    const input = document.getElementById("privateChatInput");
    if (input) input.disabled = false;
    const voice = document.getElementById("privateChatVoiceButton");
    const imageButton = document.getElementById("privateChatImageButton");
    if (voice) voice.disabled = false;
    if (imageButton) imageButton.disabled = false;
}

async function sendPrivateAudioPreview() {
    const blob = state.privateAudioPreview;
    if (!blob) return;
    const mimeType = (blob.type || "audio/webm").split(";")[0].toLowerCase();
    const extension = mimeType.includes("ogg") ? "ogg" : mimeType.includes("mp4") ? "m4a" : mimeType.includes("mpeg") ? "mp3" : mimeType.includes("3gpp") ? "3gp" : "webm";
    const send = document.querySelector("#privateChatAudioPreview button:last-child");
    if (send) send.disabled = true;
    try {
        await uploadPrivateMedia(blob, "audio", mimeType, extension);
        cancelPrivateAudioPreview();
    } catch (error) {
        state.showDialog("ارسال صدا ناموفق", error.message || "پیام صوتی ارسال نشد.");
    } finally {
        if (send) send.disabled = false;
    }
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
    if (!state.backendReady || !state.gameSupabase || !state.currentProfile?.id) return;

    const { error: heartbeatError } = await state.gameSupabase.rpc("set_my_presence");
    if (heartbeatError) {
        console.error("PRESENCE HEARTBEAT ERROR:", heartbeatError);
        return;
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

    await state.refreshFriends();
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
