let allHistoryData = []; // Veritabanından gelen TÜM veri
let currentFilteredData = []; // Ekranda süzülen veriyi akılda tuttuğumuz liste

// 1. SAYFA YÜKLENDİĞİNDE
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
            allHistoryData = data.reverse();
            renderTable(allHistoryData);
        }
    } catch (error) {
        console.error("Geçmiş çekilemedi:", error);
    }

    document.getElementById("searchInput")?.addEventListener("input", (e) => {
        const searchTerm = e.target.value.toLowerCase();
        const filtered = allHistoryData.filter(run => run.scenario.scenarioName.toLowerCase().includes(searchTerm));
        renderTable(filtered);
    });
});

// 2. FLAKY (KARARSIZ) TEST DEDEKTÖRÜ (Önce bunu tanımlıyoruz ki tablo çizerken hazır olsun)
window.getFlakyBadge = function (scenarioId) {
    if (!allHistoryData || allHistoryData.length === 0) return "";

    const scenarioRuns = allHistoryData.filter(run => run.scenario.id === scenarioId);

    const last5Runs = scenarioRuns
        .sort((a, b) => new Date(b.runDate) - new Date(a.runDate))
        .slice(0, 5);

    if (last5Runs.length < 3) return "";

    // DÜZELTME: r.success bir değişkendir, metod değildir.
    const successCount = last5Runs.filter(r => r.success === true).length;
    const totalRuns = last5Runs.length;
    const successRate = Math.round((successCount / totalRuns) * 100);

    if (successRate > 0 && successRate < 100) {
        return `<span style="margin-left: 8px; background: #fd7e14; color: white; padding: 4px 8px; border-radius: 12px; font-size: 11px; font-weight: bold; box-shadow: 0 1px 3px rgba(0,0,0,0.2);" title="Dikkat: Bu test son ${totalRuns} koşumun sadece %${successRate} kadarında başarılı oldu.">⚠️ Kararsız (%${successRate})</span>`;
    }

    return "";
};

// 3. TABLOYU ÇİZEN FONKSİYON
function renderTable(dataArray) {
    currentFilteredData = dataArray;

    const tbody = document.getElementById("historyTableBody");
    if(!tbody) return;
    tbody.innerHTML = "";

    const selectAllCb = document.getElementById("selectAllCheckbox");
    if(selectAllCb) selectAllCb.checked = false;

    if (dataArray.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="padding: 15px; text-align: center;">Kayıt bulunamadı.</td></tr>`;
        return;
    }

    dataArray.forEach(run => {
        const statusBadge = run.success
            ? `<span class="status-badge bg-success">BAŞARILI</span>`
            : `<span class="status-badge bg-danger">BAŞARISIZ</span>`;

        const dateObj = new Date(run.runDate);
        const formattedDate = dateObj.toLocaleDateString('tr-TR') + " " + dateObj.toLocaleTimeString('tr-TR');

        // YENİ EKLENEN: Defansif kodlama (Eğer fonksiyon yoksa patlama, boş dön)
        const flakyBadge = window.getFlakyBadge ? window.getFlakyBadge(run.scenario.id) : "";

        tbody.innerHTML += `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 12px; text-align: center;">
                    <input type="checkbox" class="row-checkbox" value="${run.id}" style="cursor: pointer;">
                </td>
                <td style="padding: 12px; font-weight: bold;">#${run.id}</td>
                <td style="padding: 12px;">${run.scenario.scenarioName} ${flakyBadge}</td>
                <td style="padding: 12px; color: #555;">${formattedDate}</td>
                <td style="padding: 12px;">${run.durationInSeconds} sn</td>
                <td style="padding: 12px;">${statusBadge}</td>
                <td style="padding: 12px;">
                    <button onclick="openModal(${run.id}, ${run.success})" style="padding: 6px 12px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">Detay</button>
                    <button onclick="reRunScenario(${run.scenario.id})" title="Tekrar Koş" style="padding: 6px 12px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; margin-left: 5px;">▶</button>
                </td>
            </tr>
        `;
    });
}

// 4. FİLTRE BUTONLARI
window.filterTable = function(status) {
    document.getElementById("btnFilterAll").style.background = "#e9ecef"; document.getElementById("btnFilterAll").style.color = "#333";
    document.getElementById("btnFilterSuccess").style.background = "#e9ecef"; document.getElementById("btnFilterSuccess").style.color = "#333";
    document.getElementById("btnFilterFail").style.background = "#e9ecef"; document.getElementById("btnFilterFail").style.color = "#333";

    let filtered = [];
    if (status === 'SUCCESS') {
        document.getElementById("btnFilterSuccess").style.background = "#28a745"; document.getElementById("btnFilterSuccess").style.color = "white";
        filtered = allHistoryData.filter(run => run.success === true);
    } else if (status === 'FAIL') {
        document.getElementById("btnFilterFail").style.background = "#dc3545"; document.getElementById("btnFilterFail").style.color = "white";
        filtered = allHistoryData.filter(run => run.success === false);
    } else {
        document.getElementById("btnFilterAll").style.background = "#333"; document.getElementById("btnFilterAll").style.color = "white";
        filtered = allHistoryData;
    }
    renderTable(filtered);
};

// 5. TEKRAR KOŞ (RE-RUN) BUTONU
window.reRunScenario = async function(scenarioId) {
    const token = localStorage.getItem("jwtToken");
    alert(`🚀 #${scenarioId} numaralı senaryo tekrar ateşleniyor! Arka planda Chrome kalkacak, lütfen bekleyin...`);

    try {
        const res = await fetch(`/api/scenarios/run/${scenarioId}`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            alert("✅ Test tamamlandı! Listeyi güncellemek için sayfayı yenileyebilirsiniz.");
            window.location.reload();
        } else {
            alert("❌ Test başlatılamadı!");
        }
    } catch {
        alert("Sunucuya bağlanılamadı!");
    }
};

// 6. DETAY MODALI AÇMA
window.openModal = async function(runId, isSuccess) {
    const token = localStorage.getItem("jwtToken");
    const response = await fetch(`/api/test-runs/${runId}`, { headers: {"Authorization": `Bearer ${token}` } });

    if (response.ok) {
        const runData = await response.json();

        const modalTitle = document.getElementById("modalTestId");
        if(modalTitle) modalTitle.innerText = `(Koşum #${runId})`;

        const logBox = document.getElementById("errorLogBox");
        const screenshotArea = document.getElementById("screenshotArea");
        const errorImage = document.getElementById("errorImage");

        if (isSuccess) {
            logBox.style.color = "#14ce14";
            logBox.innerText = "🎉 TÜM TEST ADIMLARI BAŞARIYLA TAMAMLANDI!\nHerhangi bir hata tespit edilmedi.";
            if(screenshotArea) screenshotArea.style.display = "none";
        } else {
            logBox.style.color = "#ff4d4d";
            logBox.innerText = "❌ TEST BAŞARISIZ OLDU:\n\n" + runData.errorMessage;

            if (runData.screenshotBase64 && screenshotArea && errorImage) {
                errorImage.src = "data:image/png;base64," + runData.screenshotBase64;
                screenshotArea.style.display = "block";
            } else if (screenshotArea) {
                screenshotArea.style.display = "none";
            }
        }

        document.getElementById("detailModal").style.display = "block";
    }
};

// 7. MODAL KAPATMA
window.closeModal = function() {
    document.getElementById("detailModal").style.display = "none";
};

// 8. TÜMÜNÜ SEÇ/KALDIR (CHECKBOX)
window.toggleAllCheckboxes = function(source) {
    const checkboxes = document.querySelectorAll('.row-checkbox');
    checkboxes.forEach(cb => cb.checked = source.checked);
};

// 9. AKILLI VE KURUMSAL EXCEL İNDİRME
window.exportToExcel = function() {
    const checkedBoxes = document.querySelectorAll('.row-checkbox:checked');
    let dataToExport = [];

    if (checkedBoxes.length > 0) {
        const checkedIds = Array.from(checkedBoxes).map(cb => parseInt(cb.value));
        dataToExport = currentFilteredData.filter(run => checkedIds.includes(run.id));
    } else {
        dataToExport = currentFilteredData;
    }

    if (dataToExport.length === 0) {
        alert("İndirilecek veri bulunamadı!");
        return;
    }

    let successCount = dataToExport.filter(r => r.success).length;
    let failCount = dataToExport.length - successCount;
    let successRate = Math.round((successCount / dataToExport.length) * 100);
    let reportDate = new Date().toLocaleString('tr-TR');

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";

    csvContent += "AKGUN YAZILIM - AFT COMPACT TEST RAPORU\n";
    csvContent += "===================================================\n";
    csvContent += `Tarih:,${reportDate}\n`;
    csvContent += `Toplam Secilen Kosum:,${dataToExport.length}\n`;
    csvContent += `Basarili Kosumlar:,${successCount}\n`;
    csvContent += `Basarisiz Kosumlar:,${failCount}\n`;
    csvContent += `Genel Basari Orani:,%${successRate}\n`;
    csvContent += "===================================================\n\n";

    csvContent += "ID,Senaryo Adi,Kosum Tarihi,Sure (Saniye),Durum\n";

    dataToExport.forEach(run => {
        let dateObj = new Date(run.runDate);
        let formattedDate = dateObj.toLocaleDateString('tr-TR') + " " + dateObj.toLocaleTimeString('tr-TR');
        let status = run.success ? "BASARILI" : "BASARISIZ";

        let row = `${run.id},"${run.scenario.scenarioName}","${formattedDate}",${run.durationInSeconds},${status}`;
        csvContent += row + "\n";
    });

    let encodedUri = encodeURI(csvContent);
    let link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AFT_Rapor_${new Date().getTime()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};