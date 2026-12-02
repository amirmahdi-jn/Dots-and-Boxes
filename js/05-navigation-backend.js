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
state.initializeSupabaseGame = async function () {
    if (!state.gameSupabase) {
        state.showDialog("تنظیمات دیتابیس", "آدرس پروژه و کلید عمومی Supabase را در فایل supabase-config.js وارد کن.");
        return;
    }
    try {
        let { data: sessionData, error: sessionError } = await state.gameSupabase.auth.getSession();
        if (sessionError)
            throw sessionError;
        if (!sessionData.session) {
            const { data, error } = await state.gameSupabase.auth.signInAnonymously();
            if (error)
                throw error;
            sessionData = { session: data.session };
        }
        if (!sessionData.session) {
            const { data, error } = await state.gameSupabase.auth.getSession();
            if (error || !data.session)
                throw error || new Error("No user session");
            sessionData = data;
        }
        const { data: userData, error: userError } = await state.gameSupabase.auth.getUser();
        if (userError || !userData.user)
            throw userError || new Error("No user session");
        const { data: profile, error: profileError } = await state.gameSupabase.rpc("get_or_create_my_profile", { p_username: state.createUserName() });
        if (profileError)
            throw profileError;
        state.applyProfile(profile);
        state.backendReady = true;
        state.authBlocked = false;
        state.authFailureShown = false;
        state.gameSupabase.auth.onAuthStateChange((event, session) => {
            if (event === "SIGNED_OUT" || (event === "TOKEN_REFRESHED" && !session)) {
                state.authBlocked = true;
                state.backendReady = false;
                state.stopDotsTimer?.();
                state.stopMatchPolling?.();
            }
            if (event === "TOKEN_REFRESHED" && session) {
                state.authBlocked = false;
                state.authFailureShown = false;
            }
        });
    }
    catch (error) {
        state.backendReady = false;
        state.authBlocked = true;
        state.showDialog("خطا در اتصال", "ورود به Supabase انجام نشد. ورود ناشناس و کلید عمومی پروژه را بررسی کن.");
    }
};

state.initializeSupabaseGame();
