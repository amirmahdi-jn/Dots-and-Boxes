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
    { id: "topPlayersButton", title: "نفرات برتر" },
    { id: "shopButton", title: "فروشگاه" }
];

state.navigation.forEach(item => {
    const button = document.getElementById(item.id);
    button.addEventListener("click", () => {
        if (!state.isAccountRegistered?.() && item.id !== "homeButton") {
            state.showAccountWelcome?.();
            return;
        }
        state.setActiveNav(button);
        if (item.id === "homeButton") {
            state.showHome();
            return;
        }
        if (item.id === "shopButton") {
            state.showShop();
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

document.getElementById("shopBackButton").addEventListener("click", () => {
    state.setActiveNav(document.getElementById("homeButton"));
    state.showHome();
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

        state.currentAuthUser = userData.user;
        state.applyProfile({ ...profileRow, user_id: profileRow.user_id || userData.user.id });
        state.backendReady = true;
        state.authReady = true;
        state.startProfileRefresh();
        state.hideLoading();
        window.dispatchEvent(new Event("game-auth-ready"));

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
