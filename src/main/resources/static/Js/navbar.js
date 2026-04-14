const path = window.location.pathname.toLowerCase();
let pageTitle = "Gösterge Paneli";
if (path.includes("scenario")) pageTitle = "Senaryo Tasarımı";
else if (path.includes("history")) pageTitle = "Koşum Geçmişi";
else if (path.includes("settings")) pageTitle = "Kullanıcı Ayarları";

const navbarStyle = document.createElement("style");
navbarStyle.innerHTML = `
    .navbar {
        display: flex !important;
        justify-content: space-between !important;
        align-items: center !important;
        width: 100% !important;
        height: 100% !important;
        padding: 0 30px !important;
        background: white !important;
        box-sizing: border-box !important;
        margin: 0 !important;
    }
    .main-content {
        margin-left: 250px !important;
        padding: 30px !important;
        padding-top: 94px !important;
        transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        min-height: 100vh !important;
        box-sizing: border-box !important;
        position: relative !important;
    }
    body.sidebar-collapsed .main-content {
        margin-left: 70px !important;
    }
    #navbar-container {
        position: fixed !important;
        top: 0 !important;
        left: 250px !important;
        right: 0 !important;
        height: 64px !important;
        background: white !important;
        border-bottom: 1px solid #e1e4e8 !important;
        z-index: 1040 !important;
        margin: 0 !important;
        padding: 0 !important;
        transition: left 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
        box-sizing: border-box !important;
    }
    body.sidebar-collapsed #navbar-container {
        left: 70px !important;
    }
    .nav-left { display: flex !important; align-items: center !important; margin: 0 !important; padding: 0 !important; }
    .nav-left h2 { margin: 0 !important; padding: 0 !important; font-size: 20px !important; color: #333 !important; font-weight: 600 !important; }
    .nav-right { display: flex !important; align-items: center !important; gap: 20px !important; margin: 0 !important; padding: 0 !important; }
    body { margin: 0 !important; background-color: #f4f6f9 !important; font-family: 'Inter', sans-serif !important; }
`;
document.head.appendChild(navbarStyle);

// Token'dan bilgileri çekiyoruz (Dinamik İsim için)
let userEmail = "Kullanıcı";
let userRole = "USER";
try {
    const token = localStorage.getItem("jwtToken");
    if (token) {
        let base64Url = token.split('.')[1];
        let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        let payload = JSON.parse(decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join('')));
        userEmail = payload.sub || "Kullanıcı";
        userRole = payload.role || "USER";
    }
} catch(e) { console.error("Navbar token okuma hatası", e); }

const navbarHTML = `
    <div class="navbar">
        <div class="nav-left">
            <h2>${pageTitle}</h2>
        </div>
        <div class="nav-right">
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-weight: 600; color: #555;">${userEmail}</span>
                <span style="background: #fdf0d5; color: #f39c12; border: 1px solid #f39c12; padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: bold;">${userRole}</span>
            </div>
            <div style="width: 1px; height: 30px; background-color: #ddd;"></div>
            <button id="settingsBtn" style="background: transparent; border: none; outline: none; font-size: 15px; font-weight: 600; color: #555; display: flex; align-items: center; gap: 5px; cursor: pointer; padding: 0; transition: 0.2s;">
                ⚙️ Ayarlar
            </button>
            <button id="logoutBtn" style="background-color: #dc3545; color: white; border: none; padding: 8px 16px; border-radius: 6px; font-weight: bold; cursor: pointer;">
                🚪 Çıkış Yap
            </button>
        </div>
    </div>
`;

const navbarContainer = document.getElementById("navbar-container");
if (navbarContainer) {
    navbarContainer.innerHTML = navbarHTML;
}

document.addEventListener("click", (e) => {
    if (e.target && (e.target.id === "settingsBtn" || e.target.closest("#settingsBtn"))) {
        e.preventDefault();
        window.location.assign("/Html/settings.html");
    }
    if (e.target && (e.target.id === "logoutBtn" || e.target.closest("#logoutBtn"))) {
        e.preventDefault();
        localStorage.removeItem("jwtToken");
        window.location.replace("/Html/login.html");
    }
});