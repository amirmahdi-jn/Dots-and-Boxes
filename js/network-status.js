import { state } from "../state.js";

const networkStyle = document.createElement("style");
networkStyle.textContent = `
.network-offline-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(5,8,22,.82);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}
.network-offline-overlay.hidden{display:none!important}
.network-offline-panel{position:relative;width:min(100%,360px);box-sizing:border-box;padding:5px;border:3px solid #17152d;border-radius:22px;background:linear-gradient(145deg,#f6d77b 0%,#a86b32 48%,#59331e 100%);box-shadow:0 12px 0 #17152d,0 18px 34px #0009,inset 0 0 0 2px #ffe9a4}
.network-offline-inner{position:relative;display:flex;flex-direction:column;align-items:center;gap:18px;padding:24px 16px 20px;border:2px solid #f4d58b;border-radius:16px;background:linear-gradient(160deg,#292b50 0%,#171a35 100%);color:#fff;text-align:center;overflow:hidden}
.network-offline-inner:before,.network-offline-inner:after{content:"";position:absolute;width:90px;height:90px;border:1px solid #f5d47735;border-radius:50%;pointer-events:none}
.network-offline-inner:before{top:-54px;right:-34px}.network-offline-inner:after{bottom:-58px;left:-30px}
.network-offline-emblem{width:58px;height:58px;display:grid;place-items:center;border:3px solid #f4d477;border-radius:17px;background:linear-gradient(145deg,#b84b48,#702b43);box-shadow:0 5px 0 #421d31,inset 0 0 0 2px #ffffff30;color:#fff}
.network-offline-emblem svg{width:34px;height:34px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.network-offline-title{margin:0;color:#ffdf80;font-size:25px;line-height:1.2;font-weight:1000;text-shadow:0 2px 0 #5c371e,0 3px 8px #0008}
.network-offline-message{width:100%;margin:0;color:#fff;font-size:clamp(12px,3.7vw,15px);line-height:1.6;font-weight:800;white-space:nowrap;direction:rtl;text-align:center}
.network-offline-retry{width:min(100%,220px);min-height:46px;padding:8px 18px;border:2px solid #fff0ae;border-radius:13px;background:linear-gradient(180deg,#63c978 0%,#21864c 100%);box-shadow:0 5px 0 #145b37,0 7px 12px #0005;color:#fff;font:inherit;font-size:17px;font-weight:1000;cursor:pointer;text-shadow:0 1px 2px #145b37}
.network-offline-retry:active{transform:translateY(3px);box-shadow:0 2px 0 #145b37,0 4px 8px #0005}
.network-offline-retry:disabled{opacity:.75;cursor:wait;transform:none}
@media(max-width:360px){.network-offline-inner{padding:20px 10px 18px;gap:15px}.network-offline-message{font-size:11px}.network-offline-title{font-size:23px}}
`;
document.head.append(networkStyle);

const offlineOverlay = document.createElement("div");
offlineOverlay.className = "network-offline-overlay hidden";
offlineOverlay.setAttribute("role", "alertdialog");
offlineOverlay.setAttribute("aria-modal", "true");
offlineOverlay.setAttribute("aria-labelledby", "networkOfflineTitle");
offlineOverlay.innerHTML = `
  <section class="network-offline-panel">
    <div class="network-offline-inner">
      <div class="network-offline-emblem" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 9a15 15 0 0 1 18 0"/><path d="M6 12a10 10 0 0 1 12 0"/><path d="M9 15a5 5 0 0 1 6 0"/><path d="M12 19h.01"/><path d="m4 4 16 16"/></svg></div>
      <h2 class="network-offline-title" id="networkOfflineTitle">آفلاین</h2>
      <p class="network-offline-message">لطفا اینترنت خود را بررسی کنید.</p>
      <button class="network-offline-retry" type="button">تلاش مجدد</button>
    </div>
  </section>
`;
document.body.append(offlineOverlay);

const retryButton = offlineOverlay.querySelector(".network-offline-retry");
let checkingConnection = false;
let lastConnectionCheck = 0;

state.showOfflineDialog = function () {
    offlineOverlay.classList.remove("hidden");
};

state.hideOfflineDialog = function () {
    offlineOverlay.classList.add("hidden");
};

state.checkInternetConnection = async function () {
    if (!navigator.onLine || !state.gameSupabase?.supabaseUrl) return false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
        const response = await fetch(`${state.gameSupabase.supabaseUrl}/auth/v1/health`, {
            method: "GET",
            cache: "no-store",
            signal: controller.signal
        });
        lastConnectionCheck = Date.now();
        return response.ok;
    } catch (error) {
        return false;
    } finally {
        clearTimeout(timeout);
    }
};

async function verifyAndRestoreConnection() {
    if (checkingConnection) return;
    checkingConnection = true;
    retryButton.disabled = true;
    retryButton.textContent = "در حال بررسی...";
    const connected = await state.checkInternetConnection();
    if (connected) {
        state.hideOfflineDialog();
        if (!state.backendReady && typeof state.initializeSupabaseGame === "function") {
            await state.initializeSupabaseGame();
        }
    } else {
        state.showOfflineDialog();
    }
    retryButton.disabled = false;
    retryButton.textContent = "تلاش مجدد";
    checkingConnection = false;
}

retryButton.addEventListener("click", verifyAndRestoreConnection);
window.addEventListener("offline", state.showOfflineDialog);
window.addEventListener("online", verifyAndRestoreConnection);

if (!navigator.onLine) state.showOfflineDialog();

setInterval(async () => {
    if (!state.gameSupabase || checkingConnection) return;
    if (!navigator.onLine) {
        state.showOfflineDialog();
        return;
    }
    if (Date.now() - lastConnectionCheck < 5000) return;
    const connected = await state.checkInternetConnection();
    if (!connected) state.showOfflineDialog();
    else if (!offlineOverlay.classList.contains("hidden")) {
        state.hideOfflineDialog();
        if (!state.backendReady && typeof state.initializeSupabaseGame === "function") {
            await state.initializeSupabaseGame();
        }
    }
}, 6000);
