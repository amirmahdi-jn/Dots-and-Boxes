const userNameElement = document.getElementById("userName");
const userNameStorageKey = "dotsAndBoxesUserName";
const profileAvatarStorageKey = "dotsAndBoxesProfileAvatar";
const profileOverlay = document.getElementById("profileOverlay");
const profileNameInput = document.getElementById("profileNameInput");
const profileNameActions = document.getElementById("profileNameActions");
const profileDisplayName = document.getElementById("profileDisplayName");
const profileAvatarImage = document.getElementById("profileAvatarImage");
const headerAvatarImage = document.getElementById("headerAvatarImage");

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

  if (typeof savedName !== "string" || !savedName.trim() || savedName.length > 24) {
    savedName = createUserName();
    localStorage.setItem(userNameStorageKey, savedName);
  }

  userNameElement.textContent = savedName;
  profileNameInput.value = savedName;
  profileDisplayName.textContent = savedName;
}

loadUserName();

function loadProfileAvatar() {
  const savedAvatar = localStorage.getItem(profileAvatarStorageKey);
  if (savedAvatar) {
    profileAvatarImage.src = savedAvatar;
    headerAvatarImage.src = savedAvatar;
  }
}

loadProfileAvatar();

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
document.getElementById("profileImageInput").addEventListener("change", event => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showDialog("فایل نامعتبر", "لطفاً یک تصویر انتخاب کن.");
    event.target.value = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const imageData = String(reader.result);
    try {
      localStorage.setItem(profileAvatarStorageKey, imageData);
      profileAvatarImage.src = imageData;
      headerAvatarImage.src = imageData;
    } catch (error) {
      showDialog("حجم عکس زیاد است", "لطفاً تصویر کم‌حجم‌تری انتخاب کن.");
    }
  };
  reader.readAsDataURL(file);
  event.target.value = "";
});
document.getElementById("profileNameEditButton").addEventListener("click", () => {
  profileNameInput.readOnly = false;
  profileNameInput.focus();
  profileNameInput.select();
  profileNameActions.classList.remove("hidden");
  document.getElementById("profileNameEditButton").classList.add("hidden");
});
document.getElementById("profileNameSaveButton").addEventListener("click", () => {
  const newName = profileNameInput.value.trim();
  if (!newName) {
    showDialog("نام نامعتبر", "نام کاربری نمی‌تواند خالی باشد.");
    return;
  }
  localStorage.setItem(userNameStorageKey, newName);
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

  const prizes = [10, 60, 20, 70, 30, 80, 40, 90, 50, 100];
  const whiteIndexes = [0, 2, 4, 6, 8];
  const redIndexes = [1, 3, 5, 7, 9];
  const selectedGroup = Math.random() < 0.7 ? whiteIndexes : redIndexes;
  const selectedIndex = selectedGroup[Math.floor(Math.random() * selectedGroup.length)];
  const finalRotation = ((10 - selectedIndex) % 10) * 36;
  const currentRotation = Number(wheelRotor.dataset.rotation || 0);
  const currentNormalized = ((currentRotation % 360) + 360) % 360;
  const extraRotation = (finalRotation - currentNormalized + 360) % 360;
  const targetRotation = currentRotation + 360 * 6 + extraRotation;

  wheelIsSpinning = true;
  wheelSpinButton.disabled = true;
  wheelSpinButton.textContent = "در حال چرخش...";
  wheelRotor.style.transform = `rotate(${targetRotation}deg)`;
  wheelRotor.dataset.rotation = String(targetRotation);

  window.setTimeout(() => {
    const stoppedRotation = ((targetRotation % 360) + 360) % 360;
    const pointerIndex = Math.round((360 - stoppedRotation) / 36) % 10;
    const prize = prizes[pointerIndex];
    balance += prize;
    updateBalanceDisplays();
    wheelIsSpinning = false;
    wheelCooldownUntil = Date.now() + 3 * 60 * 60 * 1000;
    localStorage.setItem("dotsAndBoxesWheelCooldownUntil", String(wheelCooldownUntil));
    updateWheelTimer();
    showDialog("تبریک!", `شما ${persianDigits(prize)} سکه برنده شدی.`);
  }, 4300);
}

wheelSpinButton.addEventListener("click", spinWheel);

function startGame() {
  if (balance < selectedCost) {
    showDialog("سکه کافی نیست", "برای ورود به این بازی سکه بیشتری لازم داری.");
    return;
  }

  balance -= selectedCost;
  updateBalanceDisplays();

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
