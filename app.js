const userNameElement = document.getElementById("userName");
const userNameStorageKey = "dotsAndBoxesUserName";

function createUserName() {
  const characters = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  const values = new Uint8Array(3);

  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(values);
    for (const value of values) suffix += characters[value % characters.length];
  } else {
    for (let index = 0; index < 3; index++) {
      suffix += characters[Math.floor(Math.random() * characters.length)];
    }
  }

  return `User.${suffix}`;
}

function loadUserName() {
  let savedName = localStorage.getItem(userNameStorageKey);

  if (!/^User\.[a-z0-9]{3}$/.test(savedName || "")) {
    savedName = createUserName();
    localStorage.setItem(userNameStorageKey, savedName);
  }

  userNameElement.textContent = savedName;
}

loadUserName();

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
const scoreElement = document.getElementById("score");
const gameInstruction = document.getElementById("gameInstruction");
const overlay = document.getElementById("dialogOverlay");
const dialogTitle = document.getElementById("dialogTitle");
const dialogMessage = document.getElementById("dialogMessage");
const dialogOk = document.getElementById("dialogOk");

let balance = 300;
let selectedSize = 4;
let selectedCost = 25;
let score = 0;
let targetCells = new Set();
let tappedCells = new Set();
let wheelCooldownUntil = Number(localStorage.getItem("dotsAndBoxesWheelCooldownUntil") || 0);
let wheelIsSpinning = false;
let wheelTimerInterval = null;

const persianDigits = value => String(value).replace(/\d/g, digit => "۰۱۲۳۴۵۶۷۸۹"[digit]);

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
  homeScreen.classList.remove("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  appShell.classList.remove("shop-open", "wheel-open");
}

function showSection(title) {
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  appShell.classList.remove("shop-open", "wheel-open");
  sectionScreen.classList.remove("hidden");
  sectionTitle.textContent = title;
}

function showShop() {
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  wheelScreen.classList.add("hidden");
  shopScreen.classList.remove("hidden");
  appShell.classList.remove("wheel-open");
  appShell.classList.add("shop-open");
  shopBalanceElement.textContent = persianDigits(balance);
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
  homeScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  shopScreen.classList.add("hidden");
  wheelScreen.classList.remove("hidden");
  appShell.classList.remove("shop-open");
  appShell.classList.add("wheel-open");
  wheelBalanceElement.textContent = persianDigits(balance);
  updateWheelTimer();
  if (wheelTimerInterval) clearInterval(wheelTimerInterval);
  wheelTimerInterval = setInterval(updateWheelTimer, 1000);
}

function spinWheel() {
  if (wheelIsSpinning || Date.now() < wheelCooldownUntil) return;

  const whitePrizes = [10, 20, 30, 40, 50];
  const redPrizes = [60, 70, 80, 90, 100];
  const isWhite = Math.random() < 0.7;
  const prize = isWhite
    ? whitePrizes[Math.floor(Math.random() * whitePrizes.length)]
    : redPrizes[Math.floor(Math.random() * redPrizes.length)];
  const prizePositions = {10: 0, 60: 1, 20: 2, 70: 3, 30: 4, 80: 5, 40: 6, 90: 7, 50: 8, 100: 9};
  const targetAngle = 360 * 6 - prizePositions[prize] * 36;

  wheelIsSpinning = true;
  wheelSpinButton.disabled = true;
  wheelSpinButton.textContent = "در حال چرخش...";
  wheelRotor.style.transform = `rotate(${targetAngle}deg)`;

  window.setTimeout(() => {
    balance += prize;
    balanceElement.textContent = persianDigits(balance);
    shopBalanceElement.textContent = persianDigits(balance);
    wheelBalanceElement.textContent = persianDigits(balance);
    wheelIsSpinning = false;
    wheelCooldownUntil = Date.now() + 3 * 60 * 60 * 1000;
    localStorage.setItem("dotsAndBoxesWheelCooldownUntil", String(wheelCooldownUntil));
    updateWheelTimer();
    showDialog("تبریک!", `شما ${persianDigits(prize)} سکه برنده شدی.`);
  }, 4200);
}

wheelSpinButton.addEventListener("click", spinWheel);

function startGame() {
  if (balance < selectedCost) {
    showDialog("سکه کافی نیست", "برای ورود به این بازی سکه بیشتری لازم داری.");
    return;
  }

  balance -= selectedCost;
  balanceElement.textContent = persianDigits(balance);
  shopBalanceElement.textContent = persianDigits(balance);

  score = 0;
  tappedCells.clear();
  targetCells.clear();

  const total = selectedSize * selectedSize;
  const targetCount = Math.max(3, Math.round(total * 0.35));

  while (targetCells.size < targetCount) {
    targetCells.add(Math.floor(Math.random() * total));
  }

  gameGrid.innerHTML = "";
  gameGrid.style.gridTemplateColumns = `repeat(${selectedSize}, minmax(0, 1fr))`;
  gameGrid.style.gridTemplateRows = `repeat(${selectedSize}, minmax(0, 1fr))`;

  for (let index = 0; index < total; index++) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "game-cell";
    cell.setAttribute("aria-label", `خانه ${persianDigits(index + 1)}`);
    cell.addEventListener("click", () => tapCell(cell, index));
    gameGrid.appendChild(cell);
  }

  document.getElementById("gameSizeText").textContent = `${persianDigits(selectedSize)} × ${persianDigits(selectedSize)}`;
  document.getElementById("gameCostText").textContent = `ورودی: ${persianDigits(selectedCost)} سکه`;

  scoreElement.textContent = persianDigits(score);
  gameInstruction.textContent = "خانه‌های زرد را پیدا کن!";

  homeScreen.classList.add("hidden");
  sectionScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
}

function tapCell(cell, index) {
  if (tappedCells.has(index)) return;

  tappedCells.add(index);

  if (targetCells.has(index)) {
    cell.classList.add("target");
    score += 1;
    scoreElement.textContent = persianDigits(score);

    if (score === targetCells.size) {
      gameInstruction.textContent = "آفرین! همه خانه‌ها را پیدا کردی.";
      showDialog("برنده شدی!", `همه خانه‌های هدف را پیدا کردی! امتیاز تو: ${persianDigits(score)}`);
    }
  } else {
    cell.style.background = "#194a75";
    cell.disabled = true;
  }
}

startButton.addEventListener("click", startGame);

document.getElementById("backButton").addEventListener("click", () => {
  showHome();
});

document.getElementById("restartButton").addEventListener("click", () => {
  gameScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
  startGame();
});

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
