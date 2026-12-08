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

function iconSvg(name) {
    const paths = {
        name: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
        coins: '<circle cx="12" cy="12" r="9"/><path d="M16 8.5c-.7-.7-1.8-1-3-1-1.7 0-3 .8-3 2s1.3 2 3 2 3 .8 3 2-1.3 2-3 2c-1.2 0-2.3-.3-3-1"/><path d="M12 5.5v13"/>',
        photo: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>'
    };
    return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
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
    const presence = createElement("span", `admin-presence-dot ${user.is_online ? "online" : "offline"}`);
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
    searchWrap.append(searchInput, searchIcon);
    heading.append(searchWrap);
    panel.append(heading);

    const list = createElement("div", "admin-users-list");
    list.id = "adminUsersList";

    if (searchValue) {
        if (users.length) list.append(makeUserCard(users[0]));
        else list.append(createElement("div", "admin-users-empty", "کاربری پیدا نشد."));
    } else if (users.length) {
        users.forEach(user => list.append(makeUserCard(user)));
    } else {
        list.append(createElement("div", "admin-users-empty", "هنوز کاربری ثبت نشده است."));
    }

    panel.append(list);
    content.replaceChildren(panel);

    searchInput.addEventListener("input", () => {
        const value = searchInput.value.trim();
        clearTimeout(searchTimer);
        if (!value) {
            loadUsers();
            return;
        }
        list.replaceChildren(createElement("div", "admin-users-loading", "در حال جستجو..."));
        searchTimer = setTimeout(() => searchUser(value, panel, searchInput), 250);
    });
}

async function searchUser(query, panel, searchInput) {
    try {
        const result = await callAdmin("search", { username: query });
        if (!content.contains(panel) || searchInput.value.trim() !== query) return;
        const list = panel.querySelector("#adminUsersList");
        list.replaceChildren();
        const users = Array.isArray(result)
            ? result
            : Array.isArray(result?.users)
                ? result.users
                : Array.isArray(result?.data?.users)
                    ? result.data.users
                    : Array.isArray(result?.data)
                        ? result.data
                        : [];
        if (users.length) list.append(makeUserCard(users[0]));
        else list.append(createElement("div", "admin-users-empty", "کاربری پیدا نشد."));
    } catch (error) {
        if (!content.contains(panel)) return;
        const list = panel.querySelector("#adminUsersList");
        list.replaceChildren(createElement("div", "admin-users-error", error.message));
    }
}

async function loadUsers() {
    showMessage("در حال دریافت فهرست کاربران...");
    try {
        const result = await callAdmin("list");
        const users = Array.isArray(result)
            ? result
            : Array.isArray(result?.users)
                ? result.users
                : Array.isArray(result?.data?.users)
                    ? result.data.users
                    : Array.isArray(result?.data)
                        ? result.data
                        : [];
        allUsers = users;
        const total = result?.total ?? result?.data?.total ?? users.length;
        renderUserList(allUsers, total);
    } catch (error) {
        showMessage(error.message || "دریافت فهرست کاربران انجام نشد.", true);
    }
}

function createOverlay(className = "admin-action-overlay") {
    const overlay = createElement("div", className);
    overlay.setAttribute("role", "presentation");
    return overlay;
}

function createActionModal(title, parentOverlay) {
    const overlay = createOverlay("admin-action-overlay");
    const modal = createElement("section", "admin-action-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    const header = createElement("div", "admin-action-modal-header");
    const heading = createElement("h3", "", title);
    const close = createElement("button", "admin-action-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "بستن");
    header.append(heading, close);
    modal.append(header);
    overlay.append(modal);
    document.body.append(overlay);

    const closeModal = () => {
        overlay.remove();
        document.removeEventListener("keydown", onKeyDown);
    };
    const onKeyDown = event => {
        if (event.key === "Escape" && document.body.contains(overlay)) closeModal();
    };
    close.addEventListener("click", closeModal);
    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeModal();
    });
    document.addEventListener("keydown", onKeyDown);
    if (parentOverlay && !document.body.contains(parentOverlay)) closeModal();
    return { overlay, modal, closeModal };
}

function addFormMessage(modal, message, isError = false) {
    let status = modal.querySelector(".admin-action-message");
    if (!status) {
        status = createElement("div", "admin-action-message");
        modal.append(status);
    }
    status.textContent = message;
    status.classList.toggle("error", isError);
}

function openNameModal(user, parentOverlay) {
    const dialog = createActionModal("تغییر نام کاربر", parentOverlay);
    const form = createElement("form", "admin-action-form");
    const currentLabel = createElement("label", "admin-field-label", "نام فعلی");
    const currentInput = createElement("input", "admin-action-input");
    currentInput.value = user.username;
    currentInput.readOnly = true;
    const newLabel = createElement("label", "admin-field-label", "نام جدید");
    const newInput = createElement("input", "admin-action-input");
    newInput.type = "text";
    newInput.maxLength = 24;
    newInput.autocomplete = "off";
    newInput.placeholder = "نام کاربری جدید را وارد کنید";
    const submit = createElement("button", "admin-action-submit", "ثبت تغییرات");
    submit.type = "submit";
    form.append(currentLabel, currentInput, newLabel, newInput, submit);
    dialog.modal.append(form);
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const username = newInput.value.trim();
        if (username.length < 2) {
            addFormMessage(dialog.modal, "نام کاربری باید حداقل ۲ نویسه باشد.", true);
            return;
        }
        if (username === user.username) {
            addFormMessage(dialog.modal, "نام جدید با نام فعلی یکسان است.", true);
            return;
        }
        submit.disabled = true;
        try {
            await callAdmin("update_name", { user_id: user.id, username });
            user.username = username;
            dialog.closeModal();
            updateUserModalProfile(user, parentOverlay);
            await loadUsers();
        } catch (error) {
            addFormMessage(dialog.modal, error.message || "تغییر نام انجام نشد.", true);
            submit.disabled = false;
        }
    });
    newInput.focus();
}

function openCoinsModal(user, parentOverlay) {
    const dialog = createActionModal("انتقال سکه", parentOverlay);
    const balance = createElement("div", "admin-coin-balance");
    const balanceLabel = createElement("span", "", "موجودی فعلی کاربر");
    const balanceValue = createElement("strong", "", faNumber(user.coins));
    const balanceIcon = document.createElement("img");
    balanceIcon.src = COIN_ICON;
    balanceIcon.alt = "سکه";
    balanceValue.prepend(balanceIcon);
    balance.append(balanceLabel, balanceValue);

    const mode = createElement("div", "admin-coin-modes");
    const addButton = createElement("button", "admin-coin-mode add selected");
    addButton.type = "button";
    addButton.innerHTML = '<span class="admin-coin-mode-icon">+</span><span>افزایش سکه</span>';
    const subtractButton = createElement("button", "admin-coin-mode subtract");
    subtractButton.type = "button";
    subtractButton.innerHTML = '<span class="admin-coin-mode-icon">−</span><span>کاهش سکه</span>';
    mode.append(addButton, subtractButton);

    const form = createElement("form", "admin-action-form admin-coins-form");
    const amountLabel = createElement("label", "admin-field-label", "تعداد سکه");
    const amount = createElement("input", "admin-action-input admin-coin-amount");
    amount.type = "number";
    amount.inputMode = "numeric";
    amount.min = "1";
    amount.max = "1000000000";
    amount.step = "1";
    amount.placeholder = "مقدار سکه را وارد کنید";
    const submit = createElement("button", "admin-action-submit", "ثبت افزایش سکه");
    submit.type = "submit";
    form.append(amountLabel, amount, submit);
    dialog.modal.append(balance, mode, form);

    let operation = "add";
    const setOperation = value => {
        operation = value;
        addButton.classList.toggle("selected", value === "add");
        subtractButton.classList.toggle("selected", value === "subtract");
        submit.textContent = value === "add" ? "ثبت افزایش سکه" : "ثبت کاهش سکه";
    };
    addButton.addEventListener("click", () => setOperation("add"));
    subtractButton.addEventListener("click", () => setOperation("subtract"));
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const value = Number(amount.value);
        if (!Number.isSafeInteger(value) || value < 1 || value > 1000000000) {
            addFormMessage(dialog.modal, "لطفاً تعداد سکه معتبر وارد کنید.", true);
            return;
        }
        if (operation === "subtract" && value > Number(user.coins || 0)) {
            addFormMessage(dialog.modal, "موجودی کاربر برای این کاهش کافی نیست.", true);
            return;
        }
        submit.disabled = true;
        try {
            const result = await callAdmin("update_coins", {
                user_id: user.id,
                operation,
                amount: value
            });
            user.coins = result.coins;
            dialog.closeModal();
            updateUserModalBalance(user, parentOverlay);
            await loadUsers();
        } catch (error) {
            addFormMessage(dialog.modal, error.message || "انتقال سکه انجام نشد.", true);
            submit.disabled = false;
        }
    });
    amount.focus();
}

function openPhotoModal(user, parentOverlay) {
    const dialog = createActionModal("تغییر عکس کاربر", parentOverlay);
    const previewWrap = createElement("div", "admin-photo-preview-wrap");
    const preview = document.createElement("img");
    preview.className = "admin-photo-preview";
    preview.src = user.avatar_url || DEFAULT_AVATAR;
    preview.alt = "پیش‌نمایش عکس انتخاب‌شده";
    preview.onerror = () => {
        preview.onerror = null;
        preview.src = DEFAULT_AVATAR;
    };
    previewWrap.append(preview);
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/png,image/jpeg,image/webp,image/gif";
    fileInput.hidden = true;
    const choose = createElement("button", "admin-photo-choose", "انتخاب عکس از گالری");
    choose.type = "button";
    const save = createElement("button", "admin-action-submit", "ثبت عکس جدید");
    save.type = "button";
    save.disabled = true;
    const note = createElement("p", "admin-photo-note", "حداکثر حجم عکس ۵ مگابایت است.");
    dialog.modal.append(previewWrap, choose, fileInput, note, save);

    let selectedFile = null;
    let previewUrl = null;
    choose.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
            addFormMessage(dialog.modal, "فرمت عکس معتبر نیست یا حجم آن بیشتر از ۵ مگابایت است.", true);
            fileInput.value = "";
            return;
        }
        selectedFile = file;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(file);
        preview.src = previewUrl;
        save.disabled = false;
        addFormMessage(dialog.modal, "عکس انتخاب شد. برای ذخیره، ثبت عکس جدید را بزنید.");
    });
    save.addEventListener("click", async () => {
        if (!selectedFile) return;
        save.disabled = true;
        choose.disabled = true;
        try {
            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(new Error("خواندن عکس انجام نشد."));
                reader.readAsDataURL(selectedFile);
            });
            const result = await callAdmin("update_avatar", {
                user_id: user.id,
                avatar_data_url: dataUrl
            });
            user.avatar_url = result.avatar_url;
            dialog.closeModal();
            updateUserModalProfile(user, parentOverlay);
            await loadUsers();
        } catch (error) {
            addFormMessage(dialog.modal, error.message || "تغییر عکس انجام نشد.", true);
            save.disabled = false;
            choose.disabled = false;
        }
    });
    dialog.closeModal = (() => {
        const original = dialog.closeModal;
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            original();
        };
    })();
}

function openDeleteConfirmation(user, parentOverlay) {
    const dialog = createActionModal("حذف کاربر", parentOverlay);
    const message = createElement("p", "admin-delete-message", `آیا از حذف کامل حساب «${user.username}» و اطلاعات وابسته به آن مطمئن هستید؟ این عملیات قابل بازگشت نیست.`);
    const actions = createElement("div", "admin-delete-actions");
    const cancel = createElement("button", "admin-delete-cancel", "انصراف");
    cancel.type = "button";
    const confirmDelete = createElement("button", "admin-delete-confirm", "حذف کاربر");
    confirmDelete.type = "button";
    actions.append(cancel, confirmDelete);
    dialog.modal.append(message, actions);
    cancel.addEventListener("click", dialog.closeModal);
    confirmDelete.addEventListener("click", async () => {
        confirmDelete.disabled = true;
        try {
            await callAdmin("delete", { user_id: user.id });
            dialog.closeModal();
            parentOverlay.remove();
            await loadUsers();
        } catch (error) {
            addFormMessage(dialog.modal, error.message || "حذف حساب انجام نشد.", true);
            confirmDelete.disabled = false;
        }
    });
}

function updateUserModalProfile(user, overlay) {
    const avatar = overlay.querySelector(".admin-user-modal-avatar-wrap img");
    const name = overlay.querySelector(".admin-user-modal-name");
    if (avatar) avatar.src = user.avatar_url || DEFAULT_AVATAR;
    if (name) name.textContent = user.username;
}

function updateUserModalBalance(user, overlay) {
    const balance = overlay.querySelector(".admin-user-modal-balance strong");
    if (balance) balance.textContent = faNumber(user.coins);
}

function openUserModal(user) {
    const overlay = createOverlay("admin-user-modal-overlay");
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
    const presence = createElement("span", `admin-presence-dot ${user.is_online ? "online" : "offline"}`);
    avatarWrap.append(avatar, presence);
    profile.append(
        avatarWrap,
        createElement("strong", "admin-user-modal-name", user.username),
        createElement("span", `admin-user-online-label ${user.is_online ? "online" : "offline"}`, user.is_online ? "آنلاین" : "آفلاین")
    );

    const balance = createElement("div", "admin-user-modal-balance");
    const coinImage = document.createElement("img");
    coinImage.src = COIN_ICON;
    coinImage.alt = "سکه";
    const coinValue = createElement("strong", "", faNumber(user.coins));
    balance.append(createElement("span", "", "موجودی سکه"), coinImage, coinValue);

    const actions = createElement("div", "admin-user-actions");
    const nameAction = createElement("button", "admin-user-action name");
    nameAction.type = "button";
    nameAction.innerHTML = `${iconSvg("name")}<span>تغییر نام</span>`;
    const coinsAction = createElement("button", "admin-user-action coins");
    coinsAction.type = "button";
    coinsAction.innerHTML = `<img class="admin-user-action-coin-icon" src="${COIN_ICON}" alt=""/><span>انتقال سکه</span>`;
    const photoAction = createElement("button", "admin-user-action photo");
    photoAction.type = "button";
    photoAction.innerHTML = `${iconSvg("photo")}<span>تغییر عکس</span>`;
    actions.append(nameAction, coinsAction, photoAction);

    const deleteButton = createElement("button", "admin-user-delete");
    deleteButton.type = "button";
    deleteButton.innerHTML = `${iconSvg("trash")}<span>حذف کاربر</span>`;

    modal.append(close, profile, balance, actions, deleteButton);
    overlay.append(modal);
    document.body.append(overlay);

    const closeModal = () => {
        overlay.remove();
        document.removeEventListener("keydown", onKeyDown);
    };
    close.addEventListener("click", closeModal);
    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeModal();
    });
    const onKeyDown = event => {
        if (event.key === "Escape" && document.body.contains(overlay)) closeModal();
    };
    document.addEventListener("keydown", onKeyDown);

    nameAction.addEventListener("click", () => openNameModal(user, overlay));
    coinsAction.addEventListener("click", () => openCoinsModal(user, overlay));
    photoAction.addEventListener("click", () => openPhotoModal(user, overlay));
    deleteButton.addEventListener("click", () => openDeleteConfirmation(user, overlay));
    close.focus();
}

async function initializeAdmin() {
    if (!window.supabase) {
        showMessage("اتصال به سرویس بازی برقرار نشد.", true);
        return;
    }

    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

    try {
        let { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
        if (sessionError) throw sessionError;
        if (!sessionData.session) {
            const { error } = await supabaseClient.auth.signInAnonymously();
            if (error) throw error;
        }

        const { data: userData, error: userError } = await supabaseClient.auth.getUser();
        if (userError || !userData.user) throw userError || new Error("No user session");
        if (userData.user.id !== ADMIN_USER_ID) {
            showMessage("شما اجازه دسترسی به این صفحه را ندارید.", true);
            return;
        }

        const { data, error } = await supabaseClient.rpc("get_or_create_my_profile_unique");
        if (error) throw error;
        currentUser = Array.isArray(data) ? data[0] : data;
        if (!currentUser || currentUser.id !== ADMIN_USER_ID || currentUser.username !== "AmirMahdi") {
            showMessage("شما اجازه دسترسی به این صفحه را ندارید.", true);
            return;
        }

        navButtons.forEach(button => {
            button.addEventListener("click", () => {
                const section = button.dataset.adminSection;
                setActiveNavigation(section);
                if (section === "users") loadUsers();
                else showMessage("این بخش هنوز آماده نشده است.");
            });
        });

        setActiveNavigation("users");
        await loadUsers();
    } catch (error) {
        showMessage("بررسی دسترسی انجام نشد. لطفاً اتصال خود را بررسی کنید.", true);
    }
}

initializeAdmin();
