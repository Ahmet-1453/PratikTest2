let allHistoryData = [];
let currentFilteredData = [];

// 1. SAYFA YÜKLENDİĞİNDE
document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) { window.location.href = "/Html/login.html"; return; }

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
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
        const filtered = allHistoryData.filter(run =>
            run.scenario.scenarioName.toLowerCase().includes(searchTerm));
        renderTable(filtered);
    });
});

// BAŞARI FORMATI
function getFlakyBadge(scenarioId) {
    if (!allHistoryData || allHistoryData.length === 0) return "";

    const scenarioRuns = allHistoryData.filter(run => run.scenario.id === scenarioId);
    const last5 = scenarioRuns
        .sort((a, b) => new Date(b.runDate) - new Date(a.runDate))
        .slice(0, 5);

    if (last5.length < 2) return "";

    const successCount = last5.filter(r => r.success === true || r.isSuccess === true).length;
    const total = last5.length;
    const rate = Math.round((successCount / total) * 100);

    if (rate === 0) {
        return `<span style="margin-left:8px;background:#dc3545;color:white;padding:4px 8px;border-radius:12px;font-size:11px;font-weight:bold;box-shadow:0 1px 3px rgba(0,0,0,0.2);" title="Son ${total} koşumun tamamı başarısız">Başarısız</span>`;
    }

    if (rate < 100) {
        return `<span style="margin-left:8px;background:#fd7e14;color:white;padding:4px 8px;border-radius:12px;font-size:11px;font-weight:bold;box-shadow:0 1px 3px rgba(0,0,0,0.2);" title="Son ${total} koşumun %${rate} başarılı">⚠ Kararsız (%${rate})</span>`;
    }

    return "";
}

// 3. TABLOYU ÇİZEN FONKSİYON
function renderTable(dataArray) {
    currentFilteredData = dataArray;
    const tbody = document.getElementById("historyTableBody");
    if (!tbody) return;
    tbody.innerHTML = "";
    const selectAllCb = document.getElementById("selectAllCheckbox");
    if (selectAllCb) selectAllCb.checked = false;

    if (dataArray.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="padding: 15px; text-align: center;">Kayıt bulunamadı.</td></tr>`;
        return;
    }

    dataArray.forEach(run => {
        const isOk = run.success === true || run.isSuccess === true;
        const statusBadge = isOk
            ? `<span class="status-badge bg-success">BAŞARILI</span>`
            : `<span class="status-badge bg-danger">BAŞARISIZ</span>`;

        const flakyBadge = getFlakyBadge(run.scenario.id);

        let dateStr = "";
        try {
            const d = new Date(run.runDate);
            dateStr = d.toLocaleDateString('tr-TR') + " " + d.toLocaleTimeString('tr-TR');
        } catch (e) { dateStr = run.runDate; }

        const tr = document.createElement("tr");
        tr.style.borderBottom = "1px solid #eee";
        tr.innerHTML = `
            <td style="padding: 12px; text-align: center;">
                <input type="checkbox" class="row-checkbox" value="${run.id}" style="cursor:pointer;">
            </td>
            <td style="padding: 12px; font-weight: bold; color: #555;">#${run.id}</td>
            <td style="padding: 12px;">${run.scenario.scenarioName}${flakyBadge}</td>
            <td style="padding: 12px; color: #666;">${dateStr}</td>
            <td style="padding: 12px;">${run.durationInSeconds} sn</td>
            <td style="padding: 12px;">${statusBadge}</td>
            <td style="padding: 12px;">
                <button onclick="openModal(${run.id}, ${isOk})"
                    style="background:#17a2b8;color:white;border:none;padding:5px 12px;border-radius:4px;cursor:pointer;font-size:12px;margin-right:5px;">
                    Detay
                </button>
                <button onclick="reRunScenario(${run.scenario.id})"
                    style="background:#28a745;color:white;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;">
                    ▶
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// 4. FİLTRE BUTONLARI
window.filterTable = function(status) {
    document.getElementById("btnFilterAll").style.background = "#e9ecef";
    document.getElementById("btnFilterAll").style.color = "#333";
    document.getElementById("btnFilterSuccess").style.background = "#e9ecef";
    document.getElementById("btnFilterSuccess").style.color = "#333";
    document.getElementById("btnFilterFail").style.background = "#e9ecef";
    document.getElementById("btnFilterFail").style.color = "#333";

    let filtered = [];
    if (status === 'SUCCESS') {
        document.getElementById("btnFilterSuccess").style.background = "#28a745";
        document.getElementById("btnFilterSuccess").style.color = "white";
        filtered = allHistoryData.filter(run => run.success === true || run.isSuccess === true);
    } else if (status === 'FAIL') {
        document.getElementById("btnFilterFail").style.background = "#dc3545";
        document.getElementById("btnFilterFail").style.color = "white";
        filtered = allHistoryData.filter(run => run.success !== true && run.isSuccess !== true);
    } else {
        document.getElementById("btnFilterAll").style.background = "#333";
        document.getElementById("btnFilterAll").style.color = "white";
        filtered = allHistoryData;
    }
    renderTable(filtered);
};

// 5. TEKRAR KOŞ
window.reRunScenario = async function(scenarioId) {
    const token = localStorage.getItem("jwtToken");
    alert(`🚀 #${scenarioId} numaralı senaryo tekrar ateşleniyor!`);
    try {
        const res = await fetch(`/api/scenarios/run/${scenarioId}`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            alert("✅ Test tamamlandı! Sayfa yenileniyor...");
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
    const response = await fetch(`/api/test-runs/${runId}`, {
        headers: { "Authorization": `Bearer ${token}` }
    });
    if (!response.ok) return;

    const runData = await response.json();
    const modalTitle = document.getElementById("modalTestId");
    if (modalTitle) modalTitle.innerText = `(Koşum #${runId})`;

    const logBox = document.getElementById("errorLogBox");
    const screenshotArea = document.getElementById("screenshotArea");
    const errorImage = document.getElementById("errorImage");

    if (isSuccess) {
        logBox.style.color = "#14ce14";
        logBox.innerText = "🎉 TÜM TEST ADIMLARI BAŞARIYLA TAMAMLANDI!\nHerhangi bir hata tespit edilmedi.";
        if (screenshotArea) screenshotArea.style.display = "none";
    } else {
        logBox.style.color = "#ff4d4d";
        logBox.innerText = "❌ TEST BAŞARISIZ OLDU:\n\n" + (runData.errorMessage || "");
        if (runData.screenshotBase64 && screenshotArea && errorImage) {
            errorImage.src = "data:image/png;base64," + runData.screenshotBase64;
            screenshotArea.style.display = "block";
        } else if (screenshotArea) {
            screenshotArea.style.display = "none";
        }
    }

    const modal = document.getElementById("detailModal");
    modal.style.display = "flex";
    modal.style.alignItems = "center";
    modal.style.justifyContent = "center";
};

// 7. MODAL KAPATMA
window.closeModal = function() {
    document.getElementById("detailModal").style.display = "none";
};

// 8. CHECKBOX
window.toggleAllCheckboxes = function(source) {
    document.querySelectorAll('.row-checkbox').forEach(cb => cb.checked = source.checked);
};

// 9. EXCEL İNDİRME
window.exportToExcel = function() {
    const checkedBoxes = document.querySelectorAll('.row-checkbox:checked');
    let dataToExport = checkedBoxes.length > 0
        ? currentFilteredData.filter(run =>
            Array.from(checkedBoxes).map(cb => parseInt(cb.value)).includes(run.id))
        : currentFilteredData;

    if (dataToExport.length === 0) { alert("İndirilecek veri bulunamadı!"); return; }

    const successCount = dataToExport.filter(r => r.success === true || r.isSuccess === true).length;
    const failCount = dataToExport.length - successCount;
    const successRate = Math.round((successCount / dataToExport.length) * 100);
    const reportDate = new Date().toLocaleString('tr-TR');

    const formatDate = (d) => {
        const dt = new Date(d);
        if (isNaN(dt)) return "-";
        return dt.getDate().toString().padStart(2,'0') + "."
            + (dt.getMonth()+1).toString().padStart(2,'0') + "."
            + dt.getFullYear() + " "
            + dt.getHours().toString().padStart(2,'0') + ":"
            + dt.getMinutes().toString().padStart(2,'0') + ":"
            + dt.getSeconds().toString().padStart(2,'0');
    };

    const aoa = [
        ["AKGUN YAZILIM - AFT COMPACT TEST RAPORU", "", "", "", ""],
        ["", "", "", "", ""],
        ["Rapor Tarihi", reportDate, "", "", ""],
        ["Toplam Kosum", dataToExport.length, "", "", ""],
        ["Basarili", successCount, "", "", ""],
        ["Basarisiz", failCount, "", "", ""],
        ["Basari Orani", "%" + successRate, "", "", ""],
        ["", "", "", "", ""],
        ["ID", "Senaryo Adi", "Kosum Tarihi", "Sure (sn)", "Durum"]
    ];

    dataToExport.forEach(run => {
        const isOk = run.success === true || run.isSuccess === true;
        aoa.push([
            "#" + run.id,
            run.scenario?.scenarioName || "-",
            formatDate(run.runDate),
            run.durationInSeconds,
            isOk ? "BASARILI" : "BASARISIZ"
        ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
        { wch: 14 }, { wch: 35 }, { wch: 22 }, { wch: 10 }, { wch: 14 }
    ];
    ws['!merges'] = [{ s: { r:0, c:0 }, e: { r:0, c:4 } }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Test Raporu");
    XLSX.writeFile(wb, "AFT_Rapor_" + Date.now() + ".xlsx");
};

// 10. PDF İNDİRME
window.exportToPdf = function() {
    const checkedBoxes = document.querySelectorAll('.row-checkbox:checked');
    let dataToExport = checkedBoxes.length > 0
        ? currentFilteredData.filter(run =>
            Array.from(checkedBoxes).map(cb => parseInt(cb.value)).includes(run.id))
        : currentFilteredData;

    if (dataToExport.length === 0) { alert("İndirilecek veri bulunamadı!"); return; }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

    const successCount = dataToExport.filter(r => r.success === true || r.isSuccess === true).length;
    const failCount    = dataToExport.length - successCount;
    const successRate  = Math.round((successCount / dataToExport.length) * 100);
    const reportDate   = new Date().toLocaleString('tr-TR');
    const pageW        = doc.internal.pageSize.getWidth();

    // Başlık bandı
    doc.setFillColor(26, 30, 36);
    doc.rect(0, 0, pageW, 22, 'F');
    doc.setFontSize(15);
    doc.setTextColor(243, 156, 18);
    doc.setFont("helvetica", "bold");
    doc.text("AFT COMPACT - KOSUM GECMISI RAPORU", pageW / 2, 10, { align: "center" });
    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.setFont("helvetica", "normal");
    // Sadece "Akgun Yazilim" — TUBiTAK satırı kaldırıldı
    doc.text("Akgun Yazilim", pageW / 2, 16, { align: "center" });
    doc.text("Tarih: " + reportDate, pageW / 2, 20, { align: "center" });

    // Özet kutular — ortalanmış
    const boxes = [
        { label: "Toplam",       val: dataToExport.length, color: [26,30,36]   },
        { label: "Basarili",     val: successCount,         color: [40,167,69]  },
        { label: "Basarisiz",    val: failCount,            color: [220,53,69]  },
        { label: "Basari Orani", val: "%" + successRate,   color: [243,156,18] },
    ];
    const boxW = 55, boxH = 18, gap = 6;
    const totalBoxW = boxes.length * boxW + (boxes.length - 1) * gap;
    const startX = (pageW - totalBoxW) / 2;

    boxes.forEach((b, i) => {
        const x = startX + i * (boxW + gap);
        doc.setFillColor(...b.color);
        doc.roundedRect(x, 26, boxW, boxH, 2, 2, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(255, 255, 255);
        doc.text(String(b.val), x + boxW / 2, 36, { align: "center" });
        doc.setFontSize(7);
        doc.text(b.label, x + boxW / 2, 41, { align: "center" });
    });

    // Tarih formatlayıcı
    const formatDate = (d) => {
        try {
            const dt = new Date(d);
            return dt.toLocaleDateString('tr-TR') + " " + dt.toLocaleTimeString('tr-TR');
        } catch { return String(d); }
    };

    // Tablo satırları
    const tableRows = dataToExport.map(run => {
        const isOk = run.success === true || run.isSuccess === true;
        const tetikleyen = (run.triggeredBy || "MANUEL").replace(/\s+/g, "");
        return [
            "#" + run.id,
            run.scenario?.scenarioName || "-",
            formatDate(run.runDate),
            run.durationInSeconds + " sn",
            isOk ? "BASARILI" : "BASARISIZ",
            tetikleyen
        ];
    });

    // Tablo toplam genişliği hesapla ve ortala
    const colWidths = { 0:16, 1:80, 2:45, 3:18, 4:26, 5:26 };
    const tableW = Object.values(colWidths).reduce((a,b) => a+b, 0);
    const tableMargin = (pageW - tableW) / 2;

    doc.autoTable({
        head: [["ID", "Senaryo Adi", "Kosum Tarihi", "Sure", "Durum", "Tetikleyen"]],
        body: tableRows,
        startY: 48,
        styles: {
            fontSize: 9,
            cellPadding: 4,
            font: "helvetica",
            overflow: "linebreak",
            halign: "left"
        },
        headStyles: {
            fillColor: [26, 30, 36],
            textColor: [173, 181, 189],
            fontStyle: "bold",
            fontSize: 8.5,
            halign: "center"
        },
        alternateRowStyles: { fillColor: [248, 249, 250] },
        columnStyles: {
            0: { cellWidth: 16, halign: "center" },
            1: { cellWidth: 80 },
            2: { cellWidth: 45 },
            3: { cellWidth: 18, halign: "center" },
            4: { cellWidth: 26, halign: "center" },
            5: { cellWidth: 26, halign: "center" }
        },
        didParseCell: function(data) {
            if (data.section === 'body' && data.column.index === 4) {
                if (data.cell.raw === "BASARILI") {
                    data.cell.styles.textColor = [40, 167, 69];
                    data.cell.styles.fontStyle = "bold";
                } else {
                    data.cell.styles.textColor = [220, 53, 69];
                    data.cell.styles.fontStyle = "bold";
                }
            }
            if (data.section === 'body' && data.column.index === 5) {
                if (data.cell.raw === "OTOMATIK") {
                    data.cell.styles.textColor = [111, 66, 193];
                    data.cell.styles.fontStyle = "bold";
                }
            }
        },
        margin: { left: tableMargin, right: tableMargin }
    });

    // Alt bilgi
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(7);
        doc.setTextColor(180, 180, 180);
        doc.setFont("helvetica", "normal");
        doc.text(
            "AFT Compact | Sayfa " + i + " / " + pageCount,
            pageW / 2,
            doc.internal.pageSize.getHeight() - 4,
            { align: "center" }
        );
    }

    doc.save("AFT_Kosum_Raporu_" + Date.now() + ".pdf");
};