const sidebarStyle = document.createElement('style');
sidebarStyle.innerHTML = `
    .sidebar { 
        width: 250px; height: 100vh; position: fixed; top: 0; left: 0; 
        background-color: #1a1e24; transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1); 
        z-index: 1050; border-right: 1px solid #2a3038; overflow: hidden; display: flex; flex-direction: column;
    }
    .sidebar.collapsed { width: 70px; }
    .sidebar-header {
        height: 64px; min-height: 64px; display: flex; align-items: center; padding: 0 20px; 
        gap: 15px; border-bottom: 1px solid #2a3038; white-space: nowrap; box-sizing: border-box;
    }
    .sidebar.collapsed .sidebar-header { padding: 0; justify-content: center; }
    #sidebarToggleBtn {
        background: transparent; border: none; cursor: pointer; color: white; outline: none;
        padding: 0; margin: 0; display: flex; align-items: center; justify-content: center;
        min-width: 24px; height: 24px; flex-shrink: 0;
    }
    .sidebar-brand { font-size: 20px; font-weight: bold; color: white; transition: opacity 0.2s; }
    .sidebar-brand span { color: #f39c12; }
    .sidebar.collapsed .sidebar-brand { opacity: 0; position: absolute; pointer-events: none; }
    .nav-menu { list-style: none; padding: 15px 0 0 0; margin: 0; width: 100%; }
    .nav-menu li a { 
        display: flex; align-items: center; padding: 14px 23px; text-decoration: none; color: #adb5bd; 
        gap: 15px; border-left: 4px solid transparent; font-weight: 500; white-space: nowrap; transition: all 0.2s;
    }
    .sidebar.collapsed .nav-menu li a { padding: 14px 0; justify-content: center; border-left: none; }
    .nav-menu li a:hover { background-color: #242930; color: #ffffff; }
    .nav-menu li a.active { background-color: #2b2b2b; color: #f39c12; border-left-color: #f39c12; }
    .sidebar.collapsed .nav-menu li a.active { border-left: 4px solid #f39c12; padding-left: 4px; }
    .menu-icon { display: flex; align-items: center; justify-content: center; min-width: 24px; height: 24px; flex-shrink: 0; }
    .link-text { transition: opacity 0.2s; }
    .sidebar.collapsed .link-text { opacity: 0; position: absolute; pointer-events: none; }
`;
document.head.appendChild(sidebarStyle);

const sidebarHTML = `
    <div class="sidebar" id="actual-sidebar">
        <div class="sidebar-header">
            <button id="sidebarToggleBtn">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </button>
            <div class="sidebar-brand">AFT <span>Compact</span></div>
        </div>
        <ul class="nav-menu">
            <li><a href="/Html/dashboard.html" id="nav-dashboard">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg></div>
                <span class="link-text">Ana Sayfa</span>
            </a></li>
            <li><a href="/Html/scenario.html" id="nav-scenario">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></div>
                <span class="link-text">Senaryo Tasarımı</span>
            </a></li>
            <li><a href="/Html/scheduled.html" id="nav-scheduled">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline><path d="M12 2v2M12 20v2M2 12h2M20 12h2"></path></svg></div>
                <span class="link-text">Zamanlanmış Testler</span>
            </a></li>
            <li><a href="/Html/history.html" id="nav-history">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></div>
                <span class="link-text">Koşum Geçmişi</span>
            </a></li>
            <li><a href="/Html/selftest.html" id="nav-selftest">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></div>
                <span class="link-text">Self-Test</span>
            </a></li>
            <li><a href="/Html/permissions.html" id="nav-permissions">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></div>
                <span class="link-text">Yetki Yönetimi</span>
            </a></li>
            <li><a href="/Html/settings.html" id="nav-settings">
                <div class="menu-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg></div>
                <span class="link-text">Ayarlar</span>
            </a></li>
        </ul>
    </div>
`;

const container = document.getElementById("sidebar-container");
if (container) {
    container.innerHTML = sidebarHTML;
    container.replaceWith(container.firstElementChild);
}

function applyMenuRestrictions() {
    try {
        const token = localStorage.getItem("jwtToken");
        if (!token) return;
        let base64Url = token.split('.')[1];
        let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        let payload = JSON.parse(decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join('')));

        const role = (payload.role || "").toUpperCase();

        if (role === "USER") {
            hideOurMenuLink('nav-scheduled');
            hideOurMenuLink('nav-permissions');
        }
        // ADMIN → hiçbir şey gizlenmez

    } catch (error) {
        console.error("Yetki kontrolü sırasında hata:", error);
    }
}

function hideOurMenuLink(linkId) {
    const linkElement = document.getElementById(linkId);
    if (linkElement) {
        const listItem = linkElement.closest('li');
        if (listItem) listItem.style.display = 'none';
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const currentPath = window.location.pathname.toLowerCase();
    if (currentPath.includes("dashboard"))        document.getElementById("nav-dashboard")?.classList.add("active");
    else if (currentPath.includes("scenario"))    document.getElementById("nav-scenario")?.classList.add("active");
    else if (currentPath.includes("scheduled"))   document.getElementById("nav-scheduled")?.classList.add("active");
    else if (currentPath.includes("history"))     document.getElementById("nav-history")?.classList.add("active");
    else if (currentPath.includes("selftest"))    document.getElementById("nav-selftest")?.classList.add("active");
    else if (currentPath.includes("permissions")) document.getElementById("nav-permissions")?.classList.add("active");
    else if (currentPath.includes("settings"))    document.getElementById("nav-settings")?.classList.add("active");

    const sidebarState = localStorage.getItem("sidebarState");
    const sidebar = document.getElementById("actual-sidebar");
    if (sidebarState === "closed" && sidebar) {
        sidebar.classList.add("collapsed");
        document.body.classList.add("sidebar-collapsed");
    }

    applyMenuRestrictions();
});

document.addEventListener("click", (e) => {
    if (e.target && (e.target.id === "sidebarToggleBtn" || e.target.closest("#sidebarToggleBtn"))) {
        const sidebar = document.getElementById("actual-sidebar");
        document.body.classList.toggle("sidebar-collapsed");
        if (sidebar) {
            sidebar.classList.toggle("collapsed");
            localStorage.setItem("sidebarState", sidebar.classList.contains("collapsed") ? "closed" : "open");
        }
    }
});