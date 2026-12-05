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
document.getElementById("profileCameraButton").addEventListener("click", () => {
    document.getElementById("profileImageInput").click();
});
document.getElementById("profileImageInput").addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file)
        return;

    if (!file.type.startsWith("image/")) {
        state.showDialog("فایل نامعتبر", "لطفاً یک تصویر انتخاب کن.");
        event.target.value = "";
        return;
    }

    if (!state.backendReady || !state.currentProfile) {
        state.showDialog("اتصال برقرار نیست", "برای ذخیره تصویر، ابتدا اتصال دیتابیس را بررسی کن.");
        event.target.value = "";
        return;
    }

    const profileId = state.currentProfile.id;
    const previousAvatar = state.currentProfile.avatar_url || "icons/profile.png";
    const previewUrl = URL.createObjectURL(file);
    state.profileAvatarImage.src = previewUrl;
    state.headerAvatarImage.src = previewUrl;

    try {
        const path = `${profileId}/avatar-${Date.now()}`;
        const { error: uploadError } = await state.gameSupabase.storage.from("avatars").upload(path, file, {
            upsert: true,
            contentType: file.type,
            cacheControl: "31536000"
        });

        if (uploadError)
            throw uploadError;

        const { data } = state.gameSupabase.storage.from("avatars").getPublicUrl(path);
        const publicUrl = data.publicUrl;
        const { error: updateError } = await state.gameSupabase
            .from("profiles")
            .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
            .eq("id", profileId);

        if (updateError)
            throw updateError;

        state.currentProfile.avatar_url = publicUrl;
        state.profileAvatarImage.src = publicUrl;
        state.headerAvatarImage.src = publicUrl;
    } catch (error) {
        state.currentProfile.avatar_url = previousAvatar;
        state.profileAvatarImage.src = previousAvatar;
        state.headerAvatarImage.src = previousAvatar;
        state.showDialog("ذخیره تصویر ناموفق", "تصویر فوراً پیش‌نمایش شد، اما ذخیره نهایی انجام نشد. اتصال و تنظیمات دیتابیس را بررسی کن.");
    } finally {
        URL.revokeObjectURL(previewUrl);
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
    const { error } = await state.gameSupabase.from("profiles").update({ username: newName, updated_at: new Date().toISOString() }).eq("id", state.currentProfile.id);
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
