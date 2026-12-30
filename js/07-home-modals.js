import { state } from "../state.js";

const infoOverlay = document.getElementById("homeInfoOverlay");
const settingsOverlay = document.getElementById("homeSettingsOverlay");
const welcomeOverlay = document.getElementById("firstRunWelcomeOverlay");
const accountAuthOverlay = document.getElementById("accountAuthOverlay");
const accountAuthForm = document.getElementById("accountAuthForm");
const accountAuthUsername = document.getElementById("accountAuthUsername");
const accountAuthPassword = document.getElementById("accountAuthPassword");
const accountAuthTitle = document.getElementById("accountAuthTitle");
const accountAuthDescription = document.getElementById("accountAuthDescription");
const accountAuthSubmit = document.getElementById("accountAuthSubmit");
const accountAuthStatus = document.getElementById("accountAuthStatus");
const profilePassword = document.getElementById("profileAccountPassword");
const profilePasswordForm = document.getElementById("profileAccountForm");
const profileAccountStatus = document.getElementById("profileAccountStatus");
const accountRecoveryButton = document.getElementById("accountRecoveryButton");
let registrationInProgress = false;

function openHomeModal(overlay) {
    if (!overlay) return;
    infoOverlay?.classList.add("hidden");
    settingsOverlay?.classList.add("hidden");
    overlay.classList.remove("hidden");
}

function closeHomeModal(overlay) {
    overlay?.classList.add("hidden");
}

state.isAccountRegistered = () => state.currentAuthUser?.is_anonymous === false;
state.showAccountWelcome = () => {
    if (!state.isAccountRegistered() && welcomeOverlay)
        welcomeOverlay.classList.remove("hidden");
};
state.updateAccountGate = () => {
    const registered = state.isAccountRegistered();
    state.appShell?.classList.toggle("account-locked", !registered);
    document.querySelectorAll(".nav-item").forEach(button => {
        const allowed = button.id === "homeButton";
        button.disabled = !registered && !allowed;
        button.setAttribute("aria-disabled", String(!registered && !allowed));
    });
    document.querySelectorAll(".size-card").forEach(button => { button.disabled = !registered; });
    const startButton = document.getElementById("startButton");
    if (startButton) startButton.disabled = !registered;
    if (profilePassword) {
        profilePassword.disabled = registered;
        profilePassword.closest(".profile-password-row")?.classList.toggle("hidden", registered);
    }
    if (accountRecoveryButton) {
        accountRecoveryButton.disabled = registered;
        accountRecoveryButton.setAttribute("aria-disabled", String(registered));
        accountRecoveryButton.title = registered ? "این حساب در حال حاضر وارد شده است" : "بازیابی حساب قبلی";
    }
    if (registered) welcomeOverlay?.classList.add("hidden");
    else state.showAccountWelcome();
};

// Keep information and settings available before account registration.
document.getElementById("homeInfoButton")?.addEventListener("click", () => openHomeModal(infoOverlay));
document.getElementById("homeSettingsButton")?.addEventListener("click", () => openHomeModal(settingsOverlay));
document.getElementById("firstRunWelcomeClose")?.addEventListener("click", () => welcomeOverlay?.classList.add("hidden"));

document.querySelectorAll("[data-close-home-modal]").forEach(button => {
    button.addEventListener("click", () => closeHomeModal(document.getElementById(button.dataset.closeHomeModal)));
});

[infoOverlay, settingsOverlay].forEach(overlay => {
    overlay?.addEventListener("click", event => {
        if (event.target === overlay) closeHomeModal(overlay);
    });
});

document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    closeHomeModal(infoOverlay);
    closeHomeModal(settingsOverlay);
    accountAuthOverlay?.classList.add("hidden");
});

function setAccountAuthStatus(message, isError = false) {
    if (!accountAuthStatus) return;
    accountAuthStatus.textContent = message;
    accountAuthStatus.classList.toggle("is-error", isError);
    accountAuthStatus.classList.remove("hidden");
}

function openAccountAuth() {
    if (state.isAccountRegistered()) return;
    accountAuthForm?.reset();
    accountAuthStatus?.classList.add("hidden");
    accountAuthTitle.textContent = "بازیابی حساب";
    accountAuthDescription.textContent = "نام کاربری و رمز عبور حساب قبلی خود را وارد کنید.";
    accountAuthSubmit.textContent = "ورود به حساب";
    accountAuthPassword.autocomplete = "current-password";
    accountAuthOverlay.classList.remove("hidden");
    accountAuthUsername.focus();
}

accountRecoveryButton?.addEventListener("click", () => {
    if (state.isAccountRegistered()) return;
    closeHomeModal(settingsOverlay);
    openAccountAuth();
});

document.getElementById("accountAuthBack")?.addEventListener("click", () => accountAuthOverlay?.classList.add("hidden"));
accountAuthOverlay?.addEventListener("click", event => {
    if (event.target === accountAuthOverlay) accountAuthOverlay.classList.add("hidden");
});
accountAuthUsername?.addEventListener("input", () => {
    accountAuthUsername.value = accountAuthUsername.value.replace(/[^A-Za-z0-9.]/g, "").slice(0, 10);
});

async function invokeAccountAuth(action, username, password) {
    const expectedUserId = action === "upgrade" ? state.currentAuthUser?.id : null;
    const { data, error } = await state.gameSupabase.functions.invoke("account-auth", {
        body: { action, username, password }
    });
    if (error) {
        const context = error.context;
        if (context instanceof Response) {
            let payload = null;
            try { payload = await context.json(); } catch {}
            throw new Error(payload?.error || error.message || "ارتباط با سرویس حساب ناموفق بود.");
        }
        throw error;
    }
    if (!data?.success || !data.session)
        throw new Error(data?.error || "عملیات حساب انجام نشد.");
    const { error: sessionError } = await state.gameSupabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
    });
    if (sessionError) throw sessionError;
    const { data: userData, error: userError } = await state.gameSupabase.auth.getUser();
    if (userError || !userData?.user) throw userError || new Error("نشست حساب دریافت نشد.");
    if (userData.user.is_anonymous !== false)
        throw new Error("حساب هنوز دائمی نشده است. تأیید ایمیل در تنظیمات Supabase باید غیرفعال باشد.");
    if (expectedUserId && userData.user.id !== expectedUserId)
        throw new Error("شناسه حساب تغییر کرده است؛ برای جلوگیری از جابه‌جایی اطلاعات، عملیات متوقف شد.");
    const { data: profile, error: profileError } = await state.gameSupabase
        .from("profiles").select("*").eq("id", userData.user.id).single();
    if (profileError || !profile) throw profileError || new Error("پروفایل حساب پیدا نشد.");
    state.currentAuthUser = userData.user;
    state.applyProfile({ ...profile, user_id: userData.user.id });
    state.updateAccountGate();
}

accountAuthForm?.addEventListener("submit", async event => {
    event.preventDefault();
    if (state.isAccountRegistered()) {
        accountAuthOverlay.classList.add("hidden");
        return;
    }
    if (!state.gameSupabase) {
        setAccountAuthStatus("اتصال بازی به سرور برقرار نیست.", true);
        return;
    }
    const username = accountAuthUsername.value.trim();
    const password = accountAuthPassword.value;
    if (!/^[A-Za-z0-9.]{3,10}$/.test(username)) {
        setAccountAuthStatus("نام کاربری باید ۳ تا ۱۰ کاراکتر و شامل حروف انگلیسی، عدد یا نقطه باشد.", true);
        return;
    }
    if (password.length < 8) {
        setAccountAuthStatus("رمز عبور باید حداقل ۸ کاراکتر باشد.", true);
        return;
    }
    accountAuthSubmit.disabled = true;
    accountAuthSubmit.textContent = "در حال ورود...";
    accountAuthStatus.classList.add("hidden");
    try {
        await invokeAccountAuth("login", username, password);
        accountAuthOverlay.classList.add("hidden");
        welcomeOverlay?.classList.add("hidden");
        window.location.reload();
    } catch (error) {
        console.error("ACCOUNT LOGIN FAILED:", error);
        setAccountAuthStatus(error?.message || "نام کاربری یا رمز عبور اشتباه است.", true);
    } finally {
        accountAuthSubmit.disabled = false;
        accountAuthSubmit.textContent = "ورود به حساب";
    }
});

function setProfileAccountStatus(message, isError = false) {
    if (!profileAccountStatus) return;
    profileAccountStatus.textContent = message;
    profileAccountStatus.classList.toggle("is-error", isError);
    profileAccountStatus.classList.remove("hidden");
}

async function tryAutomaticRegistration() {
    if (registrationInProgress || state.isAccountRegistered() || !state.currentAuthUser?.is_anonymous) return;
    if (!state.backendReady || !state.gameSupabase || !state.currentProfile) return;
    if (state.profileNameEditing || state.profileNameSaveInProgress || state.avatarUploadInProgress) return;

    const username = String(state.currentProfile.username || "").trim();
    const password = String(profilePassword?.value || "");
    const avatar = String(state.currentProfile.avatar_url || "").trim();
    if (!/^[A-Za-z0-9.]{3,10}$/.test(username) || /^User(?:\.[A-Za-z0-9]+)?$/.test(username)) return;
    if (!avatar || avatar === "icons/profile.png" || avatar.startsWith("blob:")) return;
    if (password.length < 8) return;

    registrationInProgress = true;
    profilePassword.disabled = true;
    setProfileAccountStatus("هر سه مورد تکمیل شد؛ در حال ذخیره امن حساب شما...", false);
    try {
        await invokeAccountAuth("upgrade", username, password);
        profilePassword.value = "";
        setProfileAccountStatus("حساب شما با موفقیت ذخیره شد.", false);
        state.updateAccountGate();
        window.setTimeout(() => window.location.reload(), 500);
    } catch (error) {
        console.error("ACCOUNT REGISTRATION FAILED:", error);
        setProfileAccountStatus(error?.message || "ذخیره حساب انجام نشد. اتصال را بررسی و دوباره تلاش کنید.", true);
        profilePassword.disabled = false;
    } finally {
        registrationInProgress = false;
    }
}

profilePassword?.addEventListener("change", tryAutomaticRegistration);
profilePasswordForm?.addEventListener("submit", event => {
    event.preventDefault();
    tryAutomaticRegistration();
});
window.addEventListener("profile-account-details-changed", tryAutomaticRegistration);
window.addEventListener("game-auth-ready", () => state.updateAccountGate());
if (state.authReady) state.updateAccountGate();
