const SUPABASE_URL = "https://mwecufpscacfwofnpmtz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2B5yYhOmAOijHl3tYIqPcA_gdh8S4o_";
const ADMIN_USER_ID = "416dafce-4cde-423b-93e6-b296eced6465";
const ADMIN_VIRTUAL_ID = "0fe9035b-8cfb-47ad-8af5-8ae2ed106120";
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
        name: '<path d="M2 21a8 8 0 0 1 10.821-7.487"/><path d="M21.378 16.626a1 1 0 0 0-3.004-3.004l-4.01 4.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"/><circle cx="10" cy="8" r="5"/>',
        coins: '<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/>',
        photo: '<path d="M17.925 20.056a6 6 0 0 0-11.851.001"/><circle cx="12" cy="11" r="4"/><circle cx="12" cy="12" r="10"/>',
        players: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        private: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/><path d="M12 11h.01"/><path d="M16 11h.01"/><path d="M8 11h.01"/>',
        adminChat: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z"/><path d="m9 12 2 2 4-4"/>',
        userChat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
        trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/>',
        expand: '<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="M9 21H3v-6"/><path d="m3 21 7-7"/><path d="M21 15v6h-6"/><path d="m21 21-7-7"/><path d="M3 9V3h6"/><path d="m3 3 7 7"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>'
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
        createElement("h2", "", "تعداد کل کاربران :"),
        createElement("span", "admin-users-count", `${faNumber(total)} کاربر ثبت شده`)
    );
    heading.append(headingText);

    const searchWrap = createElement("div", "admin-user-search-wrap");
    const searchInput = document.createElement("input");
    searchInput.className = "admin-user-search";
    searchInput.type = "search";
    searchInput.placeholder = "جستجوی کاربر...";
    searchInput.autocomplete = "off";
    searchInput.spellcheck = false;
    searchInput.value = searchValue;
    searchInput.setAttribute("aria-label", "جستجوی دقیق نام کاربری");
    const searchIcon = createElement("span", "admin-search-icon", "⌕");
    searchIcon.setAttribute("aria-hidden", "true");
    const clearSearch = createElement("button", "admin-search-clear", "×");
    clearSearch.type = "button";
    clearSearch.setAttribute("aria-label", "پاک کردن جستجو");
    clearSearch.hidden = !searchValue;
    clearSearch.addEventListener("mousedown", event => event.preventDefault());
    clearSearch.addEventListener("click", () => {
        clearTimeout(searchTimer);
        searchInput.value = "";
        clearSearch.hidden = true;
        const currentList = panel.querySelector("#adminUsersList");
        currentList.replaceChildren();
        if (allUsers.length) allUsers.forEach(user => currentList.append(makeUserCard(user)));
        else currentList.append(createElement("div", "admin-users-empty", "هنوز کاربری ثبت نشده است."));
        searchInput.focus({ preventScroll: true });
    });
    searchWrap.append(searchInput, searchIcon, clearSearch);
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
        clearSearch.hidden = !value;
        clearTimeout(searchTimer);
        if (!value) {
            list.replaceChildren();
            if (allUsers.length) allUsers.forEach(user => list.append(makeUserCard(user)));
            else list.append(createElement("div", "admin-users-empty", "هنوز کاربری ثبت نشده است."));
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
    newInput.placeholder = "نام کاربری جدید را وارد کنید.";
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
    amount.placeholder = "مقدار سکه را وارد کنید.";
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
    preview.alt = "";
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
    const note = createElement("p", "admin-photo-note", "عکس را انتخاب کنید؛ تصویر قبل از ثبت آماده و فشرده می‌شود. حداکثر حجم فایل ۱۰ مگابایت است.");
    dialog.modal.append(previewWrap, choose, fileInput, note, save);

    let selectedDataUrl = null;
    let previewUrl = null;
    let selectionVersion = 0;

    choose.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", async () => {
        const file = fileInput.files?.[0];
        if (!file) return;

        const version = ++selectionVersion;
        selectedDataUrl = null;
        save.disabled = true;
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
            addFormMessage(dialog.modal, "فرمت عکس معتبر نیست یا حجم فایل بیشتر از ۱۰ مگابایت است.", true);
            fileInput.value = "";
            return;
        }

        choose.disabled = true;
        note.textContent = "در حال آماده‌سازی و بررسی تصویر...";

        try {
            const bitmap = await createImageBitmap(file);
            if (version !== selectionVersion) {
                bitmap.close?.();
                return;
            }

            const maxSide = 640;
            const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
            const width = Math.max(1, Math.round(bitmap.width * scale));
            const height = Math.max(1, Math.round(bitmap.height * scale));
            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext("2d", { alpha: false });
            if (!context) throw new Error("آماده‌سازی تصویر در این مرورگر انجام نشد.");
            context.fillStyle = "#ffffff";
            context.fillRect(0, 0, width, height);
            context.drawImage(bitmap, 0, 0, width, height);
            bitmap.close?.();

            const compressedBlob = await new Promise((resolve, reject) => {
                canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("تبدیل تصویر انجام نشد.")), "image/jpeg", 0.86);
            });
            if (version !== selectionVersion) return;

            const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("خواندن عکس انجام نشد."));
                reader.onerror = () => reject(new Error("خواندن عکس انجام نشد. لطفاً تصویر دیگری انتخاب کنید."));
                reader.readAsDataURL(compressedBlob);
            });
            if (version !== selectionVersion) return;

            const nextPreviewUrl = URL.createObjectURL(compressedBlob);
            await new Promise((resolve, reject) => {
                const testImage = new Image();
                testImage.onload = resolve;
                testImage.onerror = () => reject(new Error("پیش‌نمایش تصویر بارگذاری نشد. لطفاً تصویر دیگری انتخاب کنید."));
                testImage.src = nextPreviewUrl;
            }).catch(error => {
                URL.revokeObjectURL(nextPreviewUrl);
                throw error;
            });

            if (version !== selectionVersion) {
                URL.revokeObjectURL(nextPreviewUrl);
                return;
            }
            previewUrl = nextPreviewUrl;
            preview.src = previewUrl;
            selectedDataUrl = dataUrl;
            save.disabled = false;
            note.textContent = "پیش‌نمایش آماده است. برای ذخیره دائمی، «ثبت عکس جدید» را بزنید.";
            addFormMessage(dialog.modal, "عکس با موفقیت آماده شد و هنوز ذخیره نشده است.");
        } catch (error) {
            selectedDataUrl = null;
            save.disabled = true;
            note.textContent = "بارگذاری پیش‌نمایش ناموفق بود. لطفاً عکس دیگری انتخاب کنید.";
            addFormMessage(dialog.modal, error.message || "خواندن عکس انجام نشد.", true);
        } finally {
            if (version === selectionVersion) choose.disabled = false;
        }
    });

    save.addEventListener("click", async () => {
        if (!selectedDataUrl) return;
        save.disabled = true;
        choose.disabled = true;
        note.textContent = "در حال ثبت عکس در حساب کاربر...";
        try {
            const result = await callAdmin("update_avatar", {
                user_id: user.id,
                avatar_data_url: selectedDataUrl
            });
            if (!result?.avatar_url) throw new Error("سرور آدرس عکس ذخیره‌شده را برنگرداند. عکس ثبت‌شده تأیید نشد.");
            user.avatar_url = result.avatar_url;
            dialog.closeModal();
            updateUserModalProfile(user, parentOverlay);
            await loadUsers();
        } catch (error) {
            addFormMessage(dialog.modal, error.message || "تغییر عکس در سرور ثبت نشد.", true);
            note.textContent = "عکس هنوز ذخیره نشده است. پس از رفع خطا دوباره ثبت را بزنید.";
            save.disabled = false;
            choose.disabled = false;
        }
    });

    dialog.closeModal = (() => {
        const original = dialog.closeModal;
        return () => {
            selectionVersion++;
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            original();
        };
    })();
}

function openDeleteConfirmation(user, parentOverlay) {
    const dialog = createActionModal("حذف کاربر", parentOverlay);
    const message = createElement("p", "admin-delete-message", `آیا از حذف کامل حساب «${user.username}» و اطلاعات وابسته به آن مطمئن هستید؟ این عملیات قابل بازگشت نیست.`);
    const actions = createElement("div", "admin-delete-actions");
    const cancel = createElement("button", "admin-delete-cancel", "خیر");
    cancel.type = "button";
    const confirmDelete = createElement("button", "admin-delete-confirm", "بله");
    confirmDelete.type = "button";
    actions.append(confirmDelete, cancel);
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
    const avatarWrap = createElement("button", "admin-user-modal-avatar-wrap");
    avatarWrap.type = "button";
    avatarWrap.setAttribute("aria-label", `بزرگ‌نمایی عکس پروفایل ${user.username}`);
    const avatar = document.createElement("img");
    avatar.src = user.avatar_url || DEFAULT_AVATAR;
    avatar.alt = `عکس پروفایل ${user.username}`;
    avatar.onerror = () => {
        avatar.onerror = null;
        avatar.src = DEFAULT_AVATAR;
    };
    const presence = createElement("span", `admin-presence-dot ${user.is_online ? "online" : "offline"}`);
    const expandHint = createElement("span", "admin-avatar-expand-hint");
    expandHint.innerHTML = iconSvg("expand");
    avatarWrap.append(avatar, presence, expandHint);
    profile.append(
        avatarWrap,
        createElement("strong", "admin-user-modal-name", user.username)
    );

    const actions = createElement("div", "admin-user-actions");
    const nameAction = createElement("button", "admin-user-action name");
    nameAction.type = "button";
    nameAction.innerHTML = `${iconSvg("name")}<span>تغییر نام</span>`;
    const coinsAction = createElement("button", "admin-user-action coins");
    coinsAction.type = "button";
    coinsAction.innerHTML = `${iconSvg("coins")}<span>انتقال سکه</span>`;
    const photoAction = createElement("button", "admin-user-action photo");
    photoAction.type = "button";
    photoAction.innerHTML = `${iconSvg("photo")}<span>تغییر عکس</span>`;
    actions.append(photoAction, coinsAction, nameAction);

    const deleteButton = createElement("button", "admin-user-delete");
    deleteButton.type = "button";
    deleteButton.innerHTML = `${iconSvg("trash")}<span>حذف کاربر</span>`;

    modal.append(close, profile, actions, deleteButton);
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
    avatarWrap.addEventListener("click", () => openAvatarViewer(user));
    close.focus();
}


function openAvatarViewer(user) {
    const imageUrl = user.avatar_url || DEFAULT_AVATAR;
    const overlay = createOverlay("admin-avatar-viewer-overlay");
    const viewer = createElement("section", "admin-avatar-viewer");
    viewer.setAttribute("role", "dialog");
    viewer.setAttribute("aria-modal", "true");
    viewer.setAttribute("aria-label", `عکس کامل پروفایل ${user.username}`);

    const close = createElement("button", "admin-avatar-viewer-close");
    close.type = "button";
    close.setAttribute("aria-label", "بستن عکس");
    close.textContent = "×";

    const imageFrame = createElement("div", "admin-avatar-viewer-frame");
    const image = document.createElement("img");
    image.src = imageUrl;
    image.alt = `عکس پروفایل ${user.username}`;
    image.onerror = () => {
        image.onerror = null;
        image.src = DEFAULT_AVATAR;
    };
    imageFrame.append(image);

    const download = createElement("button", "admin-avatar-download");
    download.type = "button";
    download.innerHTML = `${iconSvg("download")}<span>دانلود عکس</span>`;
    viewer.append(close, imageFrame, download);
    overlay.append(viewer);
    document.body.append(overlay);

    const closeViewer = () => {
        overlay.remove();
        document.removeEventListener("keydown", onKeyDown);
    };
    const onKeyDown = event => {
        if (event.key === "Escape" && document.body.contains(overlay)) closeViewer();
    };
    close.addEventListener("click", closeViewer);
    overlay.addEventListener("click", event => {
        if (event.target === overlay) closeViewer();
    });
    document.addEventListener("keydown", onKeyDown);

    download.addEventListener("click", async () => {
        if (download.disabled) return;
        download.disabled = true;
        download.innerHTML = `${iconSvg("download")}<span>در حال آماده‌سازی...</span>`;
        try {
            const response = await fetch(imageUrl, { mode: "cors", credentials: "same-origin" });
            if (!response.ok) throw new Error("دریافت عکس انجام نشد.");
            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");
            const extension = (blob.type.split("/")[1] || "jpg").replace("jpeg", "jpg").replace(/[^a-z0-9]/gi, "");
            const safeName = String(user.username || "user").replace(/[^\p{L}\p{N}_-]/gu, "_");
            link.href = objectUrl;
            link.download = `${safeName}-profile.${extension || "jpg"}`;
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
            download.innerHTML = `${iconSvg("download")}<span>دانلود شد.</span>`;
        } catch (error) {
            download.innerHTML = `${iconSvg("download")}<span>باز کردن عکس برای ذخیره</span>`;
            const link = document.createElement("a");
            link.href = imageUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.click();
        } finally {
            download.disabled = false;
        }
    });
    close.focus();
}

let activeReportType = "players";
let reportCounts = { players: 0, private: 0 };
let reportRows = [];

function formatReportDate(value) {
    if (!value) return "";
    return new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit"
    }).format(new Date(value));
}

function reportSectionButton(type, title, iconName, count) {
    const button = createElement("button", `admin-report-tab ${type}${activeReportType === type ? " active" : ""}`);
    button.type = "button";
    button.innerHTML = `${iconSvg(iconName)}<span class="admin-report-tab-title">${title}</span><strong><span class="admin-report-tab-count">${faNumber(count)}</span><span class="admin-report-tab-count-label"> گزارش</span></strong>`;
    button.addEventListener("click", () => {
        activeReportType = type;
        renderReports();
    });
    return button;
}

function renderReports() {
    const panel = createElement("section", "admin-reports-panel");
    const tabs = createElement("div", "admin-report-tabs");
    tabs.append(
        reportSectionButton("players", "گفتگوی بازیکنان", "players", reportCounts.players),
        reportSectionButton("private", "چت خصوصی", "private", reportCounts.private)
    );
    panel.append(tabs);

    const list = createElement("div", "admin-report-list");
    const filtered = reportRows.filter(report => report.chat_type === activeReportType);
    if (!filtered.length) {
        list.append(createElement("div", "admin-report-empty", "گزارشی برای بررسی وجود ندارد."));
    } else {
        filtered.forEach(report => {
            const card = createElement("article", "admin-report-card");
            const status = createElement("span", "admin-report-status", "در انتظار بررسی");
            const type = createElement("div", "admin-report-type");
            type.append(
                createElement("strong", "", "نوع گزارش:"),
                createElement("span", "", report.report_type || "سایر...")
            );
            const reporter = createElement("div", "admin-report-person");
            reporter.append(createElement("strong", "", "گزارش‌دهنده:"), createElement("span", "", report.reporter?.username || "کاربر نامشخص"));
            const reported = createElement("div", "admin-report-person");
            reported.append(createElement("strong", "", "گزارش‌شده:"), createElement("span", "", report.reported?.username || "کاربر نامشخص"));
            const descriptionTitle = createElement("strong", "admin-report-description-title", "توضیحات:");
            const description = createElement("p", "admin-report-description", report.description || "توضیحی ثبت نشده است.");
            const date = createElement("time", "admin-report-date", formatReportDate(report.created_at));
            const actions = createElement("div", "admin-report-actions");
            const view = createElement("button", "admin-report-view", "مشاهده");
            view.type = "button";
            view.addEventListener("click", () => openReportChat(report));
            const review = createElement("button", "admin-report-review", "بررسی");
            review.type = "button";
            review.addEventListener("click", () => markReportReviewed(report, review));
            actions.append(view, review);
            card.append(status, type, reporter, reported, descriptionTitle, description, date, actions);
            list.append(card);
        });
    }
    panel.append(list);
    content.replaceChildren(panel);
}

async function loadReports() {
    showMessage("در حال دریافت گزارش‌ها...");
    try {
        const result = await callAdmin("reports_list");
        reportCounts = result?.counts || { players: 0, private: 0 };
        reportRows = Array.isArray(result?.reports) ? result.reports : [];
        activeReportType = "players";
        renderReports();
    } catch (error) {
        showMessage(error.message || "دریافت گزارش‌ها انجام نشد.", true);
    }
}

async function markReportReviewed(report, button) {
    button.disabled = true;
    try {
        await callAdmin("report_mark_reviewed", { report_id: report.id });
        reportRows = reportRows.filter(item => item.id !== report.id);
        reportCounts[report.chat_type] = Math.max(0, Number(reportCounts[report.chat_type] || 0) - 1);
        renderReports();
    } catch (error) {
        button.disabled = false;
        showMessage(error.message || "ثبت وضعیت بررسی انجام نشد.", true);
    }
}

function openReportChat(report) {
    const overlay = createOverlay("admin-report-chat-overlay");
    const modal = createElement("section", "admin-report-chat-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    const header = createElement("header", "admin-report-chat-header");
    const close = createElement("button", "admin-report-chat-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "بستن");
    const title = createElement("h3", "", "مکالمه بازیکنان");
    const headerSpace = createElement("span", "admin-report-chat-header-space");
    header.append(close, title, headerSpace);
    const messages = createElement("div", "admin-report-chat-messages");
    messages.append(createElement("div", "admin-report-chat-loading", "در حال دریافت مکالمه..."));
    modal.append(header, messages);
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

    callAdmin("report_chat", { report_id: report.id }).then(result => {
        if (!messages.isConnected) return;
        messages.replaceChildren();
        const rows = Array.isArray(result?.messages) ? result.messages : [];
        if (!rows.length) {
            messages.append(createElement("div", "admin-report-chat-empty", "پیامی برای نمایش پیدا نشد."));
            return;
        }
        rows.forEach(message => {
            const mine = String(message.sender_id) === String(report.reporter_id);
            const row = createElement("div", `admin-report-chat-row ${mine ? "reporter" : "reported"}`);
            const bubbleWrap = createElement("div", "admin-report-chat-bubble-wrap");
            bubbleWrap.append(createElement("strong", "admin-report-chat-sender", message.sender_name || "کاربر"));
            const bubble = createElement("div", "admin-report-chat-bubble");
            if (message.deleted_at) {
                bubble.textContent = "این پیام حذف شده است.";
            } else if (message.message_type === "image" && message.media_url) {
                const image = document.createElement("img");
                image.src = message.media_url;
                image.alt = "تصویر پیام";
                image.loading = "lazy";
                bubble.append(image);
            } else if (message.message_type === "audio" && message.media_url) {
                const audio = document.createElement("audio");
                audio.controls = true;
                audio.src = message.media_url;
                bubble.append(audio);
            } else {
                bubble.textContent = message.body || (message.message_type === "image" ? "تصویر" : message.message_type === "audio" ? "پیام صوتی" : "");
            }
            const time = createElement("time", "admin-report-chat-time", formatReportDate(message.created_at));
            bubbleWrap.append(bubble, time);
            row.append(bubbleWrap);
            messages.append(row);
        });
        messages.scrollTop = messages.scrollHeight;
    }).catch(error => {
        if (!messages.isConnected) return;
        messages.replaceChildren(createElement("div", "admin-report-chat-error", error.message || "دریافت مکالمه انجام نشد."));
    });
}

let activeMessageTab = "admin";
let adminConversations = [];
let activeAdminConversation = null;
let adminConversationRefresh = null;

function messageSectionButton(type, title, iconName) {
    const button = createElement("button", `admin-message-tab ${type}${activeMessageTab === type ? " active" : ""}`);
    button.type = "button";
    button.innerHTML = `${iconSvg(iconName)}<span>${title}</span>`;
    button.addEventListener("click", () => {
        activeMessageTab = type;
        renderMessagesSection();
    });
    return button;
}

function renderMessagesSection() {
    const panel = createElement("section", "admin-messages-panel");
    const tabs = createElement("div", "admin-message-tabs");
    tabs.append(
        messageSectionButton("admin", "چت ادمین", "adminChat"),
        messageSectionButton("users", "چت کاربران", "userChat")
    );
    panel.append(tabs);

    if (activeMessageTab === "users") {
        const searchWrap = createElement("div", "admin-message-search-wrap");
        const searchInput = document.createElement("input");
        searchInput.className = "admin-message-search";
        searchInput.type = "search";
        searchInput.placeholder = "جستجوی نام کاربری برای مشاهده گفتگو ها...";
        searchInput.autocomplete = "off";
        const searchResults = createElement("div", "admin-message-search-results");
        searchResults.hidden = true;
        searchWrap.append(searchInput, searchResults);
        panel.append(searchWrap);

        const list = createElement("div", "admin-user-conversation-list");
        list.append(createElement("div", "admin-message-empty", "در حال دریافت آرشیو گفتگوها..."));
        panel.append(list);

        const sortConversationsNewestFirst = conversations => [...conversations].sort((a, b) => {
            const aTime = new Date(a.last_message_at || a.first_message_at || 0).getTime();
            const bTime = new Date(b.last_message_at || b.first_message_at || 0).getTime();
            return (bTime - aTime) || String(a.user_one_id || "").localeCompare(String(b.user_one_id || ""));
        });

        const createConversationRow = conversation => {
            const row = createElement("button", "admin-user-conversation-row");
            row.type = "button";

            const starter = createElement("span", "admin-user-conversation-person starter");
            const starterAvatar = document.createElement("img");
            starterAvatar.src = conversation.starter_avatar_url || DEFAULT_AVATAR;
            starterAvatar.alt = "";
            starterAvatar.loading = "lazy";
            starterAvatar.onerror = () => { starterAvatar.onerror = null; starterAvatar.src = DEFAULT_AVATAR; };
            const starterName = createElement("strong", "", conversation.starter_username || "کاربر حذف‌شده");
            starter.append(starterAvatar, starterName);

            const separator = createElement("span", "admin-user-conversation-separator", "|");

            const responder = createElement("span", "admin-user-conversation-person responder");
            const responderAvatar = document.createElement("img");
            responderAvatar.src = conversation.responder_avatar_url || DEFAULT_AVATAR;
            responderAvatar.alt = "";
            responderAvatar.loading = "lazy";
            responderAvatar.onerror = () => { responderAvatar.onerror = null; responderAvatar.src = DEFAULT_AVATAR; };
            const responderName = createElement("strong", "", conversation.responder_username || "کاربر حذف‌شده");
            responder.append(responderAvatar, responderName);

            row.append(starter, separator, responder);
            row.addEventListener("click", () => openUserConversation(conversation));
            return row;
        };

        const renderConversationRows = (target, conversations, emptyText) => {
            target.replaceChildren();
            if (!conversations.length) {
                target.append(createElement("div", "admin-message-empty", emptyText));
                return;
            }
            sortConversationsNewestFirst(conversations).forEach(conversation => target.append(createConversationRow(conversation)));
        };

        callAdmin("user_conversations_list", { username: "%%" }).then(result => {
            if (!panel.isConnected) return;
            const conversations = Array.isArray(result?.conversations) ? result.conversations : [];
            renderConversationRows(list, conversations, "گفتگویی برای نمایش وجود ندارد.");
        }).catch(error => {
            if (panel.isConnected) renderConversationRows(list, [], error.message || "دریافت آرشیو گفتگوها انجام نشد.");
        });

        let searchTimer;
        searchInput.addEventListener("input", () => {
            clearTimeout(searchTimer);
            const query = searchInput.value.trim();
            searchResults.replaceChildren();
            list.hidden = query.length >= 2;
            searchResults.hidden = query.length < 2;
            if (query.length < 2) return;

            searchResults.append(createElement("div", "admin-message-search-status", "در حال جستجوی گفتگوها..."));
            searchTimer = setTimeout(async () => {
                try {
                    const result = await callAdmin("user_conversations_list", { username: query });
                    if (!panel.isConnected || searchInput.value.trim() !== query) return;
                    const conversations = Array.isArray(result?.conversations) ? result.conversations : [];
                    renderConversationRows(searchResults, conversations, "گفتگویی برای این نام کاربری پیدا نشد.");
                } catch (error) {
                    if (panel.isConnected) searchResults.replaceChildren(createElement("div", "admin-message-search-status error", error.message || "جستجوی گفتگوها انجام نشد."));
                }
            }, 300);
        });
    } else {
        const searchWrap = createElement("div", "admin-message-search-wrap");
        const searchInput = document.createElement("input");
        searchInput.className = "admin-message-search";
        searchInput.type = "search";
        searchInput.placeholder = "جستجوی نام کاربری برای شروع گفتگو...";
        searchInput.autocomplete = "off";
        const searchResults = createElement("div", "admin-message-search-results");
        searchWrap.append(searchInput, searchResults);
        panel.append(searchWrap);
        const list = createElement("div", "admin-message-list");
        const renderConversations = () => {
            list.replaceChildren();
            if (!adminConversations.length) {
                list.append(createElement("div", "admin-message-empty", "گفتگویی وجود ندارد؛ برای شروع گفتگو نام کاربر را جستجو کنید."));
                return;
            }
            adminConversations.forEach(conversation => {
                const row = createElement("button", "admin-message-conversation");
                row.type = "button";
                const avatar = document.createElement("img");
                avatar.className = "admin-message-avatar";
                avatar.src = conversation.avatar_url || DEFAULT_AVATAR;
                avatar.alt = "";
                avatar.onerror = () => { avatar.onerror = null; avatar.src = DEFAULT_AVATAR; };
                const details = createElement("span", "admin-message-details");
                details.append(createElement("strong", "admin-message-username", conversation.username || "کاربر"));
                details.append(createElement("span", "admin-message-preview", conversation.last_message || "هنوز پیامی ارسال نشده است"));
                const meta = createElement("span", "admin-message-meta");
                meta.append(createElement("time", "admin-message-date", conversation.last_message_at ? formatReportDate(conversation.last_message_at) : ""));
                const unread = Number(conversation.unread_count || 0);
                if (unread > 0) {
                    const badge = createElement("span", "admin-message-unread");
                    badge.append(createElement("strong", "", faNumber(unread)), createElement("span", "", "پیام جدید"));
                    meta.append(badge);
                }
                row.append(avatar, details, meta);
                row.addEventListener("click", () => openAdminConversation(conversation));
                list.append(row);
            });
        };
        renderConversations();
        let userSearchTimer;
        searchInput.addEventListener("input", () => {
            clearTimeout(userSearchTimer);
            const query = searchInput.value.trim();
            searchResults.replaceChildren();
            list.hidden = query.length >= 2;
            if (query.length < 2) return;
            searchResults.append(createElement("div", "admin-message-search-status", "در حال جستجو..."));
            userSearchTimer = setTimeout(async () => {
                try {
                    const result = await callAdmin("admin_chat_search", { username: query });
                    if (!panel.isConnected || searchInput.value.trim() !== query) return;
                    const users = Array.isArray(result?.users) ? result.users : [];
                    searchResults.replaceChildren();
                    if (!users.length) {
                        searchResults.append(createElement("div", "admin-message-search-status", "کاربری پیدا نشد."));
                        return;
                    }
                    users.forEach(user => {
                        const item = createElement("button", "admin-message-search-user");
                        item.type = "button";
                        const photo = document.createElement("img");
                        photo.src = user.avatar_url || DEFAULT_AVATAR;
                        photo.alt = "";
                        const name = createElement("span", "", user.username || "کاربر");
                        item.append(photo, name);
                        item.addEventListener("click", () => openAdminConversation({ ...user, user_id: user.user_id || user.id, username: user.username, avatar_url: user.avatar_url }));
                        searchResults.append(item);
                    });
                } catch (error) {
                    if (panel.isConnected) searchResults.replaceChildren(createElement("div", "admin-message-search-status error", error.message || "جستجو انجام نشد."));
                }
            }, 300);
        });
        panel.append(list);
    }
    content.replaceChildren(panel);
}

function appendUserConversationMessage(messages, message, conversation) {
    const mine = String(message.sender_id) === String(conversation.user_one_id);
    const row = createElement("div", `admin-direct-message-row ${mine ? "mine" : "theirs"}`);
    const bubble = createElement("div", "admin-direct-message-bubble");
    const sender = createElement("strong", "admin-user-chat-sender", message.sender_username || "کاربر حذف‌شده");
    bubble.append(sender);

    if (message.event_type && message.event_type !== "message") {
        bubble.append(createElement("div", "admin-user-chat-event", message.event_label || "نسخه قبلی یا رویداد پیام"));
    }

    const messageType = message.message_type || "text";
    const typeLabel = messageType === "image" ? "تصویر" : messageType === "audio" ? "پیام صوتی" : "پیام متنی";
    bubble.append(createElement("small", "admin-user-chat-type", typeLabel));
    if (message.deleted_at && message.event_type === "message") {
        bubble.append(createElement("div", "admin-user-chat-body", "این پیام حذف شده است."));
    } else if (messageType === "image" && message.media_url) {
        const image = document.createElement("img");
        image.src = message.media_url;
        image.alt = "تصویر پیام";
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("click", () => window.open(message.media_url, "_blank", "noopener"));
        bubble.append(image, createAdminMediaSaveLink(message.media_url, `user-chat-image-${message.id || "file"}`, "ذخیره عکس"));
    } else if (messageType === "audio" && message.media_url) {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "metadata";
        audio.src = message.media_url;
        bubble.append(audio, createAdminMediaSaveLink(message.media_url, `user-chat-audio-${message.id || "file"}`, "ذخیره ویس"));
    } else if (messageType === "image" || messageType === "audio") {
        bubble.append(createElement("div", "admin-user-chat-body", message.body || (messageType === "image" ? "تصویر" : "پیام صوتی")));
    } else {
        bubble.append(createElement("div", "admin-user-chat-body", message.body || ""));
    }

    if (message.reply_to_id) {
        bubble.append(createElement("small", "admin-user-chat-event", `پاسخ به پیام شماره ${message.reply_to_id}`));
    }
    if (message.edited_at && message.event_type === "message") {
        bubble.append(createElement("small", "admin-user-chat-event", "این پیام ویرایش شده است؛ نسخه قبلی نیز در آرشیو نمایش داده می‌شود."));
    }
    bubble.append(createElement("time", "admin-direct-message-time", formatReportDate(message.created_at || message.occurred_at)));
    row.append(bubble);
    messages.append(row);
}

async function openUserConversation(conversation) {
    const overlay = createOverlay("admin-direct-chat-overlay");
    const modal = createElement("section", "admin-direct-chat-modal");
    const header = createElement("header", "admin-direct-chat-header");
    const back = createElement("button", "admin-direct-chat-back");
    back.type = "button";
    back.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right preview-icon"><path d="m9 18 6-6-6-6"/></svg>';
    back.setAttribute("aria-label", "بازگشت");
    const title = createElement("strong", "admin-user-chat-title", `${conversation.starter_username || "کاربر"} | ${conversation.responder_username || "کاربر"}`);
    header.append(back, title);
    const messages = createElement("div", "admin-direct-chat-messages");
    messages.append(createElement("div", "admin-message-empty", "در حال دریافت گفتگو..."));
    modal.append(header, messages);
    overlay.append(modal);
    document.body.append(overlay);
    const close = () => overlay.remove();
    back.addEventListener("click", close);
    overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
    try {
        const result = await callAdmin("user_conversation_chat", {
            user_one_id: conversation.user_one_id,
            user_two_id: conversation.user_two_id
        });
        if (!messages.isConnected) return;
        messages.replaceChildren();
        const rows = Array.isArray(result?.messages) ? result.messages : [];
        if (!rows.length) messages.append(createElement("div", "admin-message-empty", "پیامی برای نمایش وجود ندارد."));
        rows.forEach(message => appendUserConversationMessage(messages, message, conversation));
        messages.scrollTop = messages.scrollHeight;
    } catch (error) {
        if (messages.isConnected) messages.replaceChildren(createElement("div", "admin-message-empty error", error.message || "دریافت گفتگو انجام نشد."));
    }
}

async function loadAdminMessages() {
    showMessage("در حال دریافت گفتگوها...");
    try {
        const result = await callAdmin("admin_messages_list");
        adminConversations = Array.isArray(result?.conversations) ? result.conversations : [];
        renderMessagesSection();
    } catch (error) {
        showMessage(error.message || "دریافت گفتگوها انجام نشد.", true);
    }
}

function adminMessageKey(message) {
    return String(message.id || `${message.created_at || ""}_${message.sender_id || ""}_${message.message_type || "text"}_${message.body || message.media_url || ""}`);
}

function createAdminMediaSaveLink(url, filename, label) {
    const link = createElement("a", "admin-direct-message-save", label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.download = filename;
    link.addEventListener("click", async event => {
        event.preventDefault();
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error("دریافت فایل انجام نشد");
            const blobUrl = URL.createObjectURL(await response.blob());
            const download = document.createElement("a");
            download.href = blobUrl;
            download.download = filename;
            document.body.append(download);
            download.click();
            download.remove();
            setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
        } catch (_) {
            window.open(url, "_blank", "noopener");
        }
    });
    return link;
}

function appendAdminMessage(messages, message) {
    const mine = String(message.sender_id) === ADMIN_VIRTUAL_ID;
    const row = createElement("div", `admin-direct-message-row ${mine ? "mine" : "theirs"}`);
    row.dataset.messageKey = adminMessageKey(message);
    const bubble = createElement("div", "admin-direct-message-bubble");
    if (message.deleted_at) {
        bubble.textContent = "این پیام حذف شده است.";
    } else if (message.message_type === "image" && message.media_url) {
        const image = document.createElement("img");
        image.src = message.media_url;
        image.alt = "تصویر ارسالی کاربر";
        image.loading = "lazy";
        image.decoding = "async";
        image.addEventListener("click", () => window.open(message.media_url, "_blank", "noopener"));
        bubble.append(image);
        bubble.append(createAdminMediaSaveLink(message.media_url, `chat-image-${message.id || "file"}`, "ذخیره عکس"));
    } else if (message.message_type === "audio" && message.media_url) {
        const audio = document.createElement("audio");
        audio.controls = true;
        audio.preload = "metadata";
        audio.src = message.media_url;
        audio.setAttribute("aria-label", "پخش پیام صوتی");
        bubble.append(audio);
        bubble.append(createAdminMediaSaveLink(message.media_url, `chat-audio-${message.id || "file"}`, "ذخیره ویس"));
    } else {
        bubble.textContent = message.body || (message.message_type === "image" ? "تصویر" : message.message_type === "audio" ? "پیام صوتی" : "");
    }
    const time = createElement("time", "admin-direct-message-time", formatReportDate(message.created_at));
    bubble.append(time);
    row.append(bubble);
    messages.append(row);
    return row;
}

async function openAdminConversation(conversation) {
    activeAdminConversation = conversation;
    const overlay = createOverlay("admin-direct-chat-overlay");
    const modal = createElement("section", "admin-direct-chat-modal");
    const header = createElement("header", "admin-direct-chat-header");
    const back = createElement("button", "admin-direct-chat-back");
    back.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right preview-icon"><path d="m9 18 6-6-6-6"/></svg>';
    back.setAttribute("aria-label", "بازگشت");
    back.type = "button";
    const profile = createElement("div", "admin-direct-chat-profile");
    const avatar = document.createElement("img");
    avatar.src = conversation.avatar_url || DEFAULT_AVATAR;
    avatar.alt = "";
    const identity = createElement("span", "admin-direct-chat-identity");
    identity.append(createElement("strong", "", conversation.username || "کاربر"));
    identity.append(createElement("small", "", conversation.is_online ? "آنلاین" : "آفلاین"));
    profile.append(avatar, identity);
    header.append(back, profile);
    const messages = createElement("div", "admin-direct-chat-messages");
    messages.append(createElement("div", "admin-message-empty", "در حال دریافت پیام‌ها..."));
    const composer = createElement("form", "admin-direct-chat-compose");
    const input = document.createElement("textarea");
    input.rows = 1;
    input.maxLength = 240;
    input.placeholder = "پیام خود را بنویسید...";
    const send = createElement("button", "admin-direct-chat-send", "ارسال");
    send.type = "submit";
    composer.append(input, send);
    modal.append(header, messages, composer);
    overlay.append(modal);
    document.body.append(overlay);
    const close = () => {
        if (adminConversationRefresh) clearInterval(adminConversationRefresh);
        adminConversationRefresh = null;
        overlay.remove();
        activeAdminConversation = null;
        loadAdminMessages();
    };
    back.addEventListener("click", close);
    overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
    const renderedMessageKeys = new Set();
    let firstMessageLoad = true;
    const refresh = async () => {
        const result = await callAdmin("admin_message_chat", { user_id: conversation.user_id });
        if (!messages.isConnected) return;
        const rows = Array.isArray(result?.messages) ? [...result.messages] : [];
        rows.sort((a, b) => {
            const aTime = new Date(a.created_at || 0).getTime();
            const bTime = new Date(b.created_at || 0).getTime();
            return aTime - bTime;
        });
        if (!rows.length && firstMessageLoad) messages.replaceChildren(createElement("div", "admin-message-empty", "هنوز پیامی ارسال نشده است."));
        let added = false;
        rows.forEach(message => {
            const key = adminMessageKey(message);
            if (renderedMessageKeys.has(key)) return;
            if (firstMessageLoad && messages.querySelector(".admin-message-empty")) messages.replaceChildren();
            appendAdminMessage(messages, message);
            renderedMessageKeys.add(key);
            added = true;
        });
        if (added) {
            messages.querySelector(".admin-message-empty")?.remove();
            messages.scrollTop = messages.scrollHeight;
        }
        firstMessageLoad = false;
    };
    try { await refresh(); }
    catch (error) { messages.replaceChildren(createElement("div", "admin-message-empty error", error.message || "دریافت پیام‌ها انجام نشد.")); }
    adminConversationRefresh = setInterval(() => refresh().catch(() => {}), 5000);
    composer.addEventListener("submit", async event => {
        event.preventDefault();
        const body = input.value.trim();
        if (!body || send.disabled) return;
        send.disabled = true;
        try {
            await callAdmin("admin_message_send", { user_id: conversation.user_id, body });
            input.value = "";
            await refresh();
        } catch (error) {
            messages.append(createElement("div", "admin-message-send-error", error.message || "ارسال پیام انجام نشد."));
        } finally { send.disabled = false; input.focus(); }
    });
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
                else if (section === "reports") loadReports();
                else if (section === "messages") loadAdminMessages();
            });
        });

        setActiveNavigation("users");
        await loadUsers();
    } catch (error) {
        showMessage("بررسی دسترسی انجام نشد. لطفاً اتصال خود را بررسی کنید.", true);
    }
}

initializeAdmin();
