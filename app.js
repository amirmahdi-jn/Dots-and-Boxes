const userNameElement = document.getElementById("userName");
const profileOverlay = document.getElementById("profileOverlay");
const profileNameInput = document.getElementById("profileNameInput");
const profileNameActions = document.getElementById("profileNameActions");
const profileDisplayName = document.getElementById("profileDisplayName");
const profileAvatarImage = document.getElementById("profileAvatarImage");
const headerAvatarImage = document.getElementById("headerAvatarImage");
let currentProfile = null;
let backendReady = false;

function createUserName() {
  const characters = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  const values = new Uint8Array(3);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(values);
    for (const value of values) suffix += characters[value % characters.length];
  } else {
    for (let index = 0; index < 3; index++) suffix += characters[Math.floor(Math.random() * characters.length)];
  }
  return `User.${suffix}`;
}

function applyProfile(profile) {
  currentProfile = profile;
  userNameElement.textContent = profile.username;
  profileNameInput.value = profile.username;
  profileDisplayName.textContent = profile.username;
  if (profile.avatar_url) {
    profileAvatarImage.src = profile.avatar_url;
    headerAvatarImage.src = profile.avatar_url;
  }
  balance = Number(profile.coins);
  wheelCooldownUntil = profile.wheel_cooldown_until ? new Date(profile.wheel_cooldown_until).getTime() : 0;
  updateBalanceDisplays();
  updateWheelTimer();
}

function openProfile() {
  if (homeScreen.classList.contains("hidden")) return;
  profileOverlay.classList.remove("hidden");
  profileNameInput.value = userNameElement.textContent;
  profileDisplayName.textContent = userNameElement.textContent;
}

function closeProfile() {
  profileOverlay.classList.add("hidden");
  profileNameInput.readOnly = true;
  profileNameActions.classList.add("hidden");
  document.getElementById("profileNameEditButton").classList.remove("hidden");
}

document.getElementById("profileOpenButton").addEventListener("click", openProfile);
userNameElement.addEventListener("click", openProfile);
document.getElementById("profileCloseButton").addEventListener("click", closeProfile);
profileOverlay.addEventListener("click", event => {
  if (event.target === profileOverlay) closeProfile();
});
document.getElementById("profileCameraButton").addEventListener("click", () => {
  document.getElementById("profileImageInput").click();
});
document.getElementById("profileImageInput").addEventListener("change", async event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showDialog("فایل نامعتبر", "لطفاً یک تصویر انتخاب کن.");
    event.target.value = "";
    return;
  }
  if (!backendReady || !currentProfile) {
    showDialog("اتصال برقرار نیست", "برای ذخیره تصویر، ابتدا اتصال دیتابیس را بررسی کن.");
    event.target.value = "";
    return;
  }
  try {
    const path = `${currentProfile.id}/avatar-${Date.now()}`;
    const { error: uploadError } = await window.gameSupabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
    if (uploadError) throw uploadError;
    const { data } = window.gameSupabase.storage.from("avatars").getPublicUrl(path);
    const { error: updateError } = await window.gameSupabase.from("profiles").update({ avatar_url: data.publicUrl, updated_at: new Date().toISOString() }).eq("id", currentProfile.id);
    if (updateError) throw updateError;
    currentProfile.avatar_url = data.publicUrl;
    profileAvatarImage.src = data.publicUrl;
    headerAvatarImage.src = data.publicUrl;
  } catch (error) {
    showDialog("ذخیره تصویر ناموفق", "ذخیره تصویر انجام نشد. اتصال و تنظیمات دیتابیس را بررسی کن.");
  }
  event.target.value = "";
});
document.getElementById("profileNameEditButton").addEventListener("click", () => {
  profileNameInput.readOnly = false;
  profileNameInput.focus();
  profileNameInput.select();
  profileNameActions.classList.remove("hidden");
  document.getElementById("profileNameEditButton").classList.add("hidden");
});
document.getElementById("profileNameSaveButton").addEventListener("click", async () => {
  const newName = profileNameInput.value.trim();
  if (!newName || newName.length > 24) {
    showDialog("نام نامعتبر", "نام کاربری نمی‌تواند خالی باشد.");
    return;
  }
  if (!backendReady || !currentProfile) {
    showDialog("اتصال برقرار نیست", "برای ذخیره نام، ابتدا اتصال دیتابیس را بررسی کن.");
    return;
  }
  const { error } = await window.gameSupabase.from("profiles").update({ username: newName, updated_at: new Date().toISOString() }).eq("id", currentProfile.id);
  if (error) {
    showDialog("ذخیره نام ناموفق", "تغییر نام کاربری ذخیره نشد.");
    return;
  }
  currentProfile.username = newName;
  userNameElement.textContent = newName;
  profileDisplayName.textContent = newName;
  profileNameInput.value = newName;
  profileNameInput.readOnly = true;
  profileNameActions.classList.add("hidden");
  document.getElementById("profileNameEditButton").classList.remove("hidden");
});
document.getElementById("profileNameCancelButton").addEventListener("click", () => {
  profileNameInput.value = userNameElement.textContent;
  profileNameInput.readOnly = true;
  profileNameActions.classList.add("hidden");
  document.getElementById("profileNameEditButton").classList.remove("hidden");
});

const sizeCards = [...document.querySelectorAll(".size-card")];
const balanceElement = document.getElementById("coinBalance");
const homeScreen = document.getElementById("homeScreen");
const gameScreen = document.getElementById("gameScreen");
const matchmakingScreen = document.getElementById("matchmakingScreen");
const sectionScreen = document.getElementById("sectionScreen");
const sectionTitle = document.getElementById("sectionTitle");
const shopScreen = document.getElementById("shopScreen");
const wheelScreen = document.getElementById("wheelScreen");
const wheelBalanceElement = document.getElementById("wheelCoinBalance");
const wheelTimerElement = document.getElementById("wheelTimer");
const wheelSpinButton = document.getElementById("wheelSpinButton");
const wheelRotor = document.getElementById("wheelRotor");
const appShell = document.querySelector(".app-shell");
const shopBalanceElement = document.getElementById("shopCoinBalance");
const startButton = document.getElementById("startButton");
const gameGrid = document.getElementById("gameGrid");
const gameInstruction = document.getElementById("gameInstruction");
const overlay = document.getElementById("dialogOverlay");
const dialogTitle = document.getElementById("dialogTitle");
const dialogMessage = document.getElementById("dialogMessage");
const dialogOk = document.getElementById("dialogOk");
const dialogCancel = document.getElementById("dialogCancel");
let dialogCancelAction = null;

let balance = 0;
let selectedSize = 4;
let selectedCost = 25;
let dotsMatch = null;
let dotsTimerInterval = null;
let dotsTurnStartedAt = 0;
let dotsTimeLeft = 15;
let wheelCooldownUntil = 0;
let wheelIsSpinning = false;
let wheelTimerInterval = null;
let gameBackGuardActive = false;
let matchmakingId = null;
let matchmakingPoll = null;
let matchPoll = null;
let matchChannel = null;
let onlineMatchId = null;
let onlineMatchBusy = false;
let localPlayerId = null;
const renderedChatIds = new Set();

const persianDigits = value => String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit]);

function updateBalanceDisplays() {
  const formattedBalance = persianDigits(balance);
  balanceElement.textContent = formattedBalance;
  shopBalanceElement.textContent = formattedBalance;
  wheelBalanceElement.textContent = formattedBalance;
}

updateBalanceDisplays();

function showDialog(title, message) {
  dialogTitle.textContent = title;
  dialogMessage.textContent = message;
  dialogOk.textContent = "باشه";
  dialogCancel.classList.add("hidden");
  dialogCancelAction = null;
  overlay.classList.remove("hidden");
}

function showConfirmDialog(title, message, onConfirm) {
  dialogTitle.textContent = title;
  dialogMessage.textContent = message;
  dialogOk.textContent = "ترک کردن";
  dialogCancel.textContent = "ادامه دادن";
  dialogCancel.classList.remove("hidden");
  dialogCancelAction = onConfirm;
  overlay.classList.remove("hidden");
}

function closeDialog() {
  overlay.classList.add("hidden");
  dialogCancelAction = null;
}

dialogOk.addEventListener("click", () => {
  const action = dialogCancelAction;
  closeDialog();
  if (action) action();
});
dialogCancel.addEventListener("click", closeDialog);

overlay.addEventListener("click", event => {
  if (event.target === overlay) closeDialog();
});

sizeCards.forEach(card => {
  card.addEventListener("click", () => {
    sizeCards.forEach(item => {
      item.classList.remove("selected");
      item.setAttribute("aria-pressed", "false");
    });

    card.classList.add("selected");
    card.setAttribute("aria-pressed", "true");
    selectedSize = Number(card.dataset.size);
    selectedCost = Number(card.dataset.cost);
  });
});

function showSection(title) {
  stopDotsTimer();
  matchmakingScreen.classList.add("hidden");
  appShell.classList.remove("game-active");
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  appShell.classList.remove("shop-open", "wheel-open");
  sectionScreen.classList.remove("hidden");
  sectionTitle.textContent = title;
}

function showShop() {
  stopDotsTimer();
  matchmakingScreen.classList.add("hidden");
  appShell.classList.remove("game-active", "matchmaking-active");
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  shopScreen.classList.remove("hidden");
  appShell.classList.remove("wheel-open");
  appShell.classList.add("shop-open");
  updateBalanceDisplays();
}


function formatWheelTime(milliseconds) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map(value => String(value).padStart(2, "0")).join(":");
}

function updateWheelTimer() {
  const remaining = wheelCooldownUntil - Date.now();
  wheelTimerElement.textContent = formatWheelTime(remaining);
  const available = remaining <= 0;
  wheelSpinButton.disabled = !available || wheelIsSpinning;
  wheelSpinButton.textContent = wheelIsSpinning ? "در حال چرخش..." : available ? "بچرخون" : "منتظر بمون";
}

function showWheel() {
  stopDotsTimer();
  matchmakingScreen.classList.add("hidden");
  appShell.classList.remove("game-active", "matchmaking-active");
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.remove("hidden");
  appShell.classList.remove("shop-open");
  appShell.classList.add("wheel-open");
  updateBalanceDisplays();
  updateWheelTimer();
  if (wheelTimerInterval) clearInterval(wheelTimerInterval);
  wheelTimerInterval = setInterval(updateWheelTimer, 1000);
}

function spinWheel() {
  if (wheelIsSpinning || Date.now() < wheelCooldownUntil) return;

  if (!backendReady) {
    showDialog("اتصال برقرار نیست", "برای استفاده از گردونه، اتصال دیتابیس را بررسی کن.");
    return;
  }
  wheelIsSpinning = true;
  wheelSpinButton.disabled = true;
  wheelSpinButton.textContent = "در حال چرخش...";
  window.gameSupabase.rpc("claim_my_wheel_prize").then(({ data, error }) => {
    if (error) throw error;
    const prizes = [10, 60, 20, 70, 30, 80, 40, 90, 50, 100];
    const selectedIndex = prizes.indexOf(Number(data.prize));
    const finalRotation = ((10 - selectedIndex) % 10) * 36;
    const currentRotation = Number(wheelRotor.dataset.rotation || 0);
    const currentNormalized = ((currentRotation % 360) + 360) % 360;
    const extraRotation = (finalRotation - currentNormalized + 360) % 360;
    const targetRotation = currentRotation + 360 * 6 + extraRotation;
    wheelRotor.style.transform = `rotate(${targetRotation}deg)`;
    wheelRotor.dataset.rotation = String(targetRotation);
    window.setTimeout(() => {
      balance = Number(data.coins);
      wheelCooldownUntil = new Date(data.cooldown_until).getTime();
      updateBalanceDisplays();
      wheelIsSpinning = false;
      updateWheelTimer();
      showDialog("تبریک!", `شما ${persianDigits(data.prize)} سکه برنده شدی.`);
    }, 4300);
  }).catch(() => {
    wheelIsSpinning = false;
    updateWheelTimer();
    showDialog("خطا", "دریافت جایزه انجام نشد. لطفاً اتصال دیتابیس را بررسی کن.");
  });
}

wheelSpinButton.addEventListener("click", spinWheel);

const DOTS_TURN_SECONDS = 15;
const DOTS_PLAYER_COLORS = ["#f1263d", "#0878f9"];

function stopDotsTimer() {
  if (dotsTimerInterval) {
    clearInterval(dotsTimerInterval);
    dotsTimerInterval = null;
  }
}

function stopMatchPolling() {
  if (matchmakingPoll) clearInterval(matchmakingPoll);
  if (matchPoll) clearInterval(matchPoll);
  matchmakingPoll = null;
  matchPoll = null;
  if (matchChannel) {
    window.gameSupabase.removeChannel(matchChannel);
    matchChannel = null;
  }
}

function dotsPlayerName(index) {
  return dotsMatch?.players?.[index]?.name || (index === 0 ? "میهمان" : "میزبان");
}

function setSearchPlayer(side, name, avatar) {
  document.getElementById(`search${side}Name`).textContent = name || "؟؟؟؟؟";
  const image = document.getElementById(`search${side}Avatar`);
  image.src = avatar || "icons/profile.png";
}

function showMatchmaking(role) {
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  matchmakingScreen.classList.remove("hidden");
  appShell.classList.remove("game-active", "shop-open", "wheel-open");
  appShell.classList.add("matchmaking-active");
  const me = currentProfile;
  if (role === "host") {
    setSearchPlayer("Left", "؟؟؟؟؟", null);
    setSearchPlayer("Right", me.username, me.avatar_url);
  } else {
    setSearchPlayer("Left", me.username, me.avatar_url);
    setSearchPlayer("Right", "؟؟؟؟؟", null);
  }
  document.getElementById("matchmakingStatus").textContent = "در حال جستجوی حریف...";
}

function showHome() {
  stopDotsTimer();
  stopMatchPolling();
  if (matchmakingId && window.gameSupabase) {
    window.gameSupabase.rpc("cancel_dots_queue", { p_match_id: matchmakingId }).catch(() => {});
  }
  matchmakingId = null;
  onlineMatchId = null;
  matchmakingScreen.classList.add("hidden");
  appShell.classList.remove("game-active", "matchmaking-active");
  homeScreen.classList.remove("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  appShell.classList.remove("shop-open", "wheel-open");
}

function updateDotsHeader() {
  if (!dotsMatch) return;
  const [guest, host] = dotsMatch.players;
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
  const currentId = dotsMatch.players[dotsMatch.currentPlayer].id;
  firstName.textContent = currentId === localPlayerId && guest.id === localPlayerId ? "نوبت شماست" : currentId === guest.id ? "نوبت حریف" : guest.name;
  secondName.textContent = currentId === localPlayerId && host.id === localPlayerId ? "نوبت شماست" : currentId === host.id ? "نوبت حریف" : host.name;
  firstName.classList.toggle("turn-announcement", currentId === guest.id);
  secondName.classList.toggle("turn-announcement", currentId === host.id);
  document.getElementById("playerOneScore").textContent = persianDigits(guest.score);
  document.getElementById("playerTwoScore").textContent = persianDigits(host.score);
  document.getElementById("dotsScoreTotal").textContent = `${persianDigits(guest.score)} - ${persianDigits(host.score)}`;
  document.getElementById("playerOneTurn").textContent = "";
  document.getElementById("playerTwoTurn").textContent = "";
  document.getElementById("playerOneCard").classList.toggle("is-active", dotsMatch.currentPlayer === 0);
  document.getElementById("playerTwoCard").classList.toggle("is-active", dotsMatch.currentPlayer === 1);
  [0, 1].forEach(index => {
    const hearts = document.getElementById(index === 0 ? "playerOneHearts" : "playerTwoHearts");
    const chances = dotsMatch.players[index].chances;
    [...hearts.children].forEach((heart, heartIndex) => heart.classList.toggle("lost", heartIndex >= chances));
  });
}

function updateDotsTimer() {
  if (!dotsMatch || dotsMatch.finished) return;
  const elapsed = Math.max(0, (Date.now() - dotsMatch.turnStartedAt) / 1000);
  dotsTimeLeft = Math.max(0, DOTS_TURN_SECONDS - elapsed);
  const percent = (dotsTimeLeft / DOTS_TURN_SECONDS) * 100;
  document.getElementById("dotsTimerFill").style.width = `${percent}%`;

  if (dotsTimeLeft <= 0 && !onlineMatchBusy && onlineMatchId) {
    onlineMatchBusy = true;
    window.gameSupabase.rpc("expire_dots_turn", { p_match_id: onlineMatchId })
      .then(({ data, error }) => { if (!error && data) applyOnlineMatch(data); })
      .finally(() => { onlineMatchBusy = false; });
  }
}

function resetDotsTimer() {
  updateDotsTimer();
  stopDotsTimer();
  dotsTimerInterval = setInterval(updateDotsTimer, 150);
}

function startDotsTurn() {
  updateDotsHeader();
  resetDotsTimer();
}

function renderDotsBoard() {
  const size = dotsMatch.size;
  const trackCount = size * 2 + 1;
  gameGrid.innerHTML = "";
  const tracks = `repeat(${trackCount}, minmax(0, 1fr))`;
  gameGrid.style.gridTemplateColumns = tracks;
  gameGrid.style.gridTemplateRows = tracks;
  for (let row = 0; row < trackCount; row++) {
    for (let column = 0; column < trackCount; column++) {
      if (row % 2 === 0 && column % 2 === 0) {
        const dot = document.createElement("span");
        dot.className = "dots-board-dot";
        dot.setAttribute("aria-hidden", "true");
        gameGrid.appendChild(dot);
      } else if (row % 2 === 0 && column % 2 === 1) {
        createDotsEdge("h", row / 2, (column - 1) / 2);
      } else if (row % 2 === 1 && column % 2 === 0) {
        createDotsEdge("v", (row - 1) / 2, column / 2);
      } else {
        const box = document.createElement("div");
        box.className = "dots-board-box";
        box.dataset.box = `${(row - 1) / 2}-${(column - 1) / 2}`;
        gameGrid.appendChild(box);
      }
    }
  }
  Object.entries(dotsMatch.edges).forEach(([key, owner]) => {
    const edge = gameGrid.querySelector(`[data-edge="${key}"]`);
    if (!edge) return;
    const isLocalOwner = owner === localPlayerId;
    edge.classList.add("taken", isLocalOwner ? "line-one" : "line-two");
    edge.disabled = true;
  });
  Object.entries(dotsMatch.boxes).forEach(([key, owner]) => {
    const box = gameGrid.querySelector(`[data-box="${key}"]`);
    if (!box) return;
    box.classList.add(owner === localPlayerId ? "claimed-one" : "claimed-two");
  });
  const isMyTurn = dotsMatch.players[dotsMatch.currentPlayer].id === localPlayerId;
  gameGrid.querySelectorAll(".dots-board-edge:not(.taken)").forEach(edge => edge.disabled = !isMyTurn || dotsMatch.finished);
}

function createDotsEdge(direction, row, column) {
  const edge = document.createElement("button");
  edge.type = "button";
  edge.className = `dots-board-edge edge-${direction}`;
  edge.dataset.edge = `${direction}-${row}-${column}`;
  edge.setAttribute("aria-label", "کشیدن خط");
  edge.addEventListener("click", () => playDotsEdge(edge));
  gameGrid.appendChild(edge);
}

function applyOnlineMatch(row) {
  if (!row || row.id !== onlineMatchId) return;
  const oldTurn = dotsMatch?.turnStartedAt;
  const guestId = row.guest_id;
  const hostId = row.host_id;
  const guest = { id: guestId, name: row.guest_name || "میهمان", avatar: row.guest_avatar_url, score: Number(row.guest_score || 0), chances: Number(row.guest_chances ?? 3) };
  const host = { id: hostId, name: row.host_name || "میزبان", avatar: row.host_avatar_url, score: Number(row.host_score || 0), chances: Number(row.host_chances ?? 3) };
  const turnStartedAt = new Date(row.turn_started_at || Date.now()).getTime();
  dotsMatch = {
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
  chatLockOwner = dotsMatch.chatLockedBy;
  updateChatLockUI();
  if (oldTurn !== turnStartedAt || !gameGrid.children.length) renderDotsBoard();
  else {
    Object.entries(dotsMatch.edges).forEach(([key, owner]) => {
      const edge = gameGrid.querySelector(`[data-edge="${key}"]`);
      if (!edge) return;
      const isLocalOwner = owner === localPlayerId;
      edge.classList.add("taken", isLocalOwner ? "line-one" : "line-two");
      edge.disabled = true;
    });
    Object.entries(dotsMatch.boxes).forEach(([key, owner]) => {
      const box = gameGrid.querySelector(`[data-box="${key}"]`);
      if (box) box.classList.add(owner === localPlayerId ? "claimed-one" : "claimed-two");
    });
    const isMyTurn = dotsMatch.players[dotsMatch.currentPlayer].id === localPlayerId;
    gameGrid.querySelectorAll(".dots-board-edge:not(.taken)").forEach(edge => edge.disabled = !isMyTurn || dotsMatch.finished);
  }
  updateDotsHeader();
  updateChatOpponentHeader();
  if (dotsMatch.finished) {
    stopDotsTimer();
    const winnerName = row.winner_id ? (row.winner_id === hostId ? host.name : guest.name) : null;
    gameInstruction.textContent = "بازی به پایان رسید.";
    if (!gameScreen.dataset.resultShown) {
      gameScreen.dataset.resultShown = "1";
      showDialog(winnerName ? "پایان بازی" : "بازی مساوی شد", winnerName ? `${winnerName} برنده شد.` : "بازی با نتیجه مساوی تمام شد.");
    }
  } else {
    gameScreen.dataset.resultShown = "";
    resetDotsTimer();
  }
}

async function playDotsEdge(edge) {
  if (!dotsMatch || dotsMatch.finished || edge.disabled || onlineMatchBusy) return;
  if (!onlineMatchId || !window.gameSupabase) return;
  if (dotsMatch.players[dotsMatch.currentPlayer].id !== localPlayerId) return;

  onlineMatchBusy = true;
  edge.disabled = true;
  try {
    const { data, error } = await window.gameSupabase.rpc("make_dots_move", {
      p_match_id: onlineMatchId,
      p_edge_key: edge.dataset.edge
    });

    if (error) {
      edge.disabled = false;
      if (error.message?.includes("not_your_turn") || error.message?.includes("edge_taken")) {
        await refreshOnlineMatch();
        return;
      }
      if (error.message?.includes("turn_expired")) {
        const result = await window.gameSupabase.rpc("expire_dots_turn", { p_match_id: onlineMatchId });
        if (result.data) applyOnlineMatch(result.data);
        return;
      }
      showDialog("خطا", "ثبت حرکت انجام نشد. دوباره تلاش کن.");
      return;
    }
    if (data) applyOnlineMatch(data);
    else edge.disabled = false;
  } catch (error) {
    edge.disabled = false;
    showDialog("خطای ارتباط", "ارتباط با بازی برقرار نشد. اتصال اینترنت را بررسی کن و دوباره تلاش کن.");
  } finally {
    onlineMatchBusy = false;
  }
}

async function refreshOnlineMatch() {
  if (!onlineMatchId || !window.gameSupabase) return;
  const { data, error } = await window.gameSupabase.from("dots_matches").select("*").eq("id", onlineMatchId).maybeSingle();
  if (!error && data) applyOnlineMatch(data);
}

async function enterOnlineMatch(row) {
  stopMatchPolling();
  matchmakingScreen.classList.add("hidden");
  appShell.classList.remove("matchmaking-active");
  onlineMatchId = row.id;
  matchmakingId = null;
  localPlayerId = currentProfile.id;
  gameScreen.dataset.resultShown = "";
  gameScreen.classList.remove("hidden");
  appShell.classList.add("game-active");
  if (!gameBackGuardActive) {
    history.pushState({ dotsGameGuard: true }, "", location.href);
    gameBackGuardActive = true;
  }
  applyOnlineMatch(row);
  renderedChatIds.clear();
  chatMessages.length = 0;
  chatHistory.innerHTML = "";
  chatLiveMessages.innerHTML = "";
  matchChannel = window.gameSupabase.channel(`dots-match-${row.id}`)
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "dots_matches", filter: `id=eq.${row.id}` }, payload => applyOnlineMatch(payload.new))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "dots_match_messages", filter: `match_id=eq.${row.id}` }, payload => renderOnlineChatMessage(payload.new))
    .subscribe();
  loadOnlineChatHistory(row.id);
  matchPoll = setInterval(refreshOnlineMatch, 1800);
  const { data: profile } = await window.gameSupabase.from("profiles").select("coins").eq("id", currentProfile.id).maybeSingle();
  if (profile) {
    balance = Number(profile.coins);
    updateBalanceDisplays();
  }
}

async function pollMatchmaking() {
  if (!matchmakingId) return;
  const { data, error } = await window.gameSupabase.from("dots_matches").select("*").eq("id", matchmakingId).maybeSingle();
  if (error) return;
  if (data?.status === "active") {
    await enterOnlineMatch(data);
  } else if (!data || data.status === "cancelled") {
    stopMatchPolling();
    matchmakingId = null;
    showHome();
    showDialog("جستجو متوقف شد", "اتصال به حریف انجام نشد. دوباره تلاش کن.");
  }
}

async function startGame() {
  if (!backendReady || !currentProfile) {
    showDialog("اتصال برقرار نیست", "برای شروع بازی، اتصال دیتابیس را بررسی کن.");
    return;
  }
  showMatchmaking("host");
  const { data, error } = await window.gameSupabase.rpc("join_dots_queue", { p_size: selectedSize, p_entry_fee: selectedCost });
  if (error || !data) {
    matchmakingScreen.classList.add("hidden");
    showHome();
    showDialog(error?.message?.includes("insufficient_coins") ? "سکه کافی نیست" : "خطا در جستجوی حریف", error?.message?.includes("insufficient_coins") ? "یکی از بازیکنان سکه کافی برای ورود به بازی ندارد." : "جستجوی حریف انجام نشد. تنظیمات دیتابیس و فایل SQL را بررسی کن.");
    return;
  }
  matchmakingId = data.id;
  if (data.status === "active") {
    await enterOnlineMatch(data);
    return;
  }
  showMatchmaking("host");
  matchmakingPoll = setInterval(pollMatchmaking, 1200);
  document.getElementById("cancelMatchmakingButton").disabled = false;
}

async function cancelMatchmaking() {
  const id = matchmakingId;
  stopMatchPolling();
  matchmakingId = null;
  matchmakingScreen.classList.add("hidden");
  showHome();
  if (id) await window.gameSupabase.rpc("cancel_dots_queue", { p_match_id: id });
}

document.getElementById("cancelMatchmakingButton").addEventListener("click", cancelMatchmaking);

function restartDotsMatch() {
  showDialog("بازی آنلاین", "برای شروع دوباره، از صفحه خانه دوباره حریف پیدا کن.");
}

// گفتگوی داخل بازی
const chatMessages = [];
let chatLockOwner = null;
let chatMessageSequence = 0;
const chatLiveMessages = document.getElementById("chatLiveMessages");
const chatMessageInput = document.getElementById("chatMessageInput");
const chatLockButton = document.getElementById("chatLockButton");
const chatExpandedScreen = document.getElementById("chatExpandedScreen");
const chatHistory = document.getElementById("chatHistory");

function isChatLocked() { return chatLockOwner !== null; }

function updateChatLockUI() {
  const locked = isChatLocked();
  const ownedByMe = locked && chatLockOwner === localPlayerId;
  chatLockButton.textContent = locked ? "🔒" : "🔓";
  chatLockButton.title = locked
    ? (ownedByMe ? "قفل با شماست؛ برای باز کردن بزنید" : "گفتگو توسط حریف قفل شده")
    : "قفل گفتگو";
  chatLockButton.disabled = locked && !ownedByMe;
  chatLockButton.setAttribute("aria-label", chatLockButton.title);
  chatMessageInput.disabled = locked;
  document.getElementById("chatSendButton").disabled = locked;
  document.getElementById("chatExpandedInput").disabled = locked;
  document.getElementById("chatExpandedSend").disabled = locked;
  document.getElementById("chatExpandedLockState").textContent = locked
    ? (ownedByMe ? "گفتگو را شما قفل کرده‌اید" : "گفتگو توسط حریف قفل شده")
    : "گفتگو باز است";
}

async function toggleChatLock() {
  if (!onlineMatchId || !window.gameSupabase || !localPlayerId) return;
  if (chatLockOwner && chatLockOwner !== localPlayerId) return;
  chatLockButton.disabled = true;
  const { data, error } = await window.gameSupabase.rpc("toggle_dots_chat_lock", { p_match_id: onlineMatchId });
  if (error) {
    showDialog("قفل گفتگو", "تغییر وضعیت قفل انجام نشد. دوباره تلاش کن.");
    chatLockButton.disabled = false;
    return;
  }
  if (data) {
    chatLockOwner = data.chat_locked_by || null;
    if (dotsMatch) dotsMatch.chatLockedBy = chatLockOwner;
  }
  updateChatLockUI();
}
chatLockButton.addEventListener("click", toggleChatLock);

function updateChatOpponentHeader() {
  if (!dotsMatch || !localPlayerId) return;
  const opponent = dotsMatch.players.find(player => player.id !== localPlayerId);
  if (!opponent) return;
  document.getElementById("chatOpponentName").textContent = opponent.name || "بازیکن حریف";
  document.getElementById("chatOpponentAvatar").src = opponent.avatar || "icons/profile.png";
}

function appendChatBubble(container, message) {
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
}

function renderOnlineChatMessage(row) {
  if (!row || renderedChatIds.has(String(row.id))) return;
  renderedChatIds.add(String(row.id));
  const sender = row.sender_id === localPlayerId ? 0 : 1;
  const message = { id: row.id, sender, text: row.body, time: row.created_at };
  chatMessages.push(message);
  appendChatBubble(chatHistory, message);
  const liveBubble = document.createElement("div");
  liveBubble.className = `chat-bubble ${sender === 0 ? "chat-mine" : "chat-theirs"}`;
  liveBubble.textContent = row.body;
  liveBubble.dataset.messageId = String(row.id);
  chatLiveMessages.appendChild(liveBubble);
  chatLiveMessages.scrollTop = chatLiveMessages.scrollHeight;
  window.setTimeout(() => liveBubble.remove(), 5000);
}

async function loadOnlineChatHistory(matchId) {
  const { data, error } = await window.gameSupabase.from("dots_match_messages").select("*").eq("match_id", matchId).order("created_at", { ascending: true }).limit(100);
  if (!error && data) data.forEach(renderOnlineChatMessage);
}

async function sendChatMessage(text, sender = 0) {
  const clean = String(text || "").trim();
  if (!clean || isChatLocked() || clean.length > 240 || !onlineMatchId) return false;
  const { error } = await window.gameSupabase.from("dots_match_messages").insert({
    match_id: onlineMatchId,
    sender_id: localPlayerId,
    body: clean
  });
  if (error) {
    showDialog("ارسال پیام ناموفق", "پیام ارسال نشد. دوباره تلاش کن.");
    return false;
  }
  return true;
}

async function submitChatInput(input) {
  if (await sendChatMessage(input.value, 0)) input.value = "";
}
document.getElementById("chatSendButton").addEventListener("click", () => submitChatInput(chatMessageInput));
chatMessageInput.addEventListener("keydown", event => {
  if (event.key === "Enter") submitChatInput(chatMessageInput);
});
document.getElementById("chatExpandedSend").addEventListener("click", () => submitChatInput(document.getElementById("chatExpandedInput")));
document.getElementById("chatExpandedInput").addEventListener("keydown", event => {
  if (event.key === "Enter") submitChatInput(document.getElementById("chatExpandedInput"));
});
document.getElementById("chatExpandButton").addEventListener("click", () => {
  document.getElementById("chatExpandedDate").textContent = new Intl.DateTimeFormat("fa-IR", { dateStyle: "full" }).format(new Date());
  updateChatOpponentHeader();
  chatExpandedScreen.classList.remove("hidden");
  gameScreen.classList.add("chat-expanded-active");
  document.getElementById("chatExpandedInput").focus();
});
document.getElementById("chatExpandedBack").addEventListener("click", () => {
  chatExpandedScreen.classList.add("hidden");
  gameScreen.classList.remove("chat-expanded-active");
});

async function leaveOnlineMatch() {
  const matchId = onlineMatchId;
  stopDotsTimer();
  stopMatchPolling();
  if (matchChannel) { window.gameSupabase.removeChannel(matchChannel); matchChannel = null; }
  if (matchId && window.gameSupabase) {
    const { error } = await window.gameSupabase.rpc("leave_dots_match", { p_match_id: matchId });
    if (error) showDialog("ترک بازی", "خروج از بازی ثبت نشد. دوباره تلاش کن.");
  }
  onlineMatchId = null;
  dotsMatch = null;
  chatLockOwner = null;
  gameScreen.classList.add("hidden");
  gameScreen.classList.remove("chat-expanded-active");
  chatExpandedScreen.classList.add("hidden");
  appShell.classList.remove("game-active");
  showHome();
}

function askLeaveGame() {
  showConfirmDialog("ترک بازی؟", "می‌خواهی از بازی خارج شوی؟", leaveOnlineMatch);
}

window.addEventListener("popstate", () => {
  if (chatExpandedScreen && !chatExpandedScreen.classList.contains("hidden")) {
    chatExpandedScreen.classList.add("hidden");
    gameScreen.classList.remove("chat-expanded-active");
  } else if (!gameScreen.classList.contains("hidden")) {
    askLeaveGame();
  }
  if (!gameScreen.classList.contains("hidden")) {
    history.pushState({ dotsGameGuard: true }, "", location.href);
  } else {
    gameBackGuardActive = false;
  }
});

window.addEventListener("keydown", event => {
  if (event.key === "Escape" && !gameScreen.classList.contains("hidden") && chatExpandedScreen.classList.contains("hidden")) {
    event.preventDefault();
    askLeaveGame();
  }
});
// این تابع دریافت پیام از بازیکن مقابل را برای اتصال چندنفره آماده می‌کند.
window.receiveDotsChatMessage = () => false;
updateChatLockUI();

startButton.addEventListener("click", startGame);


const navItems = [...document.querySelectorAll(".nav-item")];

function setActiveNav(activeItem) {
  navItems.forEach(item => {
    item.classList.toggle("active-nav", item === activeItem);
    if (item === activeItem) {
      item.setAttribute("aria-current", "page");
    } else {
      item.removeAttribute("aria-current");
    }
  });
}

const navigation = [
  { id: "wheelButton", title: "گردونه" },
  { id: "friendsButton", title: "دوستان" },
  { id: "homeButton", title: "خانه" },
  { id: "topPlayersButton", title: "نفرات برتر" },
  { id: "shopButton", title: "فروشگاه" }
];

navigation.forEach(item => {
  const button = document.getElementById(item.id);

  button.addEventListener("click", () => {
    setActiveNav(button);

    if (item.id === "homeButton") {
      showHome();
      return;
    }

    if (item.id === "shopButton") {
      showShop();
      return;
    }

    if (item.id === "wheelButton") {
      showWheel();
      return;
    }

    showSection(item.title);
  });
});

document.getElementById("shopBackButton").addEventListener("click", () => {
  setActiveNav(document.getElementById("homeButton"));
  showHome();
});

document.getElementById("wheelBackButton").addEventListener("click", () => {
  setActiveNav(document.getElementById("homeButton"));
  showHome();
});


async function initializeSupabaseGame() {
  if (!window.gameSupabase) {
    showDialog("تنظیمات دیتابیس", "آدرس پروژه و کلید عمومی Supabase را در فایل supabase-config.js وارد کن.");
    return;
  }
  try {
    let { data: sessionData, error: sessionError } = await window.gameSupabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
      const { error } = await window.gameSupabase.auth.signInAnonymously();
      if (error) throw error;
    }
    const { data: userData, error: userError } = await window.gameSupabase.auth.getUser();
    if (userError || !userData.user) throw userError || new Error("No user session");
    const { data: profile, error: profileError } = await window.gameSupabase.rpc("get_or_create_my_profile", { p_username: createUserName() });
    if (profileError) throw profileError;
    applyProfile(profile);
    backendReady = true;
  } catch (error) {
    backendReady = false;
    showDialog("خطا در اتصال", "اتصال به Supabase انجام نشد. تنظیمات پروژه، ورود ناشناس و فایل SQL را بررسی کن.");
  }
}

initializeSupabaseGame();
