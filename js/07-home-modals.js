import { state } from "../state.js";

const infoOverlay = document.getElementById("homeInfoOverlay");
const settingsOverlay = document.getElementById("homeSettingsOverlay");

function openHomeModal(overlay) {
    if (!overlay || !state.homeScreen || state.homeScreen.classList.contains("hidden")) return;
    infoOverlay.classList.add("hidden");
    settingsOverlay.classList.add("hidden");
    overlay.classList.remove("hidden");
}

function closeHomeModal(overlay) {
    overlay?.classList.add("hidden");
}

document.getElementById("homeInfoButton").addEventListener("click", () => openHomeModal(infoOverlay));
document.getElementById("homeSettingsButton").addEventListener("click", () => openHomeModal(settingsOverlay));

document.querySelectorAll("[data-close-home-modal]").forEach(button => {
    button.addEventListener("click", () => closeHomeModal(document.getElementById(button.dataset.closeHomeModal)));
});

[infoOverlay, settingsOverlay].forEach(overlay => {
    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeHomeModal(overlay);
    });
});

document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    closeHomeModal(infoOverlay);
    closeHomeModal(settingsOverlay);
});

const accountAuthOverlay = document.getElementById("accountAuthOverlay");
const accountAuthForm = document.getElementById("accountAuthForm");
const accountAuthUsername = document.getElementById("accountAuthUsername");
const accountAuthPassword = document.getElementById("accountAuthPassword");
const accountAuthTitle = document.getElementById("accountAuthTitle");
const accountAuthDescription = document.getElementById("accountAuthDescription");
const accountAuthSubmit = document.getElementById("accountAuthSubmit");
const accountAuthStatus = document.getElementById("accountAuthStatus");

function setAccountAuthStatus(message, isError = false) {
    accountAuthStatus.textContent = message;
    accountAuthStatus.classList.toggle("is-error", isError);
    accountAuthStatus.classList.remove("hidden");
}

function openAccountAuth() {
    const isAnonymous = state.currentAuthUser?.is_anonymous === true;
    accountAuthForm.reset();
    accountAuthStatus.classList.add("hidden");
    accountAuthTitle.textContent = isAnonymous ? "ثبت حساب دائمی" : "ورود به حساب";
    accountAuthDescription.textContent = isAnonymous
        ? "با انتخاب نام کاربری و رمز عبور، حساب فعلی‌ات دائمی می‌شود و اطلاعات بازی حفظ خواهد شد."
        : "برای ورود به حساب قبلی، نام کاربری و رمز عبور را وارد کن.";
    accountAuthSubmit.textContent = isAnonymous ? "ثبت حساب" : "ورود";
    accountAuthPassword.autocomplete = isAnonymous ? "new-password" : "current-password";
    accountAuthOverlay.classList.remove("hidden");
    accountAuthUsername.focus();
}

document.getElementById("accountRecoveryButton").addEventListener("click", () => {
    closeHomeModal(settingsOverlay);
    openAccountAuth();
});

document.getElementById("accountAuthBack").addEventListener("click", () => {
    accountAuthOverlay.classList.add("hidden");
});

accountAuthOverlay.addEventListener("click", event => {
    if (event.target === accountAuthOverlay)
        accountAuthOverlay.classList.add("hidden");
});

accountAuthUsername.addEventListener("input", () => {
    accountAuthUsername.value = accountAuthUsername.value.replace(/[^A-Za-z0-9.]/g, "").slice(0, 10);
});

accountAuthForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!state.gameSupabase || !state.currentProfile) {
        setAccountAuthStatus("اتصال بازی به سرور برقرار نیست.", true);
        return;
    }

    const username = accountAuthUsername.value.trim();
    const password = accountAuthPassword.value;
    const isAnonymous = state.currentAuthUser?.is_anonymous === true;

    if (!/^[A-Za-z0-9.]{3,10}$/.test(username)) {
        setAccountAuthStatus("نام کاربری باید ۳ تا ۱۰ کاراکتر و شامل حروف انگلیسی، عدد یا نقطه باشد.", true);
        return;
    }
    if (password.length < 8) {
        setAccountAuthStatus("رمز عبور باید حداقل ۸ کاراکتر باشد.", true);
        return;
    }

    accountAuthSubmit.disabled = true;
    accountAuthSubmit.textContent = "لطفاً صبر کن...";
    accountAuthStatus.classList.add("hidden");

    try {
        const { data, error } = await state.gameSupabase.functions.invoke("account-auth", {
            body: {
                action: isAnonymous ? "upgrade" : "login",
                username,
                password
            }
        });

        if (error)
            throw error;
        if (!data?.success || !data.session)
            throw new Error(data?.error || "عملیات حساب انجام نشد.");

        const { error: sessionError } = await state.gameSupabase.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
        });
        if (sessionError)
            throw sessionError;

        const { data: userData, error: userError } = await state.gameSupabase.auth.getUser();
        if (userError || !userData?.user)
            throw userError || new Error("نشست حساب دریافت نشد.");

        const { data: profile, error: profileError } = await state.gameSupabase
            .from("profiles")
            .select("*")
            .eq("id", userData.user.id)
            .single();
        if (profileError || !profile)
            throw profileError || new Error("پروفایل حساب پیدا نشد.");

        state.currentAuthUser = userData.user;
        state.applyProfile({ ...profile, user_id: userData.user.id });
        accountAuthOverlay.classList.add("hidden");
        state.showDialog("موفق", isAnonymous ? "حساب فعلی با موفقیت دائمی شد و اطلاعات بازی حفظ شد." : "با موفقیت وارد حساب شدی.");
    } catch (error) {
        console.error("ACCOUNT AUTH ERROR:", error);
        const message = error?.message || "خطا در ارتباط با سرور.";
        setAccountAuthStatus(message, true);
    } finally {
        accountAuthSubmit.disabled = false;
        accountAuthSubmit.textContent = state.currentAuthUser?.is_anonymous ? "ثبت حساب" : "ورود";
    }
});
