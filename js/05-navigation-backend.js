import { state } from "../state.js";

state.navItems = [...document.querySelectorAll(".nav-item")];
state.setActiveNav = function (activeItem) {
    state.navItems.forEach(item => {
        item.classList.toggle("active-nav", item === activeItem);
        if (item === activeItem) {
            item.setAttribute("aria-current", "page");
        }
        else {
            item.removeAttribute("aria-current");
        }
    });
};

document.getElementById("adminEntryButton").addEventListener("click", () => {
    if (state.currentProfile?.username !== "AmirMahdi")
        return;
    window.location.href = "admin.html";
});

state.navigation = [
    { id: "wheelButton", title: "گردونه" },
    { id: "friendsButton", title: "دوستان" },
    { id: "homeButton", title: "خانه" },
    { id: "topPlayersButton", title: "نفرات برتر" }
];

state.navigation.forEach(item => {
    const button = document.getElementById(item.id);
    button.addEventListener("click", () => {
        state.setActiveNav(button);
        if (item.id === "homeButton") {
            state.showHome();
            return;
        }
        if (item.id === "wheelButton") {
            state.showWheel();
            return;
        }
        if (item.id === "topPlayersButton") {
            state.showLeaderboard();
            return;
        }
        if (item.id === "friendsButton") {
            state.showFriendsSection();
            return;
        }
        state.showSection(item.title);
    });
});


document.getElementById("wheelBackButton").addEventListener("click", () => {
    state.setActiveNav(document.getElementById("homeButton"));
    state.showHome();
});

document.getElementById("friendsBackButton").addEventListener("click", () => {
    state.setActiveNav(document.getElementById("homeButton"));
    state.showHome();
});

state.initializeSupabaseGame = async function () {
    if (!state.gameSupabase) {
        state.hideLoading();
        state.showDialog("تنظیمات دیتابیس", "آدرس پروژه و کلید عمومی Supabase را در فایل supabase-config.js وارد کن.");
        return;
    }

    try {
        let { data: sessionData, error: sessionError } = await state.gameSupabase.auth.getSession();

        if (sessionError)
            throw sessionError;

        if (!sessionData.session) {
            const { error } = await state.gameSupabase.auth.signInAnonymously();

            if (error)
                throw error;
        }

        const { data: userData, error: userError } = await state.gameSupabase.auth.getUser();

        if (userError || !userData.user)
            throw userError || new Error("No user session");

        const { data: profile, error: profileError } = await state.gameSupabase.rpc("get_or_create_my_profile_unique");

        if (profileError)
            throw profileError;

        const profileRow = Array.isArray(profile) ? profile[0] : profile;
        if (!profileRow)
            throw new Error("Profile was not returned by the database");

        state.applyProfile({ ...profileRow, user_id: profileRow.user_id || userData.user.id });
        state.backendReady = true;
        state.startProfileRefresh();
        state.hideLoading();

    } catch (error) {
        state.backendReady = false;
        state.hideLoading();

        console.error("SUPABASE ERROR:", error);

        const errorMessage = error?.message || String(error);
        const errorCode = error?.code ? `\nCode: ${error.code}` : "";
        const errorDetails = error?.details ? `\nDetails: ${error.details}` : "";
        const errorHint = error?.hint ? `\nHint: ${error.hint}` : "";

        state.showDialog(
            "خطا در اتصال",
            `${errorMessage}${errorCode}${errorDetails}${errorHint}`
        );
    }
};


state.profileRefreshBusy = false;
state.profileRefreshInterval = null;
state.refreshCurrentProfile = async function () {
    if (!state.backendReady || !state.gameSupabase || !state.currentProfile?.id || state.profileRefreshBusy)
        return;

    state.profileRefreshBusy = true;
    try {
        const { data, error } = await state.gameSupabase
            .from("profiles")
            .select("*")
            .eq("id", state.currentProfile.id)
            .maybeSingle();
        if (error) throw error;
        if (data) state.applyProfile(data, { silent: true, preserveEditing: true });
    } catch (error) {
        console.warn("BACKGROUND PROFILE REFRESH FAILED:", error);
    } finally {
        state.profileRefreshBusy = false;
    }
};

state.startProfileRefresh = function () {
    if (state.profileRefreshInterval)
        clearInterval(state.profileRefreshInterval);
    state.profileRefreshInterval = setInterval(() => {
        if (!document.hidden) state.refreshCurrentProfile();
    }, 5000);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) state.refreshCurrentProfile();
    });
};

state.initializeSupabaseGame();

document.getElementById("headerWheelButton")?.addEventListener("click", () => {
    state.setActiveNav(document.getElementById("wheelButton"));
    state.showWheel();
});
document.getElementById("gameInfoButton")?.addEventListener("click", () => {
    state.showDialog("اطلاعات بازی", "ابعاد صفحه را انتخاب کن و برای شروع بازی روی دکمه شروع بزن.");
});
document.getElementById("gameSettingsButton")?.addEventListener("click", () => {
    state.showDialog("تنظیمات", "در حال حاضر تنظیمات قابل تغییری برای بازی تعریف نشده است.");
});
document.getElementById("profilePasswordInfoButton")?.addEventListener("click", () => {
    state.showDialog("رمز عبور", "حساب فعلی با ورود ناشناس ساخته شده است؛ رمز عبور قابل نمایش یا بازیابی در این بخش وجود ندارد.");
});
