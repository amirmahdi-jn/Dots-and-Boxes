import { state } from "../state.js";

state.friendIncomingRequests = [];
state.friendOutgoingRequests = [];
state.friendList = [];
state.friendManagementUsername = "ADMIN";

function createFriendRow(friend, type) {
    const row = document.createElement("div");
    row.className = "friend-row";
    row.dir = "ltr";

    const identity = document.createElement("div");
    identity.className = "friend-identity";

    const avatar = document.createElement("img");
    avatar.className = "friend-avatar";
    avatar.src = friend.avatar_url || "icons/profile.png";
    avatar.alt = "";
    avatar.onerror = () => {
        avatar.onerror = null;
        avatar.src = "icons/profile.png";
    };

    const name = document.createElement("span");
    name.className = "friend-name";
    name.textContent = friend.username || "";

    identity.append(avatar, name);

    if (String(friend.username || "").toUpperCase() === "ADMIN") {
        const verified = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        verified.setAttribute("viewBox", "0 0 24 24");
        verified.setAttribute("width", "24");
        verified.setAttribute("height", "24");
        verified.setAttribute("fill", "#8ecbff");
        verified.setAttribute("stroke", "#0757c7");
        verified.setAttribute("stroke-width", "2");
        verified.setAttribute("stroke-linecap", "round");
        verified.setAttribute("stroke-linejoin", "round");
        verified.setAttribute("aria-label", "حساب رسمی");
        verified.classList.add("friend-verified-badge");
        const badgePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        badgePath.setAttribute("d", "M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76");
        const checkPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        checkPath.setAttribute("d", "m16 9-5.5 5.5L8 12");
        checkPath.setAttribute("stroke", "#ffffff");
        verified.append(badgePath, checkPath);
        identity.append(verified);
    }

    if (Number(friend.unread_count || 0) > 0) {
        const badge = document.createElement("span");
        badge.className = "friend-unread-badge";
        badge.textContent = String(friend.unread_count);
        badge.setAttribute("aria-label", `${friend.unread_count} پیام خوانده‌نشده`);
        identity.append(badge);
    }

    const status = document.createElement("div");
    status.className = `friend-status ${friend.online ? "is-online" : "is-offline"}`;
    status.dir = "rtl";

    const dot = document.createElement("i");
    dot.className = "friend-status-dot";
    const statusText = document.createElement("span");
    statusText.textContent = friend.online ? "آنلاین" : "آفلاین";
    status.append(dot, statusText);

    row.append(identity, status);

    if (type === "incoming") {
        const actions = document.createElement("div");
        actions.className = "friend-request-actions";
        const accept = document.createElement("button");
        accept.type = "button";
        accept.className = "friend-request-accept";
        accept.textContent = "✓";
        accept.setAttribute("aria-label", "پذیرفتن درخواست");
        const reject = document.createElement("button");
        reject.type = "button";
        reject.className = "friend-request-reject";
        reject.textContent = "×";
        reject.setAttribute("aria-label", "رد درخواست");
        actions.append(accept, reject);
        row.append(actions);
    }

    return row;
}

function renderFriendGroup(sectionId, listId, data, type) {
    const section = document.getElementById(sectionId);
    const list = document.getElementById(listId);
    list.replaceChildren();
    section.classList.toggle("hidden", data.length === 0);
    data.forEach(friend => list.append(createFriendRow(friend, type)));
}

state.renderFriends = function () {
    renderFriendGroup("incomingFriendRequests", "incomingFriendsList", state.friendIncomingRequests, "incoming");
    renderFriendGroup("outgoingFriendRequests", "outgoingFriendsList", state.friendOutgoingRequests, "outgoing");
    renderFriendGroup("friendsListSection", "friendsList", state.friendList, "friend");
    const managementList = document.getElementById("friendsManagementList");
    managementList.replaceChildren(createFriendRow({ username: state.friendManagementUsername, avatar_url: "icons/profile.png", online: false }, "friend"));
    document.getElementById("friendsManagementSection").dataset.adminUsername = state.friendManagementUsername;
};

state.showFriendsSection = function () {
    state.stopDotsTimer();
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active", "matchmaking-active", "shop-open", "wheel-open");
    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");
    state.leaderboardScreen?.classList.add("hidden");
    state.sectionScreen.classList.remove("hidden");
    state.sectionTitle.textContent = "دوستان";
    state.renderFriends();
};

document.getElementById("friendsAddButton").addEventListener("click", () => {
    state.showDialog("درخواست دوستی", "برای فعال‌کردن ارسال و دریافت درخواست‌ها، ابتدا باید بخش دوستان به دیتابیس Supabase متصل شود.");
});
