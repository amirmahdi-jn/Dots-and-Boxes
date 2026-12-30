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
state.userNameElement.textContent = "";
state.profileNameInput.value = "";
state.profileDisplayName.textContent = "";
state.profileNameEditing = false;
state.profileNameSaveInProgress = false;
state.profileSaveStatusTimer = null;
state.showProfileSaveStatus = function (message, isError = false) {
    const status = document.getElementById("profileSaveStatus");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", isError);
    status.classList.remove("hidden");
    clearTimeout(state.profileSaveStatusTimer);
    state.profileSaveStatusTimer = setTimeout(() => status.classList.add("hidden"), 2600);
};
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

state.applyProfile = function (profile, options = {}) {
    const storedName = String(profile.username || "").trim();
    const isDefaultName = /^User(?:\.[A-Za-z0-9]+)?$/.test(storedName);
    const previousProfile = state.currentProfile;
    const nextProfile = { ...profile, username: isDefaultName ? "User" : storedName };
    if (state.avatarUploadInProgress && previousProfile?.avatar_url)
        nextProfile.avatar_url = previousProfile.avatar_url;
    if (state.profileNameSaveInProgress && previousProfile?.username)
        nextProfile.username = previousProfile.username;
    state.currentProfile = nextProfile;
    const accountRegistered = Boolean(state.currentAuthUser && state.currentAuthUser.is_anonymous !== true);
    document.getElementById("adminEntry").classList.toggle("hidden", state.currentProfile.username !== "AmirMahdi");
    document.getElementById("profilePasswordRow")?.classList.toggle("hidden", accountRegistered);
    document.getElementById("profileRegisterButton")?.classList.toggle("hidden", accountRegistered);
    const nameEditButton = document.getElementById("profileNameEditButton");
    if (nameEditButton) nameEditButton.disabled = accountRegistered;
    state.userNameElement.textContent = state.currentProfile.username;
    if (!state.profileNameEditing && !state.profileNameSaveInProgress)
        state.profileNameInput.value = state.currentProfile.username;
    state.profileDisplayName.textContent = state.currentProfile.username;
    const avatarUrl = state.currentProfile.avatar_url || "icons/profile.png";
    if (!state.avatarUploadInProgress) {
        state.profileAvatarImage.src = avatarUrl;
        state.headerAvatarImage.src = avatarUrl;
    }
    state.appShell?.classList.remove("profile-pending");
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
    if (!state.backendReady || !state.currentProfile)
        return;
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

const PROFILE_AVATAR_BUCKET = "avatars";
const PROFILE_AVATAR_MAX_BYTES = 10 * 1024 * 1024;
const PROFILE_AVATAR_ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);

state.avatarUploadInProgress = false;

function getProfileErrorMessage(error) {
    if (!error)
        return "خطای نامشخص";

    const parts = [];
    if (error.message)
        parts.push(String(error.message));
    if (error.code)
        parts.push(`Code: ${error.code}`);
    if (error.status || error.statusCode)
        parts.push(`Status: ${error.status || error.statusCode}`);
    if (error.details)
        parts.push(`Details: ${error.details}`);
    if (error.hint)
        parts.push(`Hint: ${error.hint}`);

    if (error instanceof TypeError && /fetch/i.test(error.message || "")) {
        parts.push("ارتباط مرورگر با سرویس ذخیره‌سازی برقرار نشد. اتصال شبکه، آدرس پروژه و دسترسی Storage را بررسی کن.");
    }

    return parts.length ? parts.join("\n") : String(error);
}

function wait(milliseconds) {
    return new Promise(resolve => setTimeout(resolve, milliseconds));
}

async function getVerifiedProfileSession() {
    const { data, error } = await state.gameSupabase.auth.getSession();
    if (error)
        throw error;

    const session = data?.session;
    if (!session?.access_token || !session.user?.id)
        throw new Error("نشست کاربر معتبر نیست. بازی را یک بار تازه‌سازی کن و دوباره وارد شو.");

    const profileId = state.currentProfile?.id;
    if (!profileId || session.user.id !== profileId)
        throw new Error("شناسه حساب واردشده با شناسه پروفایل مطابقت ندارد. بازی را تازه‌سازی کن.");

    return session;
}

async function prepareAvatarFile(file) {
    if (!PROFILE_AVATAR_ALLOWED_TYPES.has(file.type))
        throw new Error("فقط تصویرهای PNG و JPEG مجاز هستند.");

    if (file.size > PROFILE_AVATAR_MAX_BYTES)
        throw new Error("حجم تصویر بیشتر از ۱۰ مگابایت است.");

    // همیشه تصویر را قبل از آپلود به مربع واقعی تبدیل می‌کنیم:
    // از تصویر مستطیلی، مربع مرکزی بریده می‌شود و سپس به اندازه ثابت می‌رسد.
    if (typeof createImageBitmap !== "function")
        throw new Error("مرورگر امکان آماده‌سازی تصویر پروفایل را ندارد. لطفاً مرورگر را به‌روزرسانی کن.");

    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    } catch {
        throw new Error("خواندن تصویر انتخاب‌شده ممکن نشد. لطفاً یک تصویر PNG یا JPEG دیگر انتخاب کن.");
    }

    try {
        const sourceSide = Math.min(bitmap.width, bitmap.height);
        const sourceX = Math.floor((bitmap.width - sourceSide) / 2);
        const sourceY = Math.floor((bitmap.height - sourceSide) / 2);
        const outputSide = 768;

        const canvas = document.createElement("canvas");
        canvas.width = outputSide;
        canvas.height = outputSide;

        const context = canvas.getContext("2d");
        if (!context)
            throw new Error("آماده‌سازی تصویر پروفایل انجام نشد.");

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";
        context.drawImage(
            bitmap,
            sourceX, sourceY, sourceSide, sourceSide,
            0, 0, outputSide, outputSide
        );

        const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
        const blob = await new Promise(resolve =>
            canvas.toBlob(resolve, outputType, 0.9)
        );

        if (!blob)
            throw new Error("تبدیل تصویر پروفایل انجام نشد.");

        if (blob.size > PROFILE_AVATAR_MAX_BYTES)
            throw new Error("حجم تصویر پس از آماده‌سازی همچنان بیشتر از ۱۰ مگابایت است.");

        const extension = outputType === "image/png" ? "png" : "jpg";
        return new File([blob], `avatar-square.${extension}`, {
            type: outputType,
            lastModified: Date.now()
        });
    } finally {
        bitmap.close?.();
    }
}

function getOwnedAvatarPath(publicUrl, userId) {
    if (!publicUrl || !userId)
        return null;

    try {
        const url = new URL(publicUrl);
        const marker = `/storage/v1/object/public/${PROFILE_AVATAR_BUCKET}/`;
        const markerIndex = url.pathname.indexOf(marker);
        if (markerIndex === -1)
            return null;

        const path = decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
        return path.startsWith(`${userId}/`) ? path : null;
    } catch {
        return null;
    }
}

async function uploadAvatarWithRetry(path, file) {
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
        try {
            const { data, error } = await state.gameSupabase.storage
                .from(PROFILE_AVATAR_BUCKET)
                .upload(path, file, {
                    cacheControl: "3600",
                    upsert: true,
                    contentType: file.type
                });

            if (error)
                throw error;
            if (!data?.path)
                throw new Error("آپلود انجام شد اما مسیر فایل از Storage دریافت نشد.");
            return data;
        } catch (error) {
            lastError = error;
            const isNetworkError = error instanceof TypeError || /failed to fetch|network|timeout/i.test(error?.message || "");
            if (!isNetworkError || attempt === 3)
                throw error;
            await wait(attempt * 900);
        }
    }
    throw lastError || new Error("آپلود تصویر ناموفق بود.");
}

function setAvatarImages(url) {
    const finalUrl = url || "icons/profile.png";
    state.profileAvatarImage.src = finalUrl;
    state.headerAvatarImage.src = finalUrl;

    const profileId = String(state.currentProfile?.id || "");
    const username = String(state.currentProfile?.username || "");
    const players = state.dotsMatch?.players || [];

    players.forEach(player => {
        if (String(player.id) === profileId) {
            player.avatar = finalUrl;
            player.avatar_url = finalUrl;
        }
    });

    const setPlayerAvatar = (containerId, player) => {
        if (!player || String(player.id) !== profileId)
            return;
        const image = document.getElementById(containerId)?.querySelector("img");
        if (image)
            image.src = finalUrl;
    };

    setPlayerAvatar("playerOneAvatar", players[0]);
    setPlayerAvatar("playerTwoAvatar", players[1]);

    ["Left", "Right"].forEach(side => {
        const name = document.getElementById(`search${side}Name`);
        const image = document.getElementById(`search${side}Avatar`);
        if (name && image && username && name.textContent.trim() === username)
            image.src = finalUrl;
    });

    document.querySelectorAll(".chat-message-mine .chat-message-avatar").forEach(image => {
        image.src = finalUrl;
    });
}

const profileCameraButton = document.getElementById("profileCameraButton");
const profileImageInput = document.getElementById("profileImageInput");

profileImageInput.accept = "image/png,image/jpeg";

profileCameraButton.addEventListener("click", () => {
    if (state.avatarUploadInProgress)
        return;
    profileImageInput.click();
});

profileImageInput.addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file)
        return;

    if (state.avatarUploadInProgress) {
        event.target.value = "";
        return;
    }

    if (!state.backendReady || !state.gameSupabase || !state.currentProfile) {
        console.warn("PROFILE AVATAR: Supabase session is not ready.");
        event.target.value = "";
        return;
    }

    state.avatarUploadInProgress = true;
    profileCameraButton.disabled = true;
    profileImageInput.disabled = true;
    profileCameraButton.setAttribute("aria-busy", "true");

    let uploadedPath = null;
    let previewObjectUrl = null;
    const oldAvatarUrl = state.currentProfile.avatar_url || null;

    try {
        previewObjectUrl = URL.createObjectURL(file);
        state.currentProfile.avatar_url = previewObjectUrl;
        setAvatarImages(previewObjectUrl);

        const [session, preparedFile] = await Promise.all([
            getVerifiedProfileSession(),
            prepareAvatarFile(file)
        ]);

        const extension = preparedFile.type === "image/png" ? "png" : "jpg";
        const uniquePart = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        uploadedPath = `${session.user.id}/avatar-${uniquePart}.${extension}`;

        await uploadAvatarWithRetry(uploadedPath, preparedFile);

        const { data: publicUrlData } = state.gameSupabase.storage
            .from(PROFILE_AVATAR_BUCKET)
            .getPublicUrl(uploadedPath);
        const basePublicUrl = publicUrlData?.publicUrl;
        if (!basePublicUrl)
            throw new Error("آدرس عمومی تصویر از Supabase دریافت نشد.");

        const publicUrl = `${basePublicUrl}${basePublicUrl.includes("?") ? "&" : "?"}v=${Date.now()}`;
        const { data: updatedProfile, error: updateError } = await state.gameSupabase
            .from("profiles")
            .update({
                avatar_url: publicUrl,
                updated_at: new Date().toISOString()
            })
            .eq("id", session.user.id)
            .select("id, avatar_url")
            .maybeSingle();

        if (updateError)
            throw updateError;
        if (!updatedProfile?.id || updatedProfile.avatar_url !== publicUrl)
            throw new Error("تصویر آپلود شد، اما آدرس آن در پروفایل ذخیره نشد.");

        state.currentProfile.avatar_url = publicUrl;
        setAvatarImages(publicUrl);
        state.showProfileSaveStatus("عکس پروفایل با موفقیت ذخیره شد");

        const oldPath = getOwnedAvatarPath(oldAvatarUrl, session.user.id);
        if (oldPath && oldPath !== uploadedPath) {
            try {
                const { error: removeError } = await state.gameSupabase.storage
                    .from(PROFILE_AVATAR_BUCKET)
                    .remove([oldPath]);
                if (removeError)
                    console.warn("Old avatar cleanup failed:", removeError);
            } catch (cleanupError) {
                console.warn("Old avatar cleanup failed:", cleanupError);
            }
        }
    } catch (error) {
        if (uploadedPath && state.gameSupabase) {
            try {
                const oldPath = getOwnedAvatarPath(oldAvatarUrl, state.currentProfile?.id);
                if (uploadedPath !== oldPath) {
                    const { error: cleanupError } = await state.gameSupabase.storage
                        .from(PROFILE_AVATAR_BUCKET)
                        .remove([uploadedPath]);
                    if (cleanupError)
                        console.warn("Temporary avatar cleanup failed:", cleanupError);
                }
            } catch (cleanupError) {
                console.warn("Temporary avatar cleanup failed:", cleanupError);
            }
        }

        state.currentProfile.avatar_url = oldAvatarUrl;
        setAvatarImages(oldAvatarUrl);
        console.error("PROFILE AVATAR SAVE FAILED:", error, getProfileErrorMessage(error));
        state.showProfileSaveStatus("ذخیره عکس ناموفق بود؛ دوباره تلاش کن", true);
    } finally {
        if (previewObjectUrl)
            URL.revokeObjectURL(previewObjectUrl);
        state.avatarUploadInProgress = false;
        window.dispatchEvent(new Event("profile-account-details-changed"));
        profileCameraButton.disabled = false;
        profileImageInput.disabled = false;
        profileCameraButton.removeAttribute("aria-busy");
        event.target.value = "";
    }
});

document.getElementById("profileNameEditButton").addEventListener("click", () => {
    state.profileNameEditing = true;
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

    if (!state.backendReady || !state.currentProfile || state.profileNameSaveInProgress) {
        state.showDialog("اتصال برقرار نیست", "برای ذخیره نام، ابتدا اتصال دیتابیس را بررسی کن.");
        return;
    }

    const oldName = state.currentProfile.username;
    const profileId = state.currentProfile.id;
    state.profileNameSaveInProgress = true;
    state.currentProfile.username = newName;
    state.userNameElement.textContent = newName;
    state.profileDisplayName.textContent = newName;
    state.profileNameInput.value = newName;
    const saveButton = document.getElementById("profileNameSaveButton");
    saveButton.disabled = true;

    try {
        const { data, error } = await state.gameSupabase
            .from("profiles")
            .update({ username: newName, updated_at: new Date().toISOString() })
            .eq("id", profileId)
            .select("id, username")
            .maybeSingle();

        if (error) throw error;
        if (!data?.id || data.username !== newName)
            throw new Error("تغییر نام در پایگاه داده تأیید نشد.");

        state.currentProfile.username = data.username;
        state.profileNameEditing = false;
        state.profileNameInput.readOnly = true;
        state.profileNameActions.classList.add("hidden");
        document.getElementById("profileNameEditButton").classList.remove("hidden");
        state.showProfileSaveStatus("نام با موفقیت ذخیره شد");
    } catch (error) {
        state.currentProfile.username = oldName;
        state.userNameElement.textContent = oldName;
        state.profileDisplayName.textContent = oldName;
        state.profileNameInput.value = oldName;
        console.error("PROFILE NAME SAVE FAILED:", error);
        state.showDialog("ذخیره نام ناموفق", "نام جدید در سرور ذخیره نشد. اتصال را بررسی کن و دوباره تلاش کن.");
    } finally {
        state.profileNameSaveInProgress = false;
        saveButton.disabled = false;
        window.dispatchEvent(new Event("profile-account-details-changed"));
    }
});

document.getElementById("profileNameCancelButton").addEventListener("click", () => {
    state.profileNameEditing = false;
    state.profileNameInput.value = state.userNameElement.textContent;
    state.profileNameInput.readOnly = true;
    state.profileNameActions.classList.add("hidden");
    document.getElementById("profileNameEditButton").classList.remove("hidden");
});
