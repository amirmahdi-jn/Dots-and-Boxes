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
    if (globalThis.crypto && globalThis.crypto.getRandomValues) {
        globalThis.crypto.getRandomValues(values);
        for (const value of values)
            suffix += characters[value % characters.length];
    }
    else {
        for (let index = 0; index < 3; index++)
            suffix += characters[Math.floor(Math.random() * characters.length)];
    }
    return `User.${suffix}`;
};

state.updateProfileStats = function (profile) {
    const total = Number(profile.total_games ?? profile.games_played ?? NaN);
    const wins = Number(profile.wins ?? profile.games_won ?? NaN);
    const draws = Number(profile.draws ?? profile.games_drawn ?? NaN);
    document.getElementById("profileCoins").textContent = state.persianDigits(Number(profile.coins || 0));
    document.getElementById("profileGames").textContent = Number.isFinite(total) ? state.persianDigits(total) : "—";
    document.getElementById("profileWins").textContent = Number.isFinite(wins) ? state.persianDigits(wins) : "—";
    document.getElementById("profileDraws").textContent = Number.isFinite(draws) ? state.persianDigits(draws) : "—";
    document.getElementById("profileWinRate").textContent = Number.isFinite(total) && total > 0 && Number.isFinite(wins) ? `${state.persianDigits(Math.round(wins / total * 100))}٪` : "—";
};

state.applyProfile = function (profile) {
    state.currentProfile = profile;
    state.userNameElement.textContent = profile.username;
    state.profileNameInput.value = profile.username;
    state.profileDisplayName.textContent = profile.username;
    const avatar = profile.avatar_url || "icons/profile.png";
    state.profileAvatarImage.src = avatar;
    state.headerAvatarImage.src = avatar;
    state.balance = Number(profile.coins);
    state.wheelCooldownUntil = profile.wheel_cooldown_until ? new Date(profile.wheel_cooldown_until).getTime() : 0;
    state.updateBalanceDisplays();
    state.updateWheelTimer();
    state.updateProfileStats(profile);
};

state.openProfile = function () {
    if (state.homeScreen.classList.contains("hidden"))
        return;
    state.profileOverlay.classList.remove("hidden");
    state.profileNameInput.value = state.currentProfile?.username || state.userNameElement.textContent;
    state.profileDisplayName.textContent = state.currentProfile?.username || state.userNameElement.textContent;
    state.updateProfileStats(state.currentProfile || { coins: state.balance || 0 });
    state.resetProfileNameEditor();
};

state.resetProfileNameEditor = function () {
    state.profileNameInput.readOnly = true;
    state.profileNameActions.classList.add("hidden");
    document.getElementById("profileNameEditButton").classList.remove("hidden");
};

state.closeProfile = function () {
    state.profileOverlay.classList.add("hidden");
    state.profileNameInput.value = state.currentProfile?.username || state.userNameElement.textContent;
    state.resetProfileNameEditor();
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
document.getElementById("profileImageInput").addEventListener("change", async event => {
    const file = event.target.files && event.target.files[0];
    if (!file)
        return;
    if (!file.type.startsWith("image/")) {
        state.showDialog("فایل نامعتبر", "لطفاً یک تصویر انتخاب کن.");
        event.target.value = "";
        return;
    }
    if (file.size > 5 * 1024 * 1024) {
        state.showDialog("حجم تصویر زیاد است", "حجم تصویر باید کمتر از ۵ مگابایت باشد.");
        event.target.value = "";
        return;
    }
    if (!state.backendReady || !state.currentProfile) {
        state.showDialog("اتصال برقرار نیست", "برای ذخیره تصویر، ابتدا اتصال دیتابیس را بررسی کن.");
        event.target.value = "";
        return;
    }
    const cameraButton = document.getElementById("profileCameraButton");
    cameraButton.disabled = true;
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
        state.showDialog("تصویر ذخیره شد", "تصویر پروفایل با موفقیت تغییر کرد.");
    }
    catch (error) {
        state.showDialog("ذخیره تصویر ناموفق", "ذخیره تصویر انجام نشد. وجود باکت عمومی avatars و دسترسی آپلود در Supabase را بررسی کن.");
    }
    finally {
        cameraButton.disabled = false;
        event.target.value = "";
    }
});
document.getElementById("profileNameEditButton").addEventListener("click", () => {
    state.profileNameInput.readOnly = false;
    state.profileNameActions.classList.remove("hidden");
    document.getElementById("profileNameEditButton").classList.add("hidden");
    state.profileNameInput.focus();
    state.profileNameInput.select();
});
document.getElementById("profileNameSaveButton").addEventListener("click", async () => {
    const newName = state.profileNameInput.value.trim();
    if (!newName || newName.length > 24) {
        state.showDialog("نام نامعتبر", "نام کاربری باید بین ۱ تا ۲۴ نویسه باشد.");
        return;
    }
    if (!state.backendReady || !state.currentProfile) {
        state.showDialog("اتصال برقرار نیست", "برای ذخیره نام، ابتدا اتصال دیتابیس را بررسی کن.");
        return;
    }
    const saveButton = document.getElementById("profileNameSaveButton");
    saveButton.disabled = true;
    try {
        const { error } = await state.gameSupabase.from("profiles").update({ username: newName, updated_at: new Date().toISOString() }).eq("id", state.currentProfile.id);
        if (error)
            throw error;
        state.currentProfile.username = newName;
        state.userNameElement.textContent = newName;
        state.profileDisplayName.textContent = newName;
        state.profileNameInput.value = newName;
        state.resetProfileNameEditor();
    }
    catch (error) {
        state.showDialog("ذخیره نام ناموفق", "تغییر نام کاربری ذخیره نشد. ممکن است این نام قبلاً انتخاب شده باشد.");
    }
    finally {
        saveButton.disabled = false;
    }
});
document.getElementById("profileNameCancelButton").addEventListener("click", () => {
    state.profileNameInput.value = state.currentProfile?.username || state.userNameElement.textContent;
    state.resetProfileNameEditor();
});
