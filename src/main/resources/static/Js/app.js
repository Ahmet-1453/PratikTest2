const transitionStyle = document.createElement('style');
transitionStyle.innerHTML = `
    .page-transition-overlay {
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: #f4f6f9; z-index: 9999;
        display: flex; align-items: center; justify-content: center;
        transition: opacity 0.3s ease;
    }
    .page-transition-overlay.hidden { opacity: 0; pointer-events: none; }
    
    .spinner {
        width: 40px; height: 40px;
        border: 4px solid rgba(243, 156, 18, 0.3);
        border-top-color: #f39c12;
        border-radius: 50%;
        animation: spin 1s linear infinite;
    }
    @keyframes spin { 100% { transform: rotate(360deg); } }
    
    .fade-in-up { animation: fadeInUp 0.4s ease-out forwards; }
    @keyframes fadeInUp { 
        from { opacity: 0; transform: translateY(15px); } 
        to { opacity: 1; transform: translateY(0); } 
    }
`;
document.head.appendChild(transitionStyle);

function setupPageTransitions() {
    if (!document.querySelector('.page-transition-overlay')) {
        const overlay = document.createElement('div');
        overlay.className = 'page-transition-overlay';
        overlay.innerHTML = '<div class="spinner"></div>';
        document.body.prepend(overlay);
    }

    const overlay = document.querySelector('.page-transition-overlay');

    window.addEventListener('load', () => {
        setTimeout(() => {
            overlay.classList.add('hidden');
            const mainContent = document.querySelector('.main-content');
            if (mainContent) mainContent.classList.add('fade-in-up');
        }, 150);
    });

    document.addEventListener('click', (e) => {
        const link = e.target.closest('a');

        if (link && link.href && !link.href.includes('#') && link.target !== '_blank') {
            if (link.hostname === window.location.hostname) {
                e.preventDefault();
                overlay.classList.remove('hidden');

                setTimeout(() => {
                    window.location.href = link.href;
                }, 300);
            }
        }
    });
}

async function applyMenuRestrictions() {
    const token = localStorage.getItem("jwtToken");
    if (!token) return;

    try {
        const response = await fetch("/api/v1/auth/me", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.ok) {
            const user = await response.json();
            const role = (user.role || "").toUpperCase();

            if (role.includes('VIEWER')) {
                hideOurMenuLink('nav-scenario');
                hideOurMenuLink('nav-settings');
            }
            else if (role.includes('Tester')) {
                hideOurMenuLink('nav-settings');
            }
        }
    } catch (error) {
        console.error("Yetki kontrolü sırasında hata:", error);
    }
}

function hideOurMenuLink(linkId) {
    const linkElement = document.getElementById(linkId);
    if (linkElement) {
        const listItem = linkElement.closest('li');
        if (listItem) {
            listItem.style.display = 'none';
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setupPageTransitions();
    applyMenuRestrictions();
});