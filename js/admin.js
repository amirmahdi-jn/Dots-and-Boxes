const SUPABASE_URL = "https://mwecufpscacfwofnpmtz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2B5yYhOmAOijHl3tYIqPcA_gdh8S4o_";
const ADMIN_USER_ID = "416dafce-4cde-423b-93e6-b296eced6465";
const DEFAULT_AVATAR = "icons/profile.png";
const COIN_ICON = "icons/coin-gold.png";

const content = document.getElementById("adminContent");
const navButtons = [...document.querySelectorAll("[data-admin-section]")];

let supabaseClient = null;
let allUsers = [];
let currentUser = null;
let searchTimer = null;

function faNumber(value) {
    return new Intl.NumberFormat("fa-IR").format(Number(value || 0));
}

function showMessage(message, isError = false) {
    const element = document.createElement("div");
    element.className = `admin-message${isError ? " error" : ""}`;
    element.textContent = message;
    content.replaceChildren(element);
}

function setActiveNavigation(section) {
    navButtons.forEach(button => {
        const active = button.dataset.adminSection === section;
        button.classList.toggle("active", active);
        button.setAttribute("aria-current", active ? "page" : "false");
    });
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

async function callAdmin(action, payload = {}) {
    const { data, error } = await supabaseClient.functions.invoke("admin_users", {
        body: { action, ...payload }
    });

    if (error) {
        let detail = error.message || "درخواست مدیریتی انجام نشد.";

        try {
            const response = error.context;
            if (response && typeof response.json === "function") {
                const body = await response.json();
                detail = body.error || detail;
            }
        } catch (_) {
        }

        throw new Error(detail);
    }

    if (data?.error) throw new Error(data.error);

    return data;
}

function makeUserCard(user) {
    const card = createElement("button", "admin-user-card");
    card.type = "button";
    card.setAttribute("aria-label", `نمایش اطلاعات ${user.username}`);

    const details = createElement("span", "admin-user-details");
    const avatarWrap = createElement("span", "admin-user-avatar-wrap");

    const avatar = document.createElement("img");
    avatar.className = "admin-user-avatar";
    avatar.src = user.avatar_url || DEFAULT_AVATAR;
    avatar.alt = "";
    avatar.loading = "lazy";
    avatar.onerror = () => {
        avatar.onerror = null;
        avatar.src = DEFAULT_AVATAR;
    };

    const presence = createElement(
        "span",
        `admin-presence-dot ${user.is_online ? "online" : "offline"}`
    );

    presence.setAttribute("aria-label", user.is_online ? "آنلاین" : "آفلاین");
    avatarWrap.append(avatar, presence);

    const username = createElement("span", "admin-user-name", user.username);
    details.append(avatarWrap, username);

    const coins = createElement("span", "admin-user-coins");

    const coinImage = document.createElement("img");
    coinImage.src = COIN_ICON;
    coinImage.alt = "سکه";

    const coinCount = createElement("strong", "", faNumber(user.coins));
    coins.append(coinImage, coinCount);

    card.append(details, coins);
    card.addEventListener("click", () => openUserModal(user));

    return card;
}

function renderUserList(users, total, searchValue = "") {
    const panel = createElement("section", "admin-users-panel");
    const heading = createElement("div", "admin-users-heading");
    const headingText = createElement("div", "admin-users-heading-text");

    headingText.append(
        createElement("h2", "", "مدیریت کاربران"),
        createElement("span", "admin-users-count", `${faNumber(total)} کاربر ثبت‌شده`)
    );

    heading.append(headingText);

    const searchWrap = createElement("div", "admin-user-search-wrap");

    const searchInput = document.createElement("input");
    searchInput.className = "admin-user-search";
    searchInput.type = "search";
    searchInput.placeholder = "جستجوی نام کاربری...";
    searchInput.autocomplete = "off";
    searchInput.spellcheck = false;
    searchInput.value = searchValue;
    searchInput.setAttribute("aria-label", "جستجوی دقیق نام کاربری");

    const searchIcon = createElement("span", "admin-search-icon", "⌕");
    searchIcon.setAttribute("aria-hidden", "true");

    const clearButton = createElement("button", "admin-search-clear", "×");
    clearButton.type = "button";
    clearButton.setAttribute("aria-label", "پاک کردن جستجو");
    clearButton.hidden = !searchValue;

    searchWrap.append(searchInput, searchIcon, clearButton);
    heading.append(searchWrap);
    panel.append(heading);

    const list = createElement("div", "admin-users-list");
    list.id = "adminUsersList";

    if (searchValue) {
        if (users.length) {
            list.append(makeUserCard(users[0]));
        } else {
            list.append(createElement("div", "admin-users-empty", "کاربری پیدا نشد."));
        }
    } else if (users.length) {
        users.forEach(user => list.append(makeUserCard(user)));
    } else {
        list.append(createElement("div", "admin-users-empty", "هنوز کاربری ثبت نشده است."));
    }

    panel.append(list);
    content.replaceChildren(panel);

    searchInput.addEventListener("input", () => {
        const value = searchInput.value.trim();
        clearButton.hidden = !value;

        clearTimeout(searchTimer);

        if (!value) {
            loadUsers();
            return;
        }

        list.replaceChildren(
            createElement("div", "admin-users-loading", "در حال جستجو...")
        );

        searchTimer = setTimeout(() => {
            searchUser(value, panel, searchInput);
        }, 250);
    });

    clearButton.addEventListener("click", () => {
        searchInput.value = "";
        clearButton.hidden = true;
        loadUsers();
    });
}

async function searchUser(query, panel, searchInput) {
    try {
        const result = await callAdmin("search", { username: query });

        if (!content.contains(panel) || searchInput.value.trim() !== query) return;

        const list = panel.querySelector("#adminUsersList");

        const users = Array.isArray(result)
            ? result
            : Array.isArray(result?.users)
                ? result.users
                : Array.isArray(result?.data?.users)
                    ? result.data.users
                    : Array.isArray(result?.data)
                        ? result.data
                        : [];

        list.replaceChildren();

        if (users.length) {
            list.append(makeUserCard(users[0]));
        } else {
            list.append(createElement("div", "admin-users-empty", "کاربری پیدا نشد."));
        }
    } catch (error) {
        if (!content.contains(panel)) return;

        const list = panel.querySelector("#adminUsersList");
        list.replaceChildren(
            createElement("div", "admin-users-error", error.message)
        );
    }
}

async function loadUsers() {
    showMessage("در حال بررسی پاسخ سرور...");

    try {
        const result = await callAdmin("list");

        console.log("ADMIN USERS RESPONSE:", result);

        const debug = document.createElement("pre");

        debug.style.cssText = `
            direction: ltr;
            text-align: left;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            padding: 14px;
            margin: 12px;
            background: #111;
            color: #00ff90;
            border-radius: 10px;
            font-size: 12px;
            max-height: 70vh;
            overflow: auto;
        `;

        debug.textContent = JSON.stringify(result, null, 2);

        content.replaceChildren(
            createElement("h3", "", "پاسخ واقعی سرور"),
            debug
        );

    } catch (error) {
        showMessage(error.message || "خطا در دریافت اطلاعات", true);
        console.error("ADMIN USERS LOAD ERROR:", error);
    }
}

function openUserModal(user) {
    const overlay = createElement("div", "admin-user-modal-overlay");
    overlay.setAttribute("role", "presentation");

    const modal = createElement("section", "admin-user-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", `اطلاعات ${user.username}`);

    const close = createElement("button", "admin-user-modal-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "بستن");

    const profile = createElement("div", "admin-user-modal-profile");
    const avatarWrap = createElement("div", "admin-user-modal-avatar-wrap");

    const avatar = document.createElement("img");
    avatar.src = user.avatar_url || DEFAULT_AVATAR;
    avatar.alt = "";

    avatar.onerror = () => {
        avatar.onerror = null;
        avatar.src = DEFAULT_AVATAR;
    };

    const presence = createElement(
        "span",
        `admin-presence-dot ${user.is_online ? "online" : "offline"}`
    );

    avatarWrap.append(avatar, presence);

    profile.append(
        avatarWrap,
        createElement("strong", "admin-user-modal-name", user.username),
        createElement(
            "span",
            `admin-user-online-label ${user.is_online ? "online" : "offline"}`,
            user.is_online ? "آنلاین" : "آفلاین"
        )
    );

    const blankSpace = createElement("div", "admin-user-modal-blank");
    blankSpace.setAttribute("aria-hidden", "true");

    const accountStatus = createElement("div", "admin-account-status");
    const statusLabel = createElement("strong", "", "وضعیت حساب");

    const statusButton = createElement(
        "button",
        `admin-account-toggle ${user.is_active ? "enabled" : "disabled"}`
    );

    statusButton.type = "button";

    statusButton.innerHTML = `
        <span class="admin-account-toggle-knob"></span>
        <span>${user.is_active ? "فعال" : "غیرفعال"}</span>
    `;

    statusButton.addEventListener("click", async () => {
        statusButton.disabled = true;

        try {
            const result = await callAdmin("set_active", {
                user_id: user.id,
                is_active: !user.is_active
            });

            user.is_active = Boolean(result.is_active);

            statusButton.className = `admin-account-toggle ${
                user.is_active ? "enabled" : "disabled"
            }`;

            statusButton.innerHTML = `
                <span class="admin-account-toggle-knob"></span>
                <span>${user.is_active ? "فعال" : "غیرفعال"}</span>
            `;
        } catch (error) {
            alert(error.message || "تغییر وضعیت حساب انجام نشد.");
        } finally {
            statusButton.disabled = false;
        }
    });

    accountStatus.append(statusLabel, statusButton);

    const deleteButton = createElement("button", "admin-user-delete");
    deleteButton.type = "button";

    deleteButton.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="21" height="21"
            viewBox="0 0 24 24" fill="none" stroke="#858585"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true">
            <path d="M10 11v6"/>
            <path d="M14 11v6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
            <path d="M3 6h18"/>
            <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
        </svg>
        <span>حذف کاربر</span>
    `;

    deleteButton.addEventListener("click", async () => {
        if (!confirm(
            `آیا از حذف کامل حساب «${user.username}» و اطلاعات وابسته به آن مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
        )) return;

        deleteButton.disabled = true;

        try {
            await callAdmin("delete", { user_id: user.id });
            overlay.remove();
            await loadUsers();
        } catch (error) {
            alert(error.message || "حذف حساب انجام نشد.");
            deleteButton.disabled = false;
        }
    });

    modal.append(close, profile, blankSpace, accountStatus, deleteButton);
    overlay.append(modal);
    document.body.append(overlay);

    const closeModal = () => overlay.remove();

    close.addEventListener("click", closeModal);

    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeModal();
    });

    const onKeyDown = event => {
        if (event.key === "Escape" && document.body.contains(overlay)) {
            closeModal();
            document.removeEventListener("keydown", onKeyDown);
        }
    };

    document.addEventListener("keydown", onKeyDown);
    close.focus();
}

async function initializeAdmin() {
    if (!window.supabase) {
        showMessage("اتصال به سرویس بازی برقرار نشد.", true);
        return;
    }

    supabaseClient = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY
    );

    try {
        let { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError) throw sessionError;

        if (!sessionData.session) {
            const { error } = await supabaseClient.auth.signInAnonymously();
            if (error) throw error;
        }

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            throw userError || new Error("No user session");
        }

        if (userData.user.id !== ADMIN_USER_ID) {
            showMessage("شما اجازه دسترسی به این صفحه را ندارید.", true);
            return;
        }

        const { data, error } = await supabaseClient.rpc(
            "get_or_create_my_profile_unique"
        );

        if (error) throw error;

        currentUser = Array.isArray(data) ? data[0] : data;

        if (
            !currentUser ||
            currentUser.id !== ADMIN_USER_ID ||
            currentUser.username !== "AmirMahdi"
        ) {
            showMessage("شما اجازه دسترسی به این صفحه را ندارید.", true);
            return;
        }

        navButtons.forEach(button => {
            button.addEventListener("click", () => {
                const section = button.dataset.adminSection;
                setActiveNavigation(section);

                if (section === "users") {
                    loadUsers();
                } else {
                    showMessage("این بخش هنوز آماده نشده است.");
                }
            });
        });

        setActiveNavigation("users");
        await loadUsers();

    } catch (error) {
        showMessage(
            "بررسی دسترسی انجام نشد. لطفاً اتصال خود را بررسی کنید.",
            true
        );

        console.error("ADMIN ACCESS ERROR:", error);
    }
}

initializeAdmin();
