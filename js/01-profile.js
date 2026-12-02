import { state } from "../state.js";

state.userNameElement = document.getElementById("userName");
state.profileOverlay = document.getElementById("profileOverlay");
state.profileNameInput = document.getElementById("profileNameInput");
state.profileNameActions = document.getElementById("profileNameActions");
state.profileDisplayName = document.getElementById("profileDisplayName");
state.profileAvatarImage = document.getElementById("profileAvatarImage");
state.headerAvatarImage = document.getElementById("headerAvatarImage");
state.currentProfile = null;

const profileStyleFixes = document.createElement("style");
profileStyleFixes.textContent = `
.profile-close {
    right: 8px;
    left: auto;
}
.profile-edit-button.hidden {
    display: grid !important;
    visibility: hidden;
}
.profile-camera:disabled {
    opacity: .7;
    cursor: wait;
}
.profile-camera.is-loading svg {
    animation: profile-camera-pulse .8s ease-in-out infinite alternate;
}
@keyframes profile-camera-pulse {
    from { opacity: .35; }
    to { opacity: 1; }
}
`;
document.head.appendChild(profileStyleFixes);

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
    state.wheelCooldownUntil = profile.wheel_cooldown_until
        ? new Date(profile.wheel_cooldown_until).getTime()
        : 0;

    state.updateBalanceDisplays();
    state.updateWheelTimer();
};

state.openProfile = function () {
    if (state.homeScreen.classList.contains("hidden"))
        return;

    state.profileOverlay.classList.remove("hidden");
    state.profileNameInput.value = state.userNameElement.textContent;
    state.profileDisplayName.textContent = state.userNameElement.textContent;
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

    if (file.size > 10 * 1024 * 1024) {
        state.showDialog("حجم تصویر زیاد است", "لطفاً تصویری با حجم کمتر از ۱۰ مگابایت انتخاب کن.");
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
    cameraButton.classList.add("is-loading");

    try {
        const optimizedFile = await new Promise((resolve, reject) => {
            const image = new Image();
            const objectUrl = URL.createObjectURL(file);

            image.onload = () => {
                const maxSide = 640;
                const scale = Math.min(1, maxSide / Math.max(image.width, image.height));

                const canvas = document.createElement("canvas");
                canvas.width = Math.max(1, Math.round(image.width * scale));
                canvas.height = Math.max(1, Math.round(image.height * scale));

                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0, canvas.width, canvas.height);

                URL.revokeObjectURL(objectUrl);

                canvas.toBlob(blob => {
                    if (!blob) {
                        reject(new Error("Image compression failed"));
                        return;
                    }

                    resolve(new File([blob], "avatar.jpg", {
                        type: "image/jpeg"
                    }));
                }, "image/jpeg", 0.82);
            };

            image.onerror = () => {
                URL.revokeObjectURL(objectUrl);
                reject(new Error("Invalid image"));
            };

            image.src = objectUrl;
        });

        const path = `${state.currentProfile.id}/avatar-${Date.now()}.jpg`;

        const { error: uploadError } = await state.gameSupabase
            .storage
            .from("avatars")
            .upload(path, optimizedFile, {
                upsert: true,
                contentType: "image/jpeg",
                cacheControl: "3600"
            });

        if (uploadError)
            throw uploadError;

        const { data } = state.gameSupabase
            .storage
            .from("avatars")
            .getPublicUrl(path);

        const { error: updateError } = await state.gameSupabase
            .from("profiles")
            .update({
                avatar_url: data.publicUrl,
                updated_at: new Date().toISOString()
            })
            .eq("id", state.currentProfile.id);

        if (updateError)
            throw updateError;

        state.currentProfile.avatar_url = data.publicUrl;
        state.profileAvatarImage.src = data.publicUrl;
        state.headerAvatarImage.src = data.publicUrl;

    }
    catch (error) {
        state.showDialog(
            "ذخیره تصویر ناموفق",
            "ذخیره تصویر انجام نشد. مطمئن شو باکت avatars و دسترسی‌های آن در Supabase ساخته شده‌اند."
        );
    }
    finally {
        cameraButton.disabled = false;
        cameraButton.classList.remove("is-loading");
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

    if (!newName || newName.length > 24) {
        state.showDialog("نام نامعتبر", "نام کاربری نمی‌تواند خالی باشد.");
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
