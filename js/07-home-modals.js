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
const profileRegisterButton = document.getElementById("profileRegisterButton");
const profileAccountStatus = document.getElementById("profileAccountStatus");
let accountAuthMode = "login";

function openHomeModal(overlay) {
    if (!overlay) return;
    infoOverlay.classList.add("hidden");
    settingsOverlay.classList.add("hidden");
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
    const passwordRow = document.getElementById("profilePasswordRow");
    if (passwordRow) passwordRow.classList.toggle("hidden", registered);
    if (profileRegisterButton) profileRegisterButton.classList.toggle("hidden", registered);
    if (registered) welcomeOverlay?.classList.add("hidden");
    else state.showAccountWelcome();
};

// Keep the information and settings buttons available before account registration.
document.getElementById("homeInfoButton")?.addEventListener("click", () => openHomeModal(infoOverlay));
document.getElementById("homeSettingsButton")?.addEventListener("click", () => openHomeModal(settingsOverlay));
document.getElementById("firstRunWelcomeClose")?.addEventListener("click", () => welcomeOverlay.classList.add("hidden"));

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
    accountAuthStatus.textContent = message;
    accountAuthStatus.classList.toggle("is-error", isError);
    accountAuthStatus.classList.remove("hidden");
}

function openAccountAuth(mode = "login") {
    accountAuthMode = mode;
    accountAuthForm.reset();
    accountAuthStatus.classList.add("hidden");
    accountAuthTitle.textContent = "بازیابی حساب";
    accountAuthDescription.textContent = "نام کاربری و رمز عبور حساب قبلی خود را وارد کنید.";
    accountAuthSubmit.textContent = "ورود به حساب";
    accountAuthPassword.autocomplete = "current-password";
    accountAuthOverlay.classList.remove("hidden");
    accountAuthUsername.focus();
}

document.getElementById("accountRecoveryButton")?.addEventListener("click", () => {
    closeHomeModal(settingsOverlay);
    openAccountAuth("login");
});

document.getElementById("accountAuthBack")?.addEventListener("click", () => accountAuthOverlay.classList.add("hidden"));
accountAuthOverlay?.addEventListener("click", event => {
    if (event.target === accountAuthOverlay) accountAuthOverlay.classList.add("hidden");
});
accountAuthUsername?.addEventListener("input", () => {
    accountAuthUsername.value = accountAuthUsername.value.replace(/[^A-Za-z0-9.]/g, "").slice(0, 10);
});

async function invokeAccountAuth(action, username, password) {
    const { data, error } = await state.gameSupabase.functions.invoke("account-auth", {
        body: { action, username, password }
    });
    if (error) throw error;
    if (!data?.success || !data.session)
        throw new Error(data?.error || "عملیات حساب انجام نشد.");
    const { error: sessionError } = await state.gameSupabase.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token
    });
    if (sessionError) throw sessionError;
    const { data: userData, error: userError } = await state.gameSupabase.auth.getUser();
    if (userError || !userData?.user) throw userError || new Error("نشست حساب دریافت نشد.");
    const { data: profile, error: profileError } = await state.gameSupabase
        .from("profiles").select("*").eq("id", userData.user.id).single();
    if (profileError || !profile) throw profileError || new Error("پروفایل حساب پیدا نشد.");
    state.currentAuthUser = userData.user;
    state.applyProfile({ ...profile, user_id: userData.user.id });
}

accountAuthForm?.addEventListener("submit", async event => {
    event.preventDefault();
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

profileRegisterButton?.addEventListener("click", async () => {
    if (!state.gameSupabase || !state.currentProfile || !state.currentAuthUser?.is_anonymous) {
        state.showDialog("ثبت حساب", "وضعیت حساب برای ثبت نام آماده نیست.");
        return;
    }
    const username = String(state.profileNameInput.value || "").trim();
    const password = profilePassword.value;
    if (!/^[A-Za-z0-9.]{3,10}$/.test(username) || /^User(?:\.[A-Za-z0-9]+)?$/.test(username)) {
        state.showDialog("نام کاربری", "ابتدا از بخش ویرایش پروفایل، یک نام کاربری معتبر انتخاب و ذخیره کنید.");
        return;
    }
    if (!state.currentProfile.avatar_url || state.currentProfile.avatar_url === "icons/profile.png") {
        state.showDialog("عکس پروفایل", "ابتدا عکس پروفایل خود را انتخاب و ذخیره کنید.");
        return;
    }
    if (password.length < 8) {
        profileAccountStatus.textContent = "رمز عبور باید حداقل ۸ کاراکتر باشد.";
        profileAccountStatus.classList.add("is-error");
        profileAccountStatus.classList.remove("hidden");
        return;
    }
    profileRegisterButton.disabled = true;
    profileRegisterButton.textContent = "در حال ثبت حساب...";
    profileAccountStatus.classList.add("hidden");
    try {
        await invokeAccountAuth("upgrade", username, password);
        profilePassword.value = "";
        state.profileNameEditing = false;
        state.profileNameInput.readOnly = true;
        state.profileNameActions.classList.add("hidden");
        document.getElementById("profileNameEditButton").classList.remove("hidden");
        welcomeOverlay?.classList.add("hidden");
        state.updateAccountGate();
        state.showDialog("ثبت نام موفق", "حساب شما با موفقیت ذخیره شد. اکنون می‌توانید وارد بازی شوید.", () => window.location.reload());
    } catch (error) {
        console.error("ACCOUNT REGISTRATION FAILED:", error);
        profileAccountStatus.textContent = error?.message || "ثبت حساب انجام نشد؛ دوباره تلاش کنید.";
        profileAccountStatus.classList.add("is-error");
        profileAccountStatus.classList.remove("hidden");
    } finally {
        profileRegisterButton.disabled = false;
        profileRegisterButton.textContent = "ثبت نام و ذخیره حساب";
    }
});

window.addEventListener("game-auth-ready", () => state.updateAccountGate());
if (state.authReady) state.updateAccountGate();
