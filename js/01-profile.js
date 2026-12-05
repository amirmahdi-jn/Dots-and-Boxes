import { state } from "../state.js";

state.userNameElement = document.getElementById("userName");
state.profileOverlay = document.getElementById("profileOverlay");
state.profileNameInput = document.getElementById("profileNameInput");
state.profileNameActions = document.getElementById("profileNameActions");
state.profileDisplayName = document.getElementById("profileDisplayName");
state.profileAvatarImage = document.getElementById("profileAvatarImage");
state.headerAvatarImage = document.getElementById("headerAvatarImage");
state.currentProfile = null;
state.backendReady = false;
state.userNameElement.textContent = "User";
state.profileNameInput.value = "User";
state.profileDisplayName.textContent = "User";
state.createUserName = function () {
    return "User";
};

state.isProfileComplete = function () {
    const profile = state.currentProfile;
    if (!profile)
        return false;
    const username = String(profile.username || "").trim();
    const isDefaultName = /^User(?:\.[A-Za-z0-9]+)?$/.test(username);
    const hasValidName = /^[A-Za-z0-9.]{3,10}$/.test(username) && !isDefaultName;
    const avatar = String(profile.avatar_url || "").trim();
    const hasAvatar = Boolean(avatar && avatar !== "icons/profile.png");
    return hasValidName && hasAvatar;
};

state.applyProfile = function (profile) {
    const storedName = String(profile.username || "").trim();
    const isDefaultName = /^User(?:\.[A-Za-z0-9]+)?$/.test(storedName);
    state.currentProfile = { ...profile, username: isDefaultName ? "User" : storedName };
    state.userNameElement.textContent = state.currentProfile.username;
    state.profileNameInput.value = state.currentProfile.username;
    state.profileDisplayName.textContent = state.currentProfile.username;
    if (profile.avatar_url) {
        state.profileAvatarImage.src = profile.avatar_url;
        state.headerAvatarImage.src = profile.avatar_url;
    }
    state.balance = Number(profile.coins);
    state.wheelCooldownUntil = profile.wheel_cooldown_until ? new Date(profile.wheel_cooldown_until).getTime() : 0;
    state.updateBalanceDisplays();
    state.updateWheelTimer();
    state.renderProfileStats(profile);
};

state.renderProfileStats = function (profile) {
    const games = Number(profile.games_played || 0);
    const wins = Number(profile.games_won || 0);
    const draws = Number(profile.games_drawn || 0);
    const winRate = games > 0 ? Math.round((wins / games) * 100) : 0;
    document.getElementById("profileCoinsStat").textContent = state.persianDigits(Number(state.balance ?? profile.coins ?? 0));
    document.getElementById("profileGamesStat").textContent = state.persianDigits(games);
    document.getElementById("profileWinsStat").textContent = state.persianDigits(wins);
    document.getElementById("profileDrawsStat").textContent = state.persianDigits(draws);
    document.getElementById("profileWinRateStat").textContent = `%${state.persianDigits(winRate)}`;
    document.querySelectorAll(".profile-achievement-row").forEach(row => {
        const earned = profile[row.dataset.achievement] === true;
        row.classList.toggle("is-earned", earned);
        row.querySelector(".profile-achievement-star").setAttribute(
            "aria-label", earned ? "دریافت شده" : "دریافت نشده"
        );
    });
};

state.openProfile = function () {
    if (state.homeScreen.classList.contains("hidden"))
        return;
    state.profileOverlay.classList.remove("hidden");
    state.profileNameInput.value = state.userNameElement.textContent;
    state.profileDisplayName.textContent = state.userNameElement.textContent;
    if (state.currentProfile)
        state.renderProfileStats(state.currentProfile);
};

state.closeProfile = function () {
    state.profileOverlay.classList.add("hidden");
    state.profileNameInput.readOnly = true;
    state.profileNameActions.classList.add("hidden");
    document.getElementById("profileNameEditButton").classList.remove("hidden");
};

document.getElementById("profileOpenButton").addEventListener("click", state.openProfile);
state.userNameElement.addEventListener("click", state.openProfile);
document.getElementById("profileCloseButton").addEventListener("click", state.closeProfile);
state.profileOverlay.addEventListener("click", event => {
    if (event.target === state.profileOverlay)
        state.closeProfile();
});

state.profileNameInput.maxLength = 10;
state.profileNameInput.minLength = 3;
state.profileNameInput.pattern = "[A-Za-z0-9.]{3,10}";

state.profileNameInput.addEventListener("input", () => {
    state.profileNameInput.value = state.profileNameInput.value.replace(/[^A-Za-z0-9.]/g, "").slice(0, 10);
});

const profileCameraButton = document.getElementById("profileCameraButton");
const profileImageInput = document.getElementById("profileImageInput");
let avatarUploadInProgress = false;

const waitBeforeAvatarRetry = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

const isAvatarNetworkError = error => {
    const message = String(error?.message || error || "").toLowerCase();
    return error instanceof TypeError || message.includes("failed to fetch") || message.includes("networkerror") || message.includes("network request failed") || message.includes("load failed");
};

const getAvatarErrorDetails = error => {
    const parts = [error?.message || String(error || "خطای نامشخص")];
    if (error?.statusCode)
        parts.push(`HTTP: ${error.statusCode}`);
    if (error?.code)
        parts.push(`Code: ${error.code}`);
    if (error?.error)
        parts.push(`Storage: ${error.error}`);
    if (error?.details)
        parts.push(`Details: ${error.details}`);
    if (error?.hint)
        parts.push(`Hint: ${error.hint}`);
    return parts.join("\n");
};

const runAvatarRequest = async request => {
    let lastError;

    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            return await request();
        } catch (error) {
            lastError = error;
            if (!isAvatarNetworkError(error) || attempt === 3)
                throw error;
            await waitBeforeAvatarRetry(attempt * 900);
        }
    }

    throw lastError;
};

profileCameraButton.addEventListener("click", () => {
    if (!avatarUploadInProgress)
        profileImageInput.click();
});

profileImageInput.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file)
        return;

    if (avatarUploadInProgress) {
        event.target.value = "";
        return;
    }

    const allowedTypes = {
        "image/jpeg": "jpg",
        "image/png": "png"
    };

    if (!Object.prototype.hasOwnProperty.call(allowedTypes, file.type)) {
        state.showDialog("فرمت تصویر نامعتبر", "لطفاً تصویر را با فرمت JPG یا PNG انتخاب کن.");
        event.target.value = "";
        return;
    }

    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
        state.showDialog("حجم تصویر نامعتبر", "تصویر باید بیشتر از صفر و حداکثر ۱۰ مگابایت باشد.");
        event.target.value = "";
        return;
    }

    if (!state.backendReady || !state.gameSupabase || !state.currentProfile?.id) {
        state.showDialog("اتصال برقرار نیست", "برای ذخیره تصویر، ابتدا اتصال بازی به حساب کاربری را بررسی کن.");
        event.target.value = "";
        return;
    }

    avatarUploadInProgress = true;
    profileCameraButton.disabled = true;
    profileImageInput.disabled = true;

    let uploadedPath = null;
    let uploadConfirmed = false;

    try {
        const profileId = state.currentProfile.id;
        const { data: sessionData, error: sessionError } = await state.gameSupabase.auth.getSession();

        if (sessionError)
            throw sessionError;

        const sessionUserId = sessionData?.session?.user?.id;
        if (!sessionUserId)
            throw new Error("نشست کاربر پیدا نشد. یک بار از بازی خارج و دوباره وارد شو.");

        if (sessionUserId !== profileId)
            throw new Error("شناسه نشست کاربر با شناسه پروفایل یکسان نیست. صفحه بازی را دوباره بارگذاری کن.");

        const extension = allowedTypes[file.type];
        const randomPart = window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
        uploadedPath = `${profileId}/avatar-${randomPart}.${extension}`;

        const uploadResult = await runAvatarRequest(async () => {
            const result = await state.gameSupabase.storage
                .from("avatars")
                .upload(uploadedPath, file, {
                    upsert: true,
                    cacheControl: "0",
                    contentType: file.type
                });

            if (result.error)
                throw result.error;

            return result;
        });

        uploadConfirmed = Boolean(uploadResult?.data?.path || uploadedPath);

        const { data: publicUrlData } = state.gameSupabase.storage
            .from("avatars")
            .getPublicUrl(uploadedPath);

        const publicUrl = publicUrlData?.publicUrl;
        if (!publicUrl)
            throw new Error("Supabase آدرس عمومی تصویر را برنگرداند.");

        const updateResult = await runAvatarRequest(async () => {
            const result = await state.gameSupabase
                .from("profiles")
                .update({
                    avatar_url: publicUrl,
                    updated_at: new Date().toISOString()
                })
                .eq("id", profileId)
                .select("id")
                .maybeSingle();

            if (result.error)
                throw result.error;

            if (!result.data)
                throw new Error("تصویر آپلود شد، اما ردیف پروفایل به‌روزرسانی نشد.");

            return result;
        });

        if (!updateResult?.data?.id)
            throw new Error("ذخیره آدرس تصویر در پروفایل تأیید نشد.");

        state.currentProfile.avatar_url = publicUrl;
        state.profileAvatarImage.src = publicUrl;
        state.headerAvatarImage.src = publicUrl;
    } catch (error) {
        if (uploadedPath && uploadConfirmed && !isAvatarNetworkError(error)) {
            try {
                const { error: cleanupError } = await state.gameSupabase.storage
                    .from("avatars")
                    .remove([uploadedPath]);
                if (cleanupError)
                    console.error("Avatar cleanup failed:", cleanupError);
            } catch (cleanupError) {
                console.error("Avatar cleanup failed:", cleanupError);
            }
        }

        console.error("PROFILE AVATAR FLOW ERROR:", error);
        let message = getAvatarErrorDetails(error);

        if (isAvatarNetworkError(error)) {
            message += "\n\nمرورگر از سرور پاسخ دریافت نکرد. این حالت معمولاً به ارتباط شبکه، CORS یا در دسترس نبودن مسیر Storage مربوط است؛ درخواست ممکن است پیش از رسیدن به Supabase متوقف شده باشد.";
        }

        state.showDialog("ذخیره تصویر ناموفق", `تصویر پروفایل ذخیره نشد.\n\nجزئیات خطا:\n${message}`);
    } finally {
        avatarUploadInProgress = false;
        profileCameraButton.disabled = false;
        profileImageInput.disabled = false;
        event.target.value = "";
    }
});

document.getElementById("profileNameEditButton").addEventListener("click", () => {
    state.profileNameInput.readOnly = false;
    state.profileNameInput.focus();
    state.profileNameInput.select();
    state.profileNameActions.classList.remove("hidden");
    document.getElementById("profileNameEditButton").classList.add("hidden");
});

document.getElementById("profileNameSaveButton").addEventListener("click", async () => {
    const newName = state.profileNameInput.value.trim();

    if (!/^[A-Za-z0-9.]{3,10}$/.test(newName)) {
        state.showDialog("نام نامعتبر", "نام باید ۳ تا ۱۰ کاراکتر باشد و فقط شامل حروف انگلیسی، اعداد و نقطه باشد.");
        return;
    }

    if (!state.backendReady || !state.currentProfile) {
        state.showDialog("اتصال برقرار نیست", "برای ذخیره نام، ابتدا اتصال دیتابیس را بررسی کن.");
        return;
    }

    const { error } = await state.gameSupabase
        .from("profiles")
        .update({
            username: newName,
            updated_at: new Date().toISOString()
        })
        .eq("id", state.currentProfile.id);

    if (error) {
        state.showDialog("ذخیره نام ناموفق", "تغییر نام کاربری ذخیره نشد.");
        return;
    }

    state.currentProfile.username = newName;
    state.userNameElement.textContent = newName;
    state.profileDisplayName.textContent = newName;
    state.profileNameInput.value = newName;
    state.profileNameInput.readOnly = true;
    state.profileNameActions.classList.add("hidden");
    document.getElementById("profileNameEditButton").classList.remove("hidden");
});

document.getElementById("profileNameCancelButton").addEventListener("click", () => {
    state.profileNameInput.value = state.userNameElement.textContent;
    state.profileNameInput.readOnly = true;
    state.profileNameActions.classList.add("hidden");
    document.getElementById("profileNameEditButton").classList.remove("hidden");
});
