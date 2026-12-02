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
let matchSearchInterval = null;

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
  overlay.classList.remove("hidden");
}

function closeDialog() {
  overlay.classList.add("hidden");
}

dialogOk.addEventListener("click", closeDialog);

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

function showHome() {
  stopDotsTimer();
  appShell.classList.remove("game-active");
  homeScreen.classList.remove("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  appShell.classList.remove("shop-open", "wheel-open");
}

function showSection(title) {
  stopDotsTimer();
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
  appShell.classList.remove("game-active");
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
  appShell.classList.remove("game-active");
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

function dotsPlayerName(index) {
  return index === 0 ? (userNameElement.textContent || "شما") : "بازیکن دوم";
}

function updateDotsHeader() {
  if (!dotsMatch) return;
  const [first, second] = dotsMatch.players;
  const firstName = document.getElementById("playerOneName");
  const secondName = document.getElementById("playerTwoName");
  const firstAvatar = document.getElementById("playerOneAvatar");
  const secondAvatar = document.getElementById("playerTwoAvatar");
  // هر دو بازیکن با تصویر پیش‌فرض بازی نمایش داده می‌شوند؛ رنگ فقط قاب را مشخص می‌کند.
  firstAvatar.innerHTML = '<img src="icons/profile.png" alt="پروفایل شما">';
  secondAvatar.innerHTML = '<img src="icons/profile.png" alt="پروفایل حریف">';

  firstName.textContent = dotsMatch.currentPlayer === 0 ? "نوبت شماست" : first.name;
  secondName.textContent = dotsMatch.currentPlayer === 1 ? "نوبت حریف" : second.name;
  firstName.classList.toggle("turn-announcement", dotsMatch.currentPlayer === 0);
  secondName.classList.toggle("turn-announcement", dotsMatch.currentPlayer === 1);
  document.getElementById("playerOneScore").textContent = persianDigits(first.score);
  document.getElementById("playerTwoScore").textContent = persianDigits(second.score);
  document.getElementById("dotsScoreTotal").textContent = `${persianDigits(first.score)} - ${persianDigits(second.score)}`;
  document.getElementById("playerOneTurn").textContent = "";
  document.getElementById("playerTwoTurn").textContent = "";
  document.getElementById("playerOneCard").classList.toggle("is-active", dotsMatch.currentPlayer === 0);
  document.getElementById("playerTwoCard").classList.toggle("is-active", dotsMatch.currentPlayer === 1);
  [0, 1].forEach(playerIndex => {
    const hearts = document.getElementById(playerIndex === 0 ? "playerOneHearts" : "playerTwoHearts");
    [...hearts.children].forEach((heart, heartIndex) => {
      heart.classList.toggle("lost", heartIndex < 3 - dotsMatch.players[playerIndex].chances);
    });
  });
}

function updateDotsTimer() {
  if (!dotsMatch || dotsMatch.finished) return;
  const elapsed = (Date.now() - dotsTurnStartedAt) / 1000;
  dotsTimeLeft = Math.max(0, DOTS_TURN_SECONDS - elapsed);
  const percent = (dotsTimeLeft / DOTS_TURN_SECONDS) * 100;
  document.getElementById("dotsTimerFill").style.width = `${percent}%`;
  document.getElementById("dotsTimerText").textContent = persianDigits(Math.ceil(dotsTimeLeft));
  if (dotsTimeLeft <= 0) handleDotsTimeout();
}

function resetDotsTimer() {
  dotsTurnStartedAt = Date.now();
  dotsTimeLeft = DOTS_TURN_SECONDS;
  updateDotsTimer();
  stopDotsTimer();
  dotsTimerInterval = setInterval(updateDotsTimer, 100);
}

function startDotsTurn() {
  updateDotsHeader();
  resetDotsTimer();
}

function renderDotsBoard() {
  const size = dotsMatch.size;
  const trackCount = size * 2 + 1;
  gameGrid.innerHTML = "";
  const tracks = `repeat(${size}, 12px minmax(0, 1fr)) 12px`;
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
        const edgeRow = row / 2;
        const edgeColumn = (column - 1) / 2;
        createDotsEdge("h", edgeRow, edgeColumn);
      } else if (row % 2 === 1 && column % 2 === 0) {
        const edgeRow = (row - 1) / 2;
        const edgeColumn = column / 2;
        createDotsEdge("v", edgeRow, edgeColumn);
      } else {
        const box = document.createElement("div");
        box.className = "dots-board-box";
        box.dataset.box = `${(row - 1) / 2}-${(column - 1) / 2}`;
        gameGrid.appendChild(box);
      }
    }
  }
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

function boxEdges(row, column) {
  return [
    `h-${row}-${column}`,
    `h-${row + 1}-${column}`,
    `v-${row}-${column}`,
    `v-${row}-${column + 1}`
  ];
}

function completeBoxesForEdge(edgeKey, playerIndex) {
  const size = dotsMatch.size;
  let completed = 0;
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const boxKey = `${row}-${column}`;
      if (dotsMatch.boxes.has(boxKey)) continue;
      const edges = boxEdges(row, column);
      if (edges.includes(edgeKey) && edges.every(key => dotsMatch.edges.has(key))) {
        dotsMatch.boxes.set(boxKey, playerIndex);
        const box = gameGrid.querySelector(`[data-box="${boxKey}"]`);
        if (box) {
          box.classList.add("claimed", playerIndex === 0 ? "claimed-one" : "claimed-two");
        }
        dotsMatch.players[playerIndex].score += 1;
        completed += 1;
      }
    }
  }
  return completed;
}

function playDotsEdge(edge) {
  if (!dotsMatch || dotsMatch.finished || edge.classList.contains("taken")) return;
  const playerIndex = dotsMatch.currentPlayer;
  const edgeKey = edge.dataset.edge;
  dotsMatch.edges.set(edgeKey, playerIndex);
  edge.classList.add("taken", playerIndex === 0 ? "line-one" : "line-two");
  edge.disabled = true;

  const completed = completeBoxesForEdge(edgeKey, playerIndex);
  updateDotsHeader();

  if (dotsMatch.boxes.size === dotsMatch.size * dotsMatch.size) {
    finishDotsMatch();
    return;
  }

  if (completed > 0) {
    gameInstruction.textContent = "آفرین! خانه را گرفتی؛ دوباره نوبت توست.";
    startDotsTurn();
  } else {
    dotsMatch.currentPlayer = 1 - playerIndex;
    gameInstruction.textContent = dotsMatch.currentPlayer === 0 ? "نوبت شماست؛ یک خط انتخاب کن." : "نوبت حریف است؛ یک خط انتخاب کن.";
    startDotsTurn();
  }
}

function handleDotsTimeout() {
  if (!dotsMatch || dotsMatch.finished) return;
  stopDotsTimer();
  const playerIndex = dotsMatch.currentPlayer;
  dotsMatch.players[playerIndex].chances = Math.max(0, dotsMatch.players[playerIndex].chances - 1);
  updateDotsHeader();

  if (dotsMatch.players[playerIndex].chances === 0) {
    const winner = 1 - playerIndex;
    dotsMatch.finished = true;
    gameInstruction.textContent = `${dotsMatch.players[winner].name} برنده شد.`;
    showDialog("پایان بازی", `${dotsMatch.players[playerIndex].name} هر سه فرصت خود را از دست داد. ${dotsMatch.players[winner].name} برنده شد.`);
    return;
  }

  dotsMatch.currentPlayer = 1 - playerIndex;
  gameInstruction.textContent = `زمان تمام شد؛ یک فرصت از ${dotsMatch.players[playerIndex].name} کم شد.`;
  startDotsTurn();
}

function finishDotsMatch() {
  if (!dotsMatch || dotsMatch.finished) return;
  dotsMatch.finished = true;
  stopDotsTimer();
  const firstScore = dotsMatch.players[0].score;
  const secondScore = dotsMatch.players[1].score;
  if (firstScore === secondScore) {
    showDialog("بازی مساوی شد", `هر دو بازیکن ${persianDigits(firstScore)} خانه گرفتند.`);
  } else {
    const winner = firstScore > secondScore ? 0 : 1;
    showDialog("پایان بازی", `${dotsMatch.players[winner].name} با ${persianDigits(dotsMatch.players[winner].score)} خانه برنده شد.`);
  }
  gameInstruction.textContent = "بازی به پایان رسید.";
}

function initializeDotsMatch() {
  dotsMatch = {
    size: selectedSize,
    currentPlayer: 0,
    finished: false,
    edges: new Map(),
    boxes: new Map(),
    players: [
      { name: dotsPlayerName(0), score: 0, chances: 3 },
      { name: dotsPlayerName(1), score: 0, chances: 3 }
    ]
  };
  gameInstruction.textContent = "برای کشیدن خط، بین دو نقطه را انتخاب کن.";
  renderDotsBoard();
  updateDotsHeader();
  startDotsTurn();
}

function startMatchSearchPresentation() {
  const searchScreen = document.getElementById("matchSearchScreen");
  const countdown = document.getElementById("matchSearchCountdown");
  document.getElementById("matchSearchTitle").textContent = "در حال جستجوی حریف...";
  document.getElementById("matchSelfName").textContent = userNameElement.textContent || "شما";
  document.getElementById("matchSelfAvatar").src = profileAvatarImage.src || "icons/profile.png";
  document.getElementById("matchSelfCoins").textContent = persianDigits(balance);
  document.getElementById("matchOpponentName").textContent = "در انتظار حریف";
  document.getElementById("matchOpponentCoins").textContent = "—";
  searchScreen.classList.remove("hidden");
  let seconds = 4;
  countdown.textContent = persianDigits(seconds);
  if (matchSearchInterval) clearInterval(matchSearchInterval);
  matchSearchInterval = setInterval(() => {
    seconds -= 1;
    countdown.textContent = persianDigits(Math.max(0, seconds));
    if (seconds <= 0) {
      clearInterval(matchSearchInterval);
      matchSearchInterval = null;
      searchScreen.classList.add("hidden");
      initializeDotsMatch();
    }
  }, 1000);
}

async function startGame() {
  if (!backendReady) {
    showDialog("اتصال برقرار نیست", "برای شروع بازی، اتصال دیتابیس را بررسی کن.");
    return;
  }
  try {
    const { data, error } = await window.gameSupabase.rpc("spend_my_coins", { p_amount: selectedCost });
    if (error) throw error;
    balance = Number(data.coins);
    updateBalanceDisplays();
  } catch (error) {
    showDialog("سکه کافی نیست", "برای ورود به این بازی سکه بیشتری لازم داری.");
    return;
  }
  homeScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  appShell.classList.add("game-active");
  startMatchSearchPresentation();
  if (!gameBackGuardActive) {
    history.pushState({ dotsGameGuard: true }, "", location.href);
    gameBackGuardActive = true;
  }
}

function restartDotsMatch() {
  stopDotsTimer();
  initializeDotsMatch();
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
  chatLockButton.textContent = locked ? "🔒" : "🔓";
  chatLockButton.title = locked
    ? (chatLockOwner === 0 ? "قفل شده؛ فقط شما می‌توانید باز کنید" : "گفتگو توسط حریف قفل شده")
    : "قفل گفتگو";
  chatLockButton.setAttribute("aria-label", chatLockButton.title);
  chatMessageInput.disabled = locked;
  document.getElementById("chatSendButton").disabled = locked;
  document.getElementById("chatExpandedInput").disabled = locked;
  document.getElementById("chatExpandedSend").disabled = locked;
  document.getElementById("chatExpandedLockState").textContent = locked
    ? (chatLockOwner === 0 ? "گفتگو را شما قفل کرده‌اید" : "گفتگو توسط حریف قفل شده")
    : "گفتگو باز است";
}

function setChatLock(playerIndex) {
  if (!isChatLocked()) {
    chatLockOwner = playerIndex;
  } else if (chatLockOwner === playerIndex) {
    chatLockOwner = null;
  } else {
    return false;
  }
  updateChatLockUI();
  return true;
}
chatLockButton.addEventListener("click", () => setChatLock(0));
// برای اتصال نوبت/بازیکن دوم در نسخه چندکاربره
window.setDotsChatLock = setChatLock;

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

function sendChatMessage(text, sender = 0) {
  const clean = String(text || "").trim();
  if (!clean || isChatLocked() || clean.length > 240) return false;
  const message = { id: ++chatMessageSequence, sender, text: clean, time: Date.now() };
  chatMessages.push(message);
  appendChatBubble(chatHistory, message);
  const liveBubble = document.createElement("div");
  liveBubble.className = `chat-bubble ${sender === 0 ? "chat-mine" : "chat-theirs"}`;
  liveBubble.textContent = clean;
  liveBubble.dataset.messageId = String(message.id);
  chatLiveMessages.appendChild(liveBubble);
  chatLiveMessages.scrollTop = chatLiveMessages.scrollHeight;
  window.setTimeout(() => liveBubble.remove(), 5000);
  return true;
}

function submitChatInput(input) {
  if (sendChatMessage(input.value, 0)) input.value = "";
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
  chatExpandedScreen.classList.remove("hidden");
  gameScreen.classList.add("chat-expanded-active");
  document.getElementById("chatExpandedInput").focus();
});
document.getElementById("chatExpandedBack").addEventListener("click", () => {
  chatExpandedScreen.classList.add("hidden");
  gameScreen.classList.remove("chat-expanded-active");
});

window.addEventListener("popstate", () => {
  if (chatExpandedScreen && !chatExpandedScreen.classList.contains("hidden")) {
    chatExpandedScreen.classList.add("hidden");
    gameScreen.classList.remove("chat-expanded-active");
  } else if (!gameScreen.classList.contains("hidden")) {
    showDialog("خروج از بازی", "برای خروج از بازی، ابتدا بازی را ترک کن. با زدن دکمه بازگشت، بازی بسته نمی‌شود.");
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
    showDialog("خروج از بازی", "برای خروج از بازی، ابتدا بازی را ترک کن. با زدن دکمه بازگشت، بازی بسته نمی‌شود.");
  }
});
// این تابع دریافت پیام از بازیکن مقابل را برای اتصال چندنفره آماده می‌کند.
window.receiveDotsChatMessage = text => sendChatMessage(text, 1);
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
