const SUPABASE_URL = "https://mwecufpscacfwofnpmtz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_2B5yYhOmAOijHl3tYIqPcA_gdh8S4o_";
const content = document.getElementById("adminContent");
function showMessage(message, isError = false) {
    const element = document.createElement("div");
    element.className = `admin-message${isError ? " error" : ""}`;
    element.textContent = message;
    content.replaceChildren(element);
}
async function initializeAdmin() {
    if (!window.supabase) {
        showMessage("اتصال به سرویس بازی برقرار نشد.", true);
        return;
    }
    const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    try {
        let { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        if (!sessionData.session) {
            const { error } = await client.auth.signInAnonymously();
            if (error) throw error;
        }
        const { data: userData, error: userError } = await client.auth.getUser();
        if (userError || !userData.user) throw userError || new Error("No user session");
        const { data, error } = await client.rpc("get_or_create_my_profile_unique");
        if (error) throw error;
        const profile = Array.isArray(data) ? data[0] : data;
        if (!profile || String(profile.username || "") !== "AmirMahdi") {
            showMessage("شما اجازه دسترسی به این صفحه را ندارید.", true);
            return;
        }
        showMessage("به پنل مدیریت خوش آمدید.");
    } catch (error) {
        showMessage("بررسی دسترسی انجام نشد. لطفاً اتصال خود را بررسی کنید.", true);
        console.error("ADMIN ACCESS ERROR:", error);
    }
}
initializeAdmin();
