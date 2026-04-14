window.onload = () => {
    const token = localStorage.getItem("jwtToken");

    if (!token) {
        window.location.href = "/Html/login.html";
        return;
    }

    try {
        let base64Url = token.split('.')[1];
        let base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join('')));

        if (document.getElementById("userEmail")) document.getElementById("userEmail").innerText = payload.sub;
        if (document.getElementById("userRole")) document.getElementById("userRole").innerText = payload.role;

    } catch (error) {
        console.error("Token işlenirken hata oluştu:", error);
        localStorage.removeItem("jwtToken");
        window.location.href = "/Html/login.html";
    }
};

document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) {
        window.location.href = "/Html/login.html";
        return;
    }

    // Çıkış Yap butonu varsa tıkla özelliğini ata
    const logoutBtn = document.getElementById("logoutBtn");
    if(logoutBtn) {
        logoutBtn.onclick = () => {
            localStorage.removeItem("jwtToken");
            window.location.href = "/Html/login.html";
        };
    }

    try {
        const response = await fetch("/api/scenarios/dashboard-stats", {
            method: "GET",
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.ok) {
            const data = await response.json();

            if(document.getElementById("stat-total-scenarios")) document.getElementById("stat-total-scenarios").innerText = data.totalScenarios;
            if(document.getElementById("stat-success-runs")) document.getElementById("stat-success-runs").innerText = data.successfulRuns;
            if(document.getElementById("stat-failed-runs")) document.getElementById("stat-failed-runs").innerText = data.failedRuns;

            const tbody = document.getElementById("recentScenariosTable");
            if(tbody) {
                tbody.innerHTML = "";

                if (data.recentScenarios.length === 0) {
                    tbody.innerHTML = `<tr><td colspan="4" style="padding: 15px; text-align: center; color: #666;">Henüz hiç senaryo yok.</td></tr>`;
                } else {
                    data.recentScenarios.forEach(scen => {
                        tbody.innerHTML += `
                            <tr style="border-bottom: 1px solid #eee;">
                                <td style="padding: 12px; font-weight: bold; color: #555;">#${scen.id}</td>
                                <td style="padding: 12px; color: #333;">${scen.scenarioName}</td>
                                <td style="padding: 12px; color: #007bff; font-weight: bold;">${scen.stepCount} Adım</td>
                                <td style="padding: 12px;">
                                    <span style="background-color: #28a745; color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px;">Hazır</span>
                                </td>
                            </tr>
                        `;
                    });
                }
            }
        }
    } catch (error) {
        console.error("Dashboard verisi çekilemedi:", error);
    }
});