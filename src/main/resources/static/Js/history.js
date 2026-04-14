document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) { window.location.href = "/Html/login.html"; return; }

    const logoutBtn = document.getElementById("logoutBtn");
    if(logoutBtn) {
        logoutBtn.onclick = () => {
            localStorage.removeItem("jwtToken");
            window.location.href = "/Html/login.html";
        };
    }

    try {
        const response = await fetch("/api/test-runs/history", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.ok) {
            const data = await response.json();
            const tbody = document.getElementById("historyTableBody");
            if(!tbody) return;

            tbody.innerHTML = "";

            if (data.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" style="padding: 15px; text-align: center;">Henüz hiç test koşulmamış.</td></tr>`;
                return;
            }

            data.reverse().forEach(run => {
                const statusBadge = run.success
                    ? `<span class="status-badge bg-success">BAŞARILI</span>`
                    : `<span class="status-badge bg-danger">BAŞARISIZ</span>`;

                const dateObj = new Date(run.runDate);
                const formattedDate = dateObj.toLocaleDateString('tr-TR') + " " + dateObj.toLocaleTimeString('tr-TR');

                tbody.innerHTML += `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 12px; font-weight: bold;">#${run.id}</td>
                        <td style="padding: 12px;">${run.scenario.scenarioName}</td>
                        <td style="padding: 12px; color: #555;">${formattedDate}</td>
                        <td style="padding: 12px;">${run.durationInSeconds} sn</td>
                        <td style="padding: 12px;">${statusBadge}</td>
                        <td style="padding: 12px;">
                            <button onclick="openModal(${run.id}, ${run.success})" style="padding: 6px 12px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">Detay</button>
                        </td>
                    </tr>
                `;
            });
        }
    } catch (error) {
        console.error("Geçmiş çekilemedi:", error);
    }
});

async function openModal(runId, isSuccess) {
    const token = localStorage.getItem("jwtToken");

    const response = await fetch(`/api/test-runs/${runId}`, {
        headers: {"Authorization": `Bearer ${token}` }
    });

    if (response.ok) {
        const runData = await response.json();

        // Check if modal element exists before trying to change it.
        const modalTitle = document.getElementById("modalTestId");
        if(modalTitle) modalTitle.innerText = `(Koşum #${runId})`;

        const logBox = document.getElementById("errorLogBox");
        const aiArea = document.getElementById("aiButtonArea");

        if (isSuccess) {
            logBox.style.color = "#14ce14"; // Eksik # işareti düzeltildi
            logBox.innerText = "🎉 TÜM TEST ADIMLARI BAŞARIYLA TAMAMLANDI!\nHerhangi bir hata tespit edilmedi.";
            aiArea.innerHTML = "";
        } else {
            logBox.style.color = "#ff4d4d";
            logBox.innerText = "❌ TEST BAŞARISIZ OLDU:\n\n" + runData.errorMessage;

            // Eksik > işareti düzeltildi!
            aiArea.innerHTML = `
               <button onclick="analyzeWithAI(${runId})" style="padding: 10px 20px; background: #6f42c1; color: white; border: none; border-radius: 4px; font-weight: bold; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.2);">
                    ✨ Yapay Zeka ile Analiz Et
               </button>     
            `;
        }

        document.getElementById("detailModal").style.display = "block";
    }
}

// HATA BURADAYDI! (closeModel yerine closeModal yapıldı)
function closeModal() {
    document.getElementById("detailModal").style.display = "none";
}

function analyzeWithAI(runId) {
    alert("🚀 Yapay Zeka Motoru Tetiklendi! Birazdan bu hatayı analiz edip çözüm sunacağız...");
}