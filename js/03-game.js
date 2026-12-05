import { state } from "../state.js";

state.DOTS_TURN_SECONDS = 16;
state.DOTS_PLAYER_COLORS = ["#f1263d", "#0878f9"];
const dotsTimerStyle = document.createElement("style");
dotsTimerStyle.textContent = `
.dots-timer-track {
    direction: ltr !important;
    overflow: hidden !important;
}
.dots-timer-fill {
    width: 100%;
    max-width: 100%;
    transform: none !important;
    transition: width .05s linear !important;
    will-change: width;
    margin-left: 0 !important;
    margin-right: auto !important;
}
`;
document.head.appendChild(dotsTimerStyle);
state.stopDotsTimer = function () {
    if (state.dotsTimerInterval) {
        clearInterval(state.dotsTimerInterval);
        state.dotsTimerInterval = null;
    }
};

state.stopMatchPolling = function () {
    if (state.matchmakingPoll)
        clearInterval(state.matchmakingPoll);
    if (state.matchPoll)
        clearInterval(state.matchPoll);
    state.matchmakingPoll = null;
    state.matchPoll = null;
    if (state.matchChannel) {
        state.gameSupabase.removeChannel(state.matchChannel);
        state.matchChannel = null;
    }
    if (state.matchHeartbeat) {
        clearInterval(state.matchHeartbeat);
        state.matchHeartbeat = null;
    }
    if (state.matchmakingHeartbeat) {
        clearInterval(state.matchmakingHeartbeat);
        state.matchmakingHeartbeat = null;
    }
};

state.dotsPlayerName = function (index) {
    return state.dotsMatch?.players?.[index]?.name || (index === 0 ? "میهمان" : "میزبان");
};

state.setSearchPlayer = function (side, name, avatar) {
    document.getElementById(`search${side}Name`).textContent = name || "؟؟؟؟؟";
    const image = document.getElementById(`search${side}Avatar`);
    image.src = avatar || "icons/profile.png";
};

state.showMatchmaking = function (role) {
    state.homeScreen.classList.add("hidden");
    state.gameScreen.classList.add("hidden");
    state.sectionScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");
    state.matchmakingScreen.classList.remove("hidden");
    state.appShell.classList.remove("game-active", "shop-open", "wheel-open");
    state.appShell.classList.add("matchmaking-active");
    const me = state.currentProfile;
    if (role === "host") {
        state.setSearchPlayer("Left", me.username, me.avatar_url);
        state.setSearchPlayer("Right", "؟؟؟؟؟", null);
    } else {
        state.setSearchPlayer("Left", "؟؟؟؟؟", null);
        state.setSearchPlayer("Right", me.username, me.avatar_url);
    }
    ["searchLeftStake", "searchRightStake", "matchmakingPot", "matchmakingCountdown"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
    });
    document.getElementById("matchmakingStatus").textContent = "در حال جستجوی حریف...";
    const cancelButton = document.getElementById("cancelMatchmakingButton");
    cancelButton.hidden = false;
    cancelButton.disabled = false;
    cancelButton.textContent = "انصراف";
};

state.showMatchFound = function (row) {
    if (!row || state.matchFoundRowId === String(row.id)) return;
    state.matchFoundRowId = String(row.id);
    if (state.matchFoundInterval) clearInterval(state.matchFoundInterval);
    const guest = { name: row.guest_name || "میهمان", avatar: row.guest_avatar_url };
    const host = { name: row.host_name || "میزبان", avatar: row.host_avatar_url };
    const fee = Math.max(0, Number(row.entry_fee ?? state.selectedCost ?? 0));
    state.setSearchPlayer("Left", host.name, host.avatar);
    state.setSearchPlayer("Right", guest.name, guest.avatar);
    const leftStake = document.getElementById("searchLeftStake");
    const rightStake = document.getElementById("searchRightStake");
    const pot = document.getElementById("matchmakingPot");
    const countdown = document.getElementById("matchmakingCountdown");
    [leftStake, rightStake, pot, countdown].forEach(el => { if (el) el.hidden = false; });
    document.getElementById("searchLeftStakeValue").textContent = state.persianDigits(fee);
    document.getElementById("searchRightStakeValue").textContent = state.persianDigits(fee);
    document.getElementById("matchmakingPotValue").textContent = state.persianDigits(fee * 2);
    document.getElementById("matchmakingStatus").textContent = "حریف پیدا شد! بازی تا چند لحظه دیگر آغاز می‌شود.";
    const cancel = document.getElementById("cancelMatchmakingButton");
    cancel.disabled = true;
    cancel.textContent = "آماده‌سازی...";
    const startAt = Date.now() + 5000;
    let confirming = false;
    const confirmPresence = async () => {
        if (confirming) return;
        confirming = true;
        try {
            const { data, error } = await state.gameSupabase.rpc("check_dots_presence", { p_match_id: row.id });
            if (error || !data) {
                document.getElementById("matchmakingStatus").textContent = "در حال بررسی اتصال بازیکنان...";
                return;
            }
            if (data.status === "cancelled") {
                clearInterval(state.matchFoundInterval);
                state.matchFoundInterval = null;
                state.matchFoundRowId = null;
                state.matchmakingId = null;
                [leftStake, rightStake, pot, countdown].forEach(el => { if (el) el.hidden = true; });
                document.getElementById("matchmakingStatus").textContent = "اتصال یکی از بازیکنان قطع شد؛ در حال جستجوی حریف جدید...";
                await state.joinMatchmakingQueue();
                return;
            }
            const now = Date.now();
            const hostSeen = data.host_last_seen ? new Date(data.host_last_seen).getTime() : 0;
            const guestSeen = data.guest_last_seen ? new Date(data.guest_last_seen).getTime() : 0;
            const bothFresh = data.status === "active" && hostSeen > 0 && guestSeen > 0 && now - hostSeen <= 15000 && now - guestSeen <= 15000;
            if (bothFresh) {
                clearInterval(state.matchFoundInterval);
                state.matchFoundInterval = null;
                state.enterOnlineMatch(data);
            } else {
                document.getElementById("matchmakingStatus").textContent = "در انتظار تأیید حضور هر دو بازیکن...";
            }
        } finally {
            confirming = false;
        }
    };
    const updateCountdown = () => {
        const remaining = Math.max(0, startAt - Date.now());
        const seconds = Math.ceil(remaining / 1000);
        countdown.textContent = state.persianDigits(seconds);
        if (remaining <= 0) {
            clearInterval(state.matchFoundInterval);
            state.matchFoundInterval = setInterval(confirmPresence, 1500);
            confirmPresence();
        }
    };
    updateCountdown();
    state.matchFoundInterval = setInterval(updateCountdown, 80);
};

state.showHome = function () {
    state.stopDotsTimer();
    state.stopMatchPolling();
    if (state.matchFoundInterval) clearInterval(state.matchFoundInterval);
    state.matchFoundInterval = null;
    state.matchFoundRowId = null;
    if (state.matchmakingId && state.gameSupabase) {
        state.gameSupabase.rpc("cancel_dots_queue", { p_match_id: state.matchmakingId }).catch(() => { });
    }
    state.matchmakingId = null;
    state.onlineMatchId = null;
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("game-active", "matchmaking-active");
    state.homeScreen.classList.remove("hidden");
    state.gameScreen.classList.add("hidden");
    state.sectionScreen.classList.add("hidden");
    state.shopScreen.classList.add("hidden");
    state.wheelScreen.classList.add("hidden");
    state.appShell.classList.remove("shop-open", "wheel-open");
};

state.updateDotsHeader = function () {
    if (!state.dotsMatch)
        return;
    const [guest, host] = state.dotsMatch.players;
    const firstName = document.getElementById("playerOneName");
    const secondName = document.getElementById("playerTwoName");
    const firstAvatar = document.getElementById("playerOneAvatar");
    const secondAvatar = document.getElementById("playerTwoAvatar");
    firstAvatar.replaceChildren();
    secondAvatar.replaceChildren();
    const guestImage = document.createElement("img");
    guestImage.src = guest.avatar || "icons/profile.png";
    guestImage.alt = "";
    const hostImage = document.createElement("img");
    hostImage.src = host.avatar || "icons/profile.png";
    hostImage.alt = "";
    firstAvatar.appendChild(guestImage);
    secondAvatar.appendChild(hostImage);
    const currentId = state.dotsMatch.players[state.dotsMatch.currentPlayer].id;
    firstName.textContent = currentId === state.localPlayerId && guest.id === state.localPlayerId ? "نوبت شماست" : currentId === guest.id ? "نوبت حریف" : guest.name;
    secondName.textContent = currentId === state.localPlayerId && host.id === state.localPlayerId ? "نوبت شماست" : currentId === host.id ? "نوبت حریف" : host.name;
    firstName.classList.toggle("turn-announcement", currentId === guest.id);
    secondName.classList.toggle("turn-announcement", currentId === host.id);
    document.getElementById("playerOneScore").textContent = state.persianDigits(guest.score);
    document.getElementById("playerTwoScore").textContent = state.persianDigits(host.score);
    document.getElementById("dotsScoreTotal").textContent = `${state.persianDigits(guest.score)} - ${state.persianDigits(host.score)}`;
    document.getElementById("playerOneTurn").textContent = "";
    document.getElementById("playerTwoTurn").textContent = "";
    document.getElementById("playerOneCard").classList.toggle("is-active", state.dotsMatch.currentPlayer === 0);
    document.getElementById("playerTwoCard").classList.toggle("is-active", state.dotsMatch.currentPlayer === 1);
    [0, 1].forEach(index => {
        const hearts = document.getElementById(index === 0 ? "playerOneHearts" : "playerTwoHearts");
        const chances = Math.max(0, Math.min(3, Number(state.dotsMatch.players[index].chances ?? 3)));
        const lostCount = 3 - chances;
        [...hearts.children].forEach((heart, heartIndex) => {
            const lost = heartIndex < lostCount;
            heart.classList.toggle("lost", lost);
            heart.style.setProperty("background", lost ? "#f1263d" : "#20df62", "important");
            heart.style.setProperty("box-shadow", lost ? "0 0 4px rgba(241,61,80,.45)" : "0 0 4px rgba(30,230,95,.5)", "important");
        });
    });
};

state.updateDotsTimer = function () {
    if (!state.dotsMatch || state.dotsMatch.finished)
        return;
    const elapsed = Math.max(0, (Date.now() - state.dotsMatch.turnStartedAt) / 1000);
    state.dotsTimeLeft = Math.max(0, state.DOTS_TURN_SECONDS - elapsed);
    const percent = Math.max(0, Math.min(100, (state.dotsTimeLeft / state.DOTS_TURN_SECONDS) * 100));
    const timerFill = document.getElementById("dotsTimerFill");
    timerFill.style.direction = "ltr";
    timerFill.style.transform = "none";
    timerFill.style.width = `${percent}%`;
    timerFill.style.marginLeft = "0";
    timerFill.style.marginRight = "auto";
    document.getElementById("dotsTimerText").textContent = state.persianDigits(Math.ceil(state.dotsTimeLeft));
    const turnKey = String(state.dotsMatch.turnStartedAt);
    if (state.dotsTimeLeft <= 0 && !state.onlineMatchBusy && state.onlineMatchId && state.expiringTurnStartedAt !== turnKey) {
        state.onlineMatchBusy = true;
        state.expiringTurnStartedAt = turnKey;
        state.gameSupabase.rpc("expire_dots_turn", { p_match_id: state.onlineMatchId })
            .then(({ data, error }) => {
                if (!error && data) {
                    state.applyOnlineMatch(data);
                } else {
                    state.expiringTurnStartedAt = null;
                }
            })
            .catch(() => {
                state.expiringTurnStartedAt = null;
            })
            .finally(() => {
                state.onlineMatchBusy = false;
            });
    }
};

state.resetDotsTimer = function () {
    state.stopDotsTimer();
    const timerFill = document.getElementById("dotsTimerFill");
    timerFill.style.transition = "none";
    timerFill.style.width = "100%";
    timerFill.style.transform = "none";
    timerFill.style.marginLeft = "0";
    timerFill.style.marginRight = "auto";
    timerFill.offsetWidth;
    timerFill.style.transition = "width .05s linear";
    state.updateDotsTimer();
    state.dotsTimerInterval = setInterval(state.updateDotsTimer, 50);
};

state.startDotsTurn = function () {
    state.updateDotsHeader();
    state.resetDotsTimer();
};

state.renderDotsBoard = function () {
    const size = state.dotsMatch.size;
    const trackCount = size * 2 + 1;
    state.gameGrid.innerHTML = "";
    const tracks = `repeat(${trackCount}, minmax(0, 1fr))`;
    state.gameGrid.style.gridTemplateColumns = tracks;
    state.gameGrid.style.gridTemplateRows = tracks;
    for (let row = 0; row < trackCount; row++) {
        for (let column = 0; column < trackCount; column++) {
            if (row % 2 === 0 && column % 2 === 0) {
                const dot = document.createElement("span");
                dot.className = "dots-board-dot";
                dot.setAttribute("aria-hidden", "true");
                state.gameGrid.appendChild(dot);
            }
            else if (row % 2 === 0 && column % 2 === 1) {
                state.createDotsEdge("h", row / 2, (column - 1) / 2);
            }
            else if (row % 2 === 1 && column % 2 === 0) {
                state.createDotsEdge("v", (row - 1) / 2, column / 2);
            }
            else {
                const box = document.createElement("div");
                box.className = "dots-board-box";
                box.dataset.box = `${(row - 1) / 2}-${(column - 1) / 2}`;
                state.gameGrid.appendChild(box);
            }
        }
    }
    Object.entries(state.dotsMatch.edges).forEach(([key, owner]) => {
        const edge = state.gameGrid.querySelector(`[data-edge="${key}"]`);
        if (!edge)
            return;
        const isGuestOwner = owner === state.dotsMatch.players[0].id;
        edge.classList.add("taken", isGuestOwner ? "line-guest" : "line-host");
        edge.disabled = true;
    });
    Object.entries(state.dotsMatch.boxes).forEach(([key, owner]) => {
        const box = state.gameGrid.querySelector(`[data-box="${key}"]`);
        if (!box)
            return;
        box.classList.add(owner === state.dotsMatch.players[0].id ? "claimed-guest" : "claimed-host");
    });
    state.gameGrid.querySelectorAll(".dots-board-edge:not(.taken)").forEach(edge => {
        edge.disabled = state.dotsMatch.finished;
        edge.setAttribute("aria-disabled", String(state.dotsMatch.finished));
    });
};

state.gameGrid.addEventListener("click", event => {
    const edge = event.target.closest(".dots-board-edge");
    if (!edge || !state.gameGrid.contains(edge))
        return;
    state.playDotsEdge(edge);
});

state.createDotsEdge = function (direction, row, column) {
    const edge = document.createElement("button");
    edge.type = "button";
    edge.className = `dots-board-edge edge-${direction}`;
    edge.dataset.edge = `${direction}-${row}-${column}`;
    edge.setAttribute("aria-label", "کشیدن خط");
    state.gameGrid.appendChild(edge);
};

state.applyOnlineMatch = function (row) {
    if (!row || row.id !== state.onlineMatchId)
        return;
    const oldTurn = state.dotsMatch?.turnStartedAt;
    const oldMatchId = state.dotsMatch?.id;
    const guestId = row.guest_id;
    const hostId = row.host_id;
    const guest = { id: guestId, name: row.guest_name || "میهمان", avatar: row.guest_avatar_url, score: Number(row.guest_score || 0), chances: Number(row.guest_chances ?? 3) };
    const host = { id: hostId, name: row.host_name || "میزبان", avatar: row.host_avatar_url, score: Number(row.host_score || 0), chances: Number(row.host_chances ?? 3) };
    const turnStartedAt = new Date(row.turn_started_at || Date.now()).getTime();
    state.dotsMatch = {
        id: row.id,
        size: row.size,
        currentPlayer: row.current_player_id === guestId ? 0 : 1,
        finished: row.status === "finished",
        edges: row.edges || {},
        boxes: row.boxes || {},
        players: [guest, host],
        turnStartedAt,
        chatLockedBy: row.chat_locked_by || null
    };
    state.chatLockOwner = state.dotsMatch.chatLockedBy;
    state.updateChatLockUI();
    if (oldTurn !== turnStartedAt || !state.gameGrid.children.length)
        state.renderDotsBoard();
    else {
        Object.entries(state.dotsMatch.edges).forEach(([key, owner]) => {
            const edge = state.gameGrid.querySelector(`[data-edge="${key}"]`);
            if (!edge)
                return;
            const isGuestOwner = owner === state.dotsMatch.players[0].id;
            edge.classList.add("taken", isGuestOwner ? "line-guest" : "line-host");
            edge.disabled = true;
        });
        Object.entries(state.dotsMatch.boxes).forEach(([key, owner]) => {
            const box = state.gameGrid.querySelector(`[data-box="${key}"]`);
            if (box)
                box.classList.add(owner === state.dotsMatch.players[0].id ? "claimed-guest" : "claimed-host");
        });
        state.gameGrid.querySelectorAll(".dots-board-edge:not(.taken)").forEach(edge => {
            edge.disabled = state.dotsMatch.finished;
            edge.setAttribute("aria-disabled", String(edge.disabled));
        });
    }
    state.updateDotsHeader();
    state.updateChatOpponentHeader();
    if (state.dotsMatch.finished) {
        state.stopDotsTimer();
        state.stopMatchPolling();
        const fee = Math.max(0, Number(row.entry_fee || 0));
        const isDraw = !row.winner_id;
        const isWinner = String(row.winner_id) === String(state.localPlayerId);
        const winnerName = row.winner_id ? (String(row.winner_id) === String(hostId) ? host.name : guest.name) : null;
        const loserName = row.winner_id ? (String(row.winner_id) === String(hostId) ? guest.name : host.name) : null;
        const localPrize = isDraw ? fee : isWinner ? fee * 2 : fee;
        const resultTitle = isDraw ? "مساوی!" : isWinner ? "پیروزی!" : "شکست!";
        const rewardLine = isWinner
            ? `+${state.persianDigits(localPrize)}`
            : isDraw
                ? `${state.persianDigits(localPrize)}+`
                : `-${localPrize}`;
        state.gameInstruction.textContent = "بازی به پایان رسید.";
        if (!state.gameScreen.dataset.resultShown) {
            state.gameScreen.dataset.resultShown = "1";
            state.gameSupabase.from("profiles").select("*").eq("id", state.localPlayerId).maybeSingle().then(({ data: profile }) => {
                if (profile) {
                    state.currentProfile = profile;
                    state.balance = Number(profile.coins);
                    state.updateBalanceDisplays();
                    state.renderProfileStats(profile);
                }
            });
            state.showDialog(resultTitle, rewardLine, state.showHome);
            state.dialogOk.textContent = "برگشت به خانه";
            state.dialogMessage.classList.add("dots-result-reward");
            state.dialogMessage.innerHTML = `<span dir="ltr">${rewardLine}</span><img src="icons/coin-gold.png" alt="سکه">`;
        }
    }
    else {
        state.gameScreen.dataset.resultShown = "";
        if (oldMatchId !== row.id || oldTurn !== turnStartedAt || !state.dotsTimerInterval)
            state.resetDotsTimer();
    }
};

state.playDotsEdge = async function (edge) {
    if (!state.dotsMatch || state.dotsMatch.finished || edge.disabled || state.onlineMatchBusy)
        return;
    if (!state.onlineMatchId || !state.gameSupabase) {
        state.showDialog("اتصال برقرار نیست", "برای ثبت حرکت، اتصال بازی را بررسی کن.");
        return;
    }
    const currentPlayerId = String(state.dotsMatch.players[state.dotsMatch.currentPlayer].id);
    if (currentPlayerId !== String(state.localPlayerId)) {
        state.showDialog("خطا", "برای کشیدن خط باید منتظر نوبت خودت بمانی.");
        return;
    }

    const edgeKey = edge.dataset.edge;
    const ownerClass = currentPlayerId === String(state.dotsMatch.players[0].id) ? "line-guest" : "line-host";
    edge.classList.add("taken", ownerClass, "is-pending");
    edge.disabled = true;
    edge.setAttribute("aria-disabled", "true");
    edge.setAttribute("data-pending", "true");
    state.onlineMatchBusy = true;

    try {
        const { data, error } = await state.gameSupabase.rpc("make_dots_move", {
            p_match_id: state.onlineMatchId,
            p_edge_key: edgeKey
        });

        if (error) {
            console.error("DOTS MOVE RPC ERROR", {
                function: "make_dots_move",
                matchId: state.onlineMatchId,
                edgeKey,
                code: error.code,
                message: error.message,
                details: error.details,
                hint: error.hint
            });
            await state.refreshOnlineMatch();
            const serverOwner = state.dotsMatch?.edges?.[edgeKey];
            if (serverOwner) {
                state.renderDotsBoard();
                return;
            }
            edge.classList.remove("taken", "line-guest", "line-host", "is-pending");
            edge.removeAttribute("data-pending");
            edge.disabled = false;
            edge.setAttribute("aria-disabled", "false");

            if (error.message?.includes("not_your_turn") || error.message?.includes("edge_taken")) {
                state.renderDotsBoard();
                return;
            }
            if (error.message?.includes("turn_expired")) {
                const result = await state.gameSupabase.rpc("expire_dots_turn", { p_match_id: state.onlineMatchId });
                if (result.data)
                    state.applyOnlineMatch(result.data);
                else
                    await state.refreshOnlineMatch();
                return;
            }
            state.renderDotsBoard();
            state.showDialog("خطای ثبت حرکت", error.message || "Supabase حرکت را ثبت نکرد. لطفاً خطا را بررسی کن.");
            return;
        }

        if (data) {
            edge.classList.remove("is-pending");
            edge.removeAttribute("data-pending");
            state.applyOnlineMatch(data);
            state.renderDotsBoard();
        }
        else {
            edge.classList.remove("taken", "line-guest", "line-host", "is-pending");
            edge.removeAttribute("data-pending");
            edge.disabled = false;
            edge.setAttribute("aria-disabled", "false");
            await state.refreshOnlineMatch();
        }
    }
    catch (error) {
        console.error("DOTS MOVE NETWORK ERROR", error);
        await state.refreshOnlineMatch();
        const latestOwner = state.dotsMatch?.edges?.[edgeKey];
        if (!latestOwner) {
            edge.classList.remove("taken", "line-guest", "line-host", "is-pending");
            edge.removeAttribute("data-pending");
            edge.disabled = false;
            edge.setAttribute("aria-disabled", "false");
        }
        state.showDialog("خطای ارتباط", "ارتباط با بازی برقرار نشد. وضعیت حرکت دوباره بررسی شد.");
    }
    finally {
        state.onlineMatchBusy = false;
    }
};

state.sendDotsHeartbeat = async function () {
    if (!state.onlineMatchId || !state.gameSupabase || state.dotsMatch?.finished)
        return;
    await state.gameSupabase.rpc("touch_dots_presence", { p_match_id: state.onlineMatchId });
};

state.refreshOnlineMatch = async function () {
    if (!state.onlineMatchId || !state.gameSupabase)
        return;
    const { data, error } = await state.gameSupabase.rpc("check_dots_presence", { p_match_id: state.onlineMatchId });
    if (!error && data) {
        state.applyOnlineMatch(data);
        return;
    }
    const fallback = await state.gameSupabase.from("dots_matches").select("*").eq("id", state.onlineMatchId).maybeSingle();
    if (!fallback.error && fallback.data)
        state.applyOnlineMatch(fallback.data);
};

state.enterOnlineMatch = async function (row) {
    state.stopMatchPolling();
    if (state.matchFoundInterval) clearInterval(state.matchFoundInterval);
    state.matchFoundInterval = null;
    state.matchFoundRowId = null;
    state.matchmakingScreen.classList.add("hidden");
    state.appShell.classList.remove("matchmaking-active");
    state.onlineMatchId = row.id;
    state.matchmakingId = null;
    state.localPlayerId = state.currentProfile.id;
    state.gameScreen.dataset.resultShown = "";
    state.gameScreen.classList.remove("hidden");
    state.appShell.classList.add("game-active");
    if (!state.gameBackGuardActive) {
        history.pushState({ dotsGameGuard: true }, "", location.href);
        state.gameBackGuardActive = true;
    }
    state.applyOnlineMatch(row);
    state.renderedChatIds.clear();
    state.chatMessages.length = 0;
    state.chatHistory.innerHTML = "";
    state.chatLiveMessages.innerHTML = "";
    state.matchChannel = state.gameSupabase.channel(`dots-match-${row.id}`)
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "dots_matches", filter: `id=eq.${row.id}` }, payload => state.applyOnlineMatch(payload.new))
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "dots_match_messages", filter: `match_id=eq.${row.id}` }, payload => state.renderOnlineChatMessage(payload.new))
        .subscribe();
    state.loadOnlineChatHistory(row.id);
    await state.sendDotsHeartbeat();
    state.matchHeartbeat = setInterval(state.sendDotsHeartbeat, 5000);
    state.matchPoll = setInterval(state.refreshOnlineMatch, 1800);
    const { data: profile } = await state.gameSupabase.from("profiles").select("coins").eq("id", state.currentProfile.id).maybeSingle();
    if (profile) {
        state.balance = Number(profile.coins);
        state.updateBalanceDisplays();
    }
};

state.sendMatchmakingHeartbeat = async function () {
    if (!state.matchmakingId || !state.gameSupabase || !state.currentProfile)
        return;
    try {
        const { error } = await state.gameSupabase.rpc("touch_dots_presence", { p_match_id: state.matchmakingId });
        if (error) console.error("DOTS MATCHMAKING HEARTBEAT ERROR", error);
    } catch (error) {
        console.error("DOTS MATCHMAKING HEARTBEAT NETWORK ERROR", error);
    }
};

state.matchmakingJoinBusy = false;

state.joinMatchmakingQueue = async function () {
    if (state.matchmakingJoinBusy || !state.gameSupabase || !state.currentProfile)
        return;
    state.matchmakingJoinBusy = true;
    try {
        const { data, error } = await state.gameSupabase.rpc("join_dots_queue", {
            p_size: state.selectedSize,
            p_entry_fee: state.selectedCost
        });
        if (error || !data) {
            console.error("DOTS MATCHMAKING JOIN ERROR", {
                function: "join_dots_queue",
                parameters: { p_size: state.selectedSize, p_entry_fee: state.selectedCost },
                code: error?.code,
                message: error?.message,
                details: error?.details,
                hint: error?.hint,
                data
            });
            if (error?.message?.includes("insufficient_coins")) {
                state.stopMatchPolling();
                state.matchmakingId = null;
                state.showHome();
                state.showDialog("سکه کافی نیست", "برای ورود به این مسابقه سکه کافی نداری.");
                return;
            }
            document.getElementById("matchmakingStatus").textContent = "در حال جستجوی حریف...";
            return;
        }
        state.matchmakingId = data.id;
        await state.sendMatchmakingHeartbeat();
        if (data.status === "active") {
            state.showMatchFound(data);
            return;
        }
        document.getElementById("matchmakingStatus").textContent = "در حال جستجوی حریف...";
    } catch (error) {
        console.error("DOTS MATCHMAKING JOIN NETWORK ERROR", error);
    }
    finally {
        state.matchmakingJoinBusy = false;
    }
};

state.pollMatchmaking = async function () {
    if (!state.matchmakingId) {
        await state.joinMatchmakingQueue();
        return;
    }
    const { data, error } = await state.gameSupabase.from("dots_matches").select("*").eq("id", state.matchmakingId).maybeSingle();
    if (error) {
        console.error("DOTS MATCHMAKING POLL ERROR", {
            matchId: state.matchmakingId,
            code: error.code,
            message: error.message,
            details: error.details,
            hint: error.hint
        });
        document.getElementById("matchmakingStatus").textContent = "در حال جستجوی حریف...";
        return;
    }
    if (data?.status === "active") {
        state.showMatchFound(data);
        return;
    }
    if (!data || data.status === "cancelled") {
        state.matchmakingId = null;
        document.getElementById("matchmakingStatus").textContent = "در حال جستجوی حریف...";
        await state.joinMatchmakingQueue();
    }
};

state.startGame = async function () {
    if (!state.backendReady || !state.currentProfile) {
        state.showDialog("اتصال برقرار نیست", "برای شروع بازی، اتصال دیتابیس را بررسی کن.");
        return;
    }
    state.showMatchmaking("host");
    state.matchmakingId = null;
    const cancel = document.getElementById("cancelMatchmakingButton");
    cancel.hidden = false;
    cancel.disabled = false;
    cancel.textContent = "انصراف";
    if (state.matchmakingPoll)
        clearInterval(state.matchmakingPoll);
    state.matchmakingPoll = setInterval(state.pollMatchmaking, 1200);
    if (state.matchmakingHeartbeat)
        clearInterval(state.matchmakingHeartbeat);
    state.matchmakingHeartbeat = setInterval(state.sendMatchmakingHeartbeat, 4000);
    await state.joinMatchmakingQueue();
};

state.cancelMatchmaking = async function () {
    const id = state.matchmakingId;
    state.stopMatchPolling();
    state.matchmakingId = null;
    document.getElementById("cancelMatchmakingButton").disabled = false;
    document.getElementById("cancelMatchmakingButton").textContent = "انصراف";
    state.matchmakingScreen.classList.add("hidden");
    state.showHome();
    if (id)
        await state.gameSupabase.rpc("cancel_dots_queue", { p_match_id: id });
};

document.getElementById("cancelMatchmakingButton").addEventListener("click", state.cancelMatchmaking);
state.restartDotsMatch = function () {
    state.showDialog("بازی آنلاین", "برای شروع دوباره، از صفحه خانه دوباره حریف پیدا کن.");
};
