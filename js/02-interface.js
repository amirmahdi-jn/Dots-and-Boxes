import { state } from "../state.js";

state.sizeCards = [...document.querySelectorAll(".size-card")];
state.balanceElement = document.getElementById("coinBalance");
state.homeScreen = document.getElementById("homeScreen");
state.gameScreen = document.getElementById("gameScreen");
state.matchmakingScreen = document.getElementById("matchmakingScreen");
state.sectionScreen = document.getElementById("sectionScreen");
state.sectionTitle = document.getElementById("sectionTitle");
state.leaderboardScreen = document.getElementById("leaderboardScreen");
state.leaderboardList = document.getElementById("leaderboardList");
state.leaderboardEmpty = document.getElementById("leaderboardEmpty");
state.shopScreen = document.getElementById("shopScreen");
state.wheelScreen = document.getElementById("wheelScreen");
state.wheelBalanceElement = document.getElementById("wheelCoinBalance");
state.wheelTimerElement = document.getElementById("wheelTimer");
state.wheelSpinButton = document.getElementById("wheelSpinButton");
state.wheelRotor = document.getElementById("wheelRotor");
state.appShell = document.querySelector(".app-shell");
state.shopBalanceElement = document.getElementById("shopCoinBalance");
state.leaderboardBalanceElement = document.getElementById("leaderboardCoinBalance");
state.startButton = document.getElementById("startButton");
state.gameGrid = document.getElementById("gameGrid");
state.gameInstruction = document.getElementById("gameInstruction");
state.overlay = document.getElementById("dialogOverlay");
state.dialogTitle = document.getElementById("dialogTitle");
state.dialogMessage = document.getElementById("dialogMessage");
state.dialogOk = document.getElementById("dialogOk");
state.dialogCancel = document.getElementById("dialogCancel");
state.dialogCancelAction = null;
state.dialogOkAction = null;
state.balance = 0;
state.selectedSize = 4;
state.selectedCost = 25;
state.dotsMatch = null;
state.dotsTimerInterval = null;
state.dotsTurnStartedAt = 0;
state.dotsTimeLeft = 15;
state.wheelCooldownUntil = 0;
state.wheelIsSpinning = false;
state.wheelTimerInterval = null;
state.gameBackGuardActive = false;
state.matchmakingId = null;
state.matchmakingPoll = null;
state.matchFoundTimer = null;
state.matchFoundInterval = null;
state.matchFoundRowId = null;
state.matchPoll = null;
state.matchChannel = null;
state.onlineMatchId = null;
state.onlineMatchBusy = false;
state.localPlayerId = null;
state.renderedChatIds = new Set();
state.persianDigits = value => String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit]);
state.updateBalanceDisplays = function () {
    const formattedBalance = state.persianDigits(state.balance);
    state.balanceElement.textContent = formattedBalance;
    state.shopBalanceElement.textContent = formattedBalance;
    state.wheelBalanceElement.textContent = formattedBalance;
};

const offlineOverlay = document.getElementById("offlineOverlay");
const offlineRetryButton = document.getElementById("offlineRetryButton");
function updateOfflineOverlay() {
    if (!offlineOverlay) return;
    offlineOverlay.classList.toggle("hidden", navigator.onLine);
}
window.addEventListener("online", updateOfflineOverlay);
window.addEventListener("offline", updateOfflineOverlay);
offlineRetryButton?.addEventListener("click", updateOfflineOverlay);
updateOfflineOverlay();

state.updateBalanceDisplays();
state.showDialog = function (title, message, onOk = null) {
    state.dialogTitle.textContent = title;
    state.dialogMessage.textContent = message;
    state.dialogMessage.style.whiteSpace = "pre-line";
    state.dialogMessage.style.textAlign = "";
    state.dialogMessage.classList.remove("dialog-message-single-line");
    state.dialogOk.textContent = "باشه";
    state.dialogOk.style.setProperty("background", "#7b3fe4", "important");
    state.dialogCancel.style.background = "#276b43";
    state.dialogCancel.classList.add("hidden");
    state.dialogCancelAction = null;
    state.dialogOkAction = onOk;
    state.overlay.classList.remove("hidden");
};

state.showConfirmDialog = function (title, message, onConfirm) {
    const isFriendOrMessageAction = title === "حذف دوستی" || title === "پاک کردن پیام ها";
    state.dialogTitle.textContent = title === "ترک بازی؟" ? "ترک بازی" : title;
    state.dialogMessage.textContent = message;
    state.dialogMessage.style.whiteSpace = "pre-line";
    state.dialogMessage.style.textAlign = "";
    state.dialogMessage.classList.toggle("dialog-message-single-line", title === "ترک بازی" || title === "ترک بازی؟");
    state.dialogOk.textContent = isFriendOrMessageAction ? "تأیید" : "ترک کردن";
    state.dialogOk.style.setProperty("background", isFriendOrMessageAction ? "#20a653" : "#c92f43", "important");
    state.dialogCancel.textContent = isFriendOrMessageAction ? "خیر" : "ادامه دادن";
    state.dialogCancel.style.setProperty("background", isFriendOrMessageAction ? "#c92f43" : "#276b43", "important");
    state.dialogCancel.classList.remove("hidden");
    state.dialogCancelAction = null;
    state.dialogOkAction = onConfirm;
    state.overlay.classList.remove("hidden");
};

const reportOverlay = document.getElementById("reportOverlay");
const reportBackButton = document.getElementById("reportBackButton");
const reportSubmitButton = document.getElementById("reportSubmitButton");
let activeReportContext = null;
function openReportShell(title, mode = "report") {
    if (!reportOverlay) return;
    const titleNode = document.getElementById("reportTitle");
    const options = reportOverlay.querySelector(".report-options");
    const descriptionLabel = reportOverlay.querySelector(".report-description-label");
    const description = document.getElementById("reportDescription");
    const rulesText = document.getElementById("reportRulesText");
    const submit = document.getElementById("reportSubmitButton");
    if (titleNode) titleNode.textContent = title;
    const isRules = mode === "rules";
    if (options) options.hidden = isRules;
    if (descriptionLabel) descriptionLabel.hidden = isRules;
    if (description) { description.hidden = isRules; description.value = ""; }
    if (rulesText) {
        rulesText.hidden = !isRules;
        rulesText.textContent = isRules
            ? [
                "از توهین و تهدید خودداری کنید.",
                "از ارسال تبلیغات و محتوای نامناسب بپرهیزید.",
                "اطلاعات شخصی خود یا دیگران را منتشر نکنید.",
                "ارسال محتوای جنسی، سیاسی یا مذهبی ممنوع است.",
                "از سوءاستفاده و انتقال غیرمجاز سکه خودداری کنید."
            ].join("\\n")
            : "";
    }
    if (submit) submit.disabled = false;
    reportOverlay.classList.remove("hidden");
}
state.showReportDialog = function (context = null) {
    activeReportContext = context;
    const defaultReason = reportOverlay?.querySelector('input[name="reportReason"][value="نام کاربری نامناسب"]');
    if (defaultReason) defaultReason.checked = true;
    openReportShell("گزارش تخلف", "report");
};
const chatRulesOverlay = document.getElementById("chatRulesOverlay");
const chatRulesAcceptButton = document.getElementById("chatRulesAcceptButton");
state.showChatRulesDialog = function () {
    if (!chatRulesOverlay) return;
    chatRulesOverlay.classList.remove("hidden");
};
function closeChatRulesDialog() {
    chatRulesOverlay?.classList.add("hidden");
}
chatRulesAcceptButton?.addEventListener("click", closeChatRulesDialog);
chatRulesOverlay?.addEventListener("click", event => {
    if (event.target === chatRulesOverlay) closeChatRulesDialog();
});
function closeReportDialog() { reportOverlay?.classList.add("hidden"); }
reportBackButton?.addEventListener("click", closeReportDialog);
reportSubmitButton?.addEventListener("click", async () => {
    if (!state.backendReady || !state.gameSupabase || !state.currentProfile?.id) {
        state.showDialog("اتصال برقرار نیست", "برای ثبت گزارش، اتصال بازی را بررسی کن.");
        return;
    }
    const context = activeReportContext;
    const reportedUserId = context?.reportedUserId;
    if (!reportedUserId || String(reportedUserId) === String(state.currentProfile.id)) {
        state.showDialog("گزارش تخلف", "کاربر موردنظر برای گزارش پیدا نشد.");
        return;
    }
    if (!context?.chatType || (context.chatType === "players" && !context.matchId)) {
        state.showDialog("گزارش تخلف", "اطلاعات گفتگو برای ثبت گزارش کامل نیست.");
        return;
    }
    const reportType = reportOverlay.querySelector('input[name="reportReason"]:checked')?.value || "نام کاربری نامناسب";
    const description = document.getElementById("reportDescription")?.value.trim() || "";
    reportSubmitButton.disabled = true;
    const payload = {
        chat_type: context.chatType,
        reporter_id: state.currentProfile.id,
        reported_user_id: reportedUserId,
        report_type: reportType,
        description,
        match_id: context.matchId || null
    };
    const { error } = await state.gameSupabase.from("player_reports").insert(payload);
    reportSubmitButton.disabled = false;
    if (error) {
        state.showDialog("ثبت گزارش ناموفق", "گزارش شما ثبت نشد. لطفاً دوباره تلاش کنید.");
        return;
    }
    closeReportDialog();
    state.showDialog("گزارش ثبت شد", "گزارش تخلف شما با موفقیت ثبت شد.");
});

reportOverlay?.addEventListener("click", event => { if (event.target === reportOverlay) closeReportDialog(); });

state.showProfileRequiredDialog = function () {
    if (!state.isProfileComplete() && !state.overlay.classList.contains("hidden") && state.dialogTitle.textContent === "توجه")
        return;
    state.showDialog("توجه", "کاربر گرامی!\nلطفا ابتدا نام و پروفایل بگذارید.");
    state.dialogMessage.style.textAlign = "center";
};

document.addEventListener("click", event => {
    if (state.isProfileComplete())
        return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target)
        return;
    if (target.closest("#profileOpenButton, #userName, #profileOverlay, #dialogOverlay"))
        return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    state.showProfileRequiredDialog();
}, true);

state.closeDialog = function () {
    state.overlay.classList.add("hidden");
    state.dialogCancelAction = null;
    state.dialogOkAction = null;
};

state.dialogOk.addEventListener("click", () => {
    const action = state.dialogOkAction;
    state.closeDialog();
    if (action)
        action();
});
state.dialogCancel.addEventListener("click", state.closeDialog);
state.overlay.addEventListener("click", event => {
    if (event.target === state.overlay)
        state.closeDialog();
});
state.sizeCards.forEach(card => {
    card.addEventListener("click", () => {
        state.sizeCards.forEach(item => {
            item.classList.remove("selected");
            item.setAttribute("aria-pressed", "false");
        });
        card.classList.add("selected");
        card.setAttribute("aria-pressed", "true");
        state.selectedSize = Number(card.dataset.size);
        state.selectedCost = Number(card.dataset.cost);
    });
});
state.showSection = function (title) {
    state.stopDotsTimer();
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active");
    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");
    state.appShell.classList.remove("shop-open", "wheel-open");
    state.sectionScreen.classList.remove("hidden");
    state.leaderboardScreen.classList.add("hidden");
    state.sectionTitle.textContent = title;
};

state.showShop = function () {
    state.stopDotsTimer();
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active", "matchmaking-active");
    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.sectionScreen.classList.add("hidden");
    state.leaderboardScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");
    state.shopScreen.classList.remove("hidden");
    state.appShell.classList.remove("wheel-open");
    state.appShell.classList.add("shop-open");
    const offlineOverlay = document.getElementById("offlineOverlay");
const offlineRetryButton = document.getElementById("offlineRetryButton");
function updateOfflineOverlay() {
    if (!offlineOverlay) return;
    offlineOverlay.classList.toggle("hidden", navigator.onLine);
}
window.addEventListener("online", updateOfflineOverlay);
window.addEventListener("offline", updateOfflineOverlay);
offlineRetryButton?.addEventListener("click", updateOfflineOverlay);
updateOfflineOverlay();

state.updateBalanceDisplays();
};

state.formatWheelTime = function (milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map(value => String(value).padStart(2, "0")).join(":");
};

state.updateWheelTimer = function () {
    const remaining = state.wheelCooldownUntil - Date.now();
    state.wheelTimerElement.textContent = state.formatWheelTime(remaining);
    const available = remaining <= 0;
    state.wheelSpinButton.disabled = !available || state.wheelIsSpinning;
    state.wheelSpinButton.textContent = state.wheelIsSpinning ? "در حال چرخش..." : available ? "بچرخون" : "منتظر بمون";
};

state.showWheel = function () {
    state.stopDotsTimer();
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active", "matchmaking-active");
    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.sectionScreen.classList.add("hidden");
    state.leaderboardScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.remove("hidden");
    state.appShell.classList.remove("shop-open");
    state.appShell.classList.add("wheel-open");
    const offlineOverlay = document.getElementById("offlineOverlay");
const offlineRetryButton = document.getElementById("offlineRetryButton");
function updateOfflineOverlay() {
    if (!offlineOverlay) return;
    offlineOverlay.classList.toggle("hidden", navigator.onLine);
}
window.addEventListener("online", updateOfflineOverlay);
window.addEventListener("offline", updateOfflineOverlay);
offlineRetryButton?.addEventListener("click", updateOfflineOverlay);
updateOfflineOverlay();

state.updateBalanceDisplays();
    state.updateWheelTimer();
    if (state.wheelTimerInterval)
        clearInterval(state.wheelTimerInterval);
    state.wheelTimerInterval = setInterval(state.updateWheelTimer, 1000);
};

state.spinWheel = function () {
    if (state.wheelIsSpinning || Date.now() < state.wheelCooldownUntil)
        return;
    if (!state.backendReady) {
        state.showDialog("اتصال برقرار نیست", "برای استفاده از گردونه، اتصال دیتابیس را بررسی کن.");
        return;
    }
    state.wheelIsSpinning = true;
    state.wheelSpinButton.disabled = true;
    state.wheelSpinButton.textContent = "در حال چرخش...";
    state.gameSupabase.rpc("claim_my_wheel_prize").then(({ data, error }) => {
        if (error)
            throw error;
        const prizes = [10, 60, 20, 70, 30, 80, 40, 90, 50, 100];
        const selectedIndex = prizes.indexOf(Number(data.prize));
        const finalRotation = ((10 - selectedIndex) % 10) * 36;
        const currentRotation = Number(state.wheelRotor.dataset.rotation || 0);
        const currentNormalized = ((currentRotation % 360) + 360) % 360;
        const extraRotation = (finalRotation - currentNormalized + 360) % 360;
        const targetRotation = currentRotation + 360 * 6 + extraRotation;
        state.wheelRotor.style.transform = `rotate(${targetRotation}deg)`;
        state.wheelRotor.dataset.rotation = String(targetRotation);
        setTimeout(() => {
            state.balance = Number(data.coins);
            state.wheelCooldownUntil = new Date(data.cooldown_until).getTime();
            const offlineOverlay = document.getElementById("offlineOverlay");
const offlineRetryButton = document.getElementById("offlineRetryButton");
function updateOfflineOverlay() {
    if (!offlineOverlay) return;
    offlineOverlay.classList.toggle("hidden", navigator.onLine);
}
window.addEventListener("online", updateOfflineOverlay);
window.addEventListener("offline", updateOfflineOverlay);
offlineRetryButton?.addEventListener("click", updateOfflineOverlay);
updateOfflineOverlay();

state.updateBalanceDisplays();
            state.wheelIsSpinning = false;
            state.updateWheelTimer();
            state.showDialog("تبریک!", `شما ${state.persianDigits(data.prize)} سکه برنده شدی.`);
        }, 4300);
    }).catch(() => {
        state.wheelIsSpinning = false;
        state.updateWheelTimer();
        state.showDialog("خطا", "دریافت جایزه انجام نشد. لطفاً اتصال دیتابیس را بررسی کن.");
    });
};

state.wheelSpinButton.addEventListener("click", state.spinWheel);

state.renderLeaderboard = function (players) {
    state.leaderboardList.replaceChildren();
    state.leaderboardEmpty.classList.toggle("hidden", players.length > 0);
    const crownColors = ["#f8d34e", "#d9e2ec", "#d99862"];
    const crownPaths = [
        "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z",
        "M5 21h14"
    ];
    players.slice(0, 10).forEach((player, index) => {
        const row = document.createElement("div");
        row.className = `leaderboard-row leaderboard-rank-${index + 1}`;
        const rank = document.createElement("span");
        rank.className = "leaderboard-rank";
        if (index < 3) {
            const crown = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            crown.setAttribute("viewBox", "0 0 24 24");
            crown.setAttribute("width", "24");
            crown.setAttribute("height", "24");
            crown.setAttribute("fill", "none");
            crown.setAttribute("stroke", crownColors[index]);
            crown.setAttribute("stroke-width", "2");
            crown.setAttribute("stroke-linecap", "round");
            crown.setAttribute("stroke-linejoin", "round");
            crown.setAttribute("aria-label", `رتبه ${index + 1}`);
            crown.classList.add("leaderboard-crown");
            crownPaths.forEach(pathData => {
                const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
                path.setAttribute("d", pathData);
                crown.appendChild(path);
            });
            rank.appendChild(crown);
        } else {
            rank.textContent = String(index + 1);
        }
        const avatar = document.createElement("img");
        avatar.className = "leaderboard-avatar";
        avatar.src = player.avatar_url;
        avatar.alt = "";
        avatar.onerror = () => { avatar.src = "icons/profile.png"; };
        const name = document.createElement("strong");
        name.className = "leaderboard-name";
        name.textContent = player.username;
        const coins = document.createElement("span");
        coins.className = "leaderboard-coins";
        coins.textContent = Number(player.coins).toLocaleString("en-US");
        const coinIcon = document.createElement("img");
        coinIcon.src = "icons/coin-gold.png";
        coinIcon.alt = "سکه";
        coinIcon.className = "leaderboard-coin-icon";
        row.append(rank, avatar, name, coins, coinIcon);
        state.leaderboardList.appendChild(row);
    });
};

let leaderboardErrorDialogShown = false;
let leaderboardRequestInProgress = false;

state.refreshLeaderboard = async function () {
    if (!state.isProfileComplete() || leaderboardRequestInProgress) return;
    if (!state.backendReady) {
        if (!leaderboardErrorDialogShown) {
            leaderboardErrorDialogShown = true;
            state.showDialog("اتصال برقرار نیست", "برای دریافت فهرست نفرات برتر، اتصال دیتابیس را بررسی کن.", () => {
                leaderboardErrorDialogShown = false;
                state.refreshLeaderboard();
            });
            state.dialogOk.textContent = "تلاش مجدد";
        }
        return;
    }
    leaderboardRequestInProgress = true;
    try {
        const { data, error } = await state.gameSupabase.rpc("get_top_players");
        if (error) {
            if (!leaderboardErrorDialogShown) {
                leaderboardErrorDialogShown = true;
                state.showDialog("خطا", "دریافت اطلاعات نفرات برتر انجام نشد. لطفاً دوباره تلاش کن.", () => {
                    leaderboardErrorDialogShown = false;
                    state.refreshLeaderboard();
                });
                state.dialogOk.textContent = "تلاش مجدد";
            }
            return;
        }
        leaderboardErrorDialogShown = false;
        state.renderLeaderboard(Array.isArray(data) ? data : []);
    } catch {
        if (!leaderboardErrorDialogShown) {
            leaderboardErrorDialogShown = true;
            state.showDialog("خطا", "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی و دوباره تلاش کن.", () => {
                leaderboardErrorDialogShown = false;
                state.refreshLeaderboard();
            });
            state.dialogOk.textContent = "تلاش مجدد";
        }
    } finally {
        leaderboardRequestInProgress = false;
    }
};

state.showLeaderboard = function () {
    if (!state.isProfileComplete()) return;
    state.stopDotsTimer();
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active", "matchmaking-active", "shop-open", "wheel-open");
    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.sectionScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");
    state.leaderboardScreen.classList.remove("hidden");
    state.refreshLeaderboard();
    if (state.leaderboardRefreshInterval) clearInterval(state.leaderboardRefreshInterval);
    state.leaderboardRefreshInterval = setInterval(state.refreshLeaderboard, 5000);
};

document.getElementById("leaderboardBackButton").addEventListener("click", () => {
    if (state.leaderboardRefreshInterval) clearInterval(state.leaderboardRefreshInterval);
    state.leaderboardRefreshInterval = null;
    state.setActiveNav(document.getElementById("homeButton"));
    state.showHome();
});
