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
state.createUserName = function () {
    const characters = "abcdefghijklmnopqrstuvwxyz0123456789";
    let suffix = "";
    const values = new Uint8Array(3);
    if (crypto && crypto.getRandomValues) {
        crypto.getRandomValues(values);
        for (const value of values)
            suffix += characters[value % characters.length];
    }
    else {
        for (let index = 0; index < 3; index++)
            suffix += characters[Math.floor(Math.random() * characters.length)];
    }
    return `User.${suffix}`;
};

state.applyProfile = function (profile) {
    state.currentProfile = profile;
    state.userNameElement.textContent = profile.username;
    state.profileNameInput.value = profile.username;
    state.profileDisplayName.textContent = profile.username;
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
    const earnedAchievements = [];
    document.querySelectorAll(".profile-achievement-row").forEach(row => {
        const earned = profile[row.dataset.achievement] === true;
        row.classList.toggle("is-earned", earned);
        const star = row.querySelector(".profile-achievement-star");
        star.setAttribute("aria-label", earned ? "دریافت شده" : "دریافت نشده");
        if (earned)
            earnedAchievements.push(row.querySelector("span:last-child").textContent.trim());
    });

    const earnedStars = document.getElementById("profileEarnedStars");
    earnedStars.replaceChildren();
    earnedAchievements.forEach((achievement, index) => {
        const star = document.createElement("span");
        star.className = "profile-earned-star";
        star.textContent = "★";
        star.setAttribute("aria-label", `دستاورد ${achievement}`);
        earnedStars.appendChild(star);
    });
    earnedStars.hidden = earnedAchievements.length === 0;
    earnedStars.setAttribute(
        "aria-label",
        `${state.persianDigits(earnedAchievements.length)} ستاره از ۵ ستاره`
    );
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
    try {
        const path = `${state.currentProfile.id}/avatar-${Date.now()}`;
        const { error: uploadError } = await state.gameSupabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
        if (uploadError)
            throw uploadError;
        const { data } = state.gameSupabase.storage.from("avatars").getPublicUrl(path);
        const { error: updateError } = await state.gameSupabase.from("profiles").update({ avatar_url: data.publicUrl, updated_at: new Date().toISOString() }).eq("id", state.currentProfile.id);
        if (updateError)
            throw updateError;
        state.currentProfile.avatar_url = data.publicUrl;
        state.profileAvatarImage.src = data.publicUrl;
        state.headerAvatarImage.src = data.publicUrl;
    }
    catch (error) {
        state.showDialog("ذخیره تصویر ناموفق", "ذخیره تصویر انجام نشد. اتصال و تنظیمات دیتابیس را بررسی کن.");
    }
    event.target.value = "";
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
    if (!newName || newName.length > 24) {
        state.showDialog("نام نامعتبر", "نام کاربری نمی‌تواند خالی باشد.");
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
