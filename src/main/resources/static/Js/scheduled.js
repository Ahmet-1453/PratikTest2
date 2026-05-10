// 📁 src/main/resources/static/Js/scheduled.js
// 8. HAFTA HEDEFİ — Zamanlanmış Testler Sayfası

let _schEditScenarioId = null;
let _schIsActive = false;
let _addSchIsActive = true;

// ==========================================
// SAYFA YÜKLENINCE
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) { window.location.href = "/Html/login.html"; return; }

    loadSchedules();

    document.getElementById("schIntervalInput")
        .addEventListener("input", updateSchPreview);

    document.getElementById("schModal").addEventListener("click", function(e) {
        if (e.target === this) closeSchModal();
    });

    document.getElementById("addSchIntervalInput").addEventListener("input", updateAddSchPreview);
    document.getElementById("addSchModal").addEventListener("click", e => { if (e.target === e.currentTarget) closeAddSchModal(); });

    updateSchPreview();
    updateAddSchPreview();
});

// ==========================================
// TOAST YARDIMCI
// ==========================================
function toast(msg, type = "success") {
    if (typeof showModernToast === "function") {
        showModernToast(msg, type);
    } else {
        // showModernToast yoksa basit fallback
        const t = document.createElement("div");
        t.textContent = msg;
        t.style.cssText = `
            position:fixed; bottom:80px; right:24px; z-index:999999;
            background:${type === "success" ? "#28a745" : type === "error" ? "#dc3545" : "#555"};
            color:#fff; padding:12px 20px; border-radius:8px;
            font-size:13px; font-family:'Inter',sans-serif;
            box-shadow:0 4px 16px rgba(0,0,0,0.2);
            animation: fadeIn 0.2s ease;
        `;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 3000);
    }
}

// ==========================================
// TÜM ZAMANLAMALARI YÜKLE, TABLOYA YAZ
// ==========================================
async function loadSchedules() {
    const token = localStorage.getItem("jwtToken");
    const tbody = document.getElementById("scheduledTableBody");
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">Yükleniyor...</td></tr>`;

    try {
        const res = await fetch("/api/schedules/all", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) throw new Error("API hatası: " + res.status);

        const data = await res.json();

        const activeCount  = data.filter(d => d.active).length;
        const passiveCount = data.length - activeCount;
        document.getElementById("statTotal").textContent   = data.length;
        document.getElementById("statActive").textContent  = activeCount;
        document.getElementById("statPassive").textContent = passiveCount;

        tbody.innerHTML = "";

        if (data.length === 0) {
            tbody.innerHTML = `<tr class="empty-row"><td colspan="8">
                Henüz zamanlanmış test yok.<br>
                <small style="color:#aaa;">Senaryo Tasarımı sayfasından ⏰ Zamanlama butonuna tıklayarak ekleyebilirsiniz.</small>
            </td></tr>`;
            return;
        }

        data.forEach(item => {
            const tr = document.createElement("tr");

            const modBadge = item.scheduleMode === "DAILY"
                ? `<span class="badge-daily">🌙 Günlük</span>`
                : `<span class="badge-interval">🔄 Periyodik</span>`;

            let siklik = "";
            if (item.scheduleMode === "DAILY") {
                siklik = `Her gün <strong>${item.dailyTime}</strong>`;
            } else {
                const m = item.intervalMinutes || 60;
                if (m < 60)        siklik = `Her <strong>${m} dk</strong>`;
                else if (m === 60) siklik = `Her <strong>1 saat</strong>`;
                else if (m < 1440) siklik = `Her <strong>${(m/60).toFixed(1)} saat</strong>`;
                else               siklik = `Her <strong>${Math.round(m/1440)} gün</strong>`;
            }

            const durumBadge = item.active
                ? `<span class="badge-active">✅ Aktif</span>`
                : `<span class="badge-passive">⏸ Pasif</span>`;

            const lastRun = item.lastRunAt ? formatDT(item.lastRunAt) : `<span style="color:#ccc;">—</span>`;
            const nextRun = item.nextRunAt && item.active ? formatDT(item.nextRunAt) : `<span style="color:#ccc;">—</span>`;

            const toggleClass = item.active ? "on" : "off";
            const toggleText  = item.active ? "⏸ Durdur" : "▶ Aktif Et";

            tr.innerHTML = `
                <td style="font-weight:700; color:#888;">#${item.scenarioId}</td>
                <td style="font-weight:600; color:#1a1e24;">${item.scenarioName}</td>
                <td>${modBadge}</td>
                <td>${siklik}</td>
                <td style="font-size:12px; color:#666;">${lastRun}</td>
                <td style="font-size:12px; color:#007bff; font-weight:600;">${nextRun}</td>
                <td>${durumBadge}</td>
                <td>
                    <button class="btn-edit" onclick="openSchModal(${item.scenarioId}, '${escHtml(item.scenarioName)}', ${JSON.stringify(item).replace(/"/g, '&quot;')})">✏️ Düzenle</button>
                    <button class="btn-toggle ${toggleClass}" style="margin-left:4px;"
                        onclick="quickToggle(${item.scenarioId}, ${!item.active})">
                        ${toggleText}
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

    } catch (e) {
        tbody.innerHTML = `<tr class="empty-row"><td colspan="8" style="color:#dc3545;">❌ Veriler yüklenemedi: ${e.message}</td></tr>`;
    }
}

// ==========================================
// HIZLI TOGGLE
// ==========================================
async function quickToggle(scenarioId, newActiveState) {
    const token = localStorage.getItem("jwtToken");

    const res = await fetch(`/api/schedules/${scenarioId}`, {
        headers: { "Authorization": `Bearer ${token}` }
    });
    if (!res.ok) { toast("Ayar alınamadı!", "error"); return; }
    const current = await res.json();

    const saveRes = await fetch(`/api/schedules/${scenarioId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ ...current, active: newActiveState })
    });

    if (saveRes.ok) {
        toast(newActiveState ? "✅ Zamanlama aktif edildi" : "⏸ Zamanlama durduruldu",
            newActiveState ? "success" : "info");
        loadSchedules();
    } else {
        toast("Güncelleme başarısız!", "error");
    }
}

// ==========================================
// DÜZENLEME MODALI — AÇ
// ==========================================
function openSchModal(scenarioId, scenarioName, itemData) {
    _schEditScenarioId = scenarioId;

    document.getElementById("schModalTitle").textContent = `⏰ ${scenarioName} — Zamanlama`;

    schSwitchMode(itemData.scheduleMode || "INTERVAL");
    document.getElementById("schIntervalInput").value = itemData.intervalMinutes || 60;
    document.getElementById("schDailyInput").value    = itemData.dailyTime || "03:00";
    schSetActiveState(!!itemData.active);

    const infoBox = document.getElementById("schInfoBox");
    if (itemData.lastRunAt || itemData.nextRunAt) {
        infoBox.style.display = "block";
        document.getElementById("schLastRun").textContent =
            itemData.lastRunAt ? `🕐 Son çalışma: ${formatDT(itemData.lastRunAt)}` : "";
        document.getElementById("schNextRun").textContent =
            itemData.nextRunAt ? `⏭️ Sonraki çalışma: ${formatDT(itemData.nextRunAt)}` : "";
    } else {
        infoBox.style.display = "none";
    }

    updateSchPreview();
    document.getElementById("schModal").style.display = "flex";
}

function closeSchModal() {
    document.getElementById("schModal").style.display = "none";
    _schEditScenarioId = null;
}

// ==========================================
// DÜZENLEME MODALI — İÇİ
// ==========================================
function schSwitchMode(mode) {
    const isInterval = (mode === "INTERVAL");
    document.getElementById("schIntervalSection").style.display = isInterval ? "block" : "none";
    document.getElementById("schDailySection").style.display    = isInterval ? "none"  : "block";
    document.getElementById("mcInterval").classList.toggle("selected", isInterval);
    document.getElementById("mcDaily").classList.toggle("selected", !isInterval);
    document.getElementById("mcInterval").querySelector(".mc-title").style.color = isInterval ? "#007bff" : "#555";
    document.getElementById("mcDaily").querySelector(".mc-title").style.color    = isInterval ? "#555" : "#007bff";
}

function schSetInterval(min) {
    document.getElementById("schIntervalInput").value = min;
    updateSchPreview();
}

function updateSchPreview() {
    const val = parseInt(document.getElementById("schIntervalInput").value) || 60;
    let text = "";
    if (val < 60)        text = `Her ${val} dakikada bir çalışır`;
    else if (val === 60) text = "Her 1 saatte bir çalışır";
    else if (val < 1440) text = `Her ${(val/60).toFixed(1)} saatte bir çalışır`;
    else                 text = `Her ${Math.round(val/1440)} günde bir çalışır`;
    document.getElementById("schIntervalPreview").textContent = "📌 " + text;
}

function schToggleActive() { schSetActiveState(!_schIsActive); }

function schSetActiveState(val) {
    _schIsActive = val;
    document.getElementById("schToggle").style.background = val ? "#28a745" : "#ccc";
    document.getElementById("schToggleDot").style.left    = val ? "22px" : "2px";
    document.getElementById("schToggleLabel").textContent = val ? "Aktif ✅" : "Pasif";
    document.getElementById("schToggleLabel").style.color = val ? "#28a745" : "#555";
}

// ==========================================
// DÜZENLEME MODALI — KAYDET
// ==========================================
async function saveSchConfig() {
    if (!_schEditScenarioId) return;
    const token           = localStorage.getItem("jwtToken");
    const scheduleMode    = document.getElementById("schIntervalSection").style.display !== "none" ? "INTERVAL" : "DAILY";
    const intervalMinutes = parseInt(document.getElementById("schIntervalInput").value) || 60;
    const dailyTime       = document.getElementById("schDailyInput").value || "03:00";

    const res = await fetch(`/api/schedules/${_schEditScenarioId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ scheduleMode, intervalMinutes, dailyTime, active: _schIsActive })
    });

    if (res.ok) {
        closeSchModal();
        toast(_schIsActive ? "✅ Zamanlama kaydedildi ve aktif" : "💾 Zamanlama kaydedildi (pasif)",
            _schIsActive ? "success" : "info");
        loadSchedules();
    } else {
        toast("Kaydetme başarısız! Durum: " + res.status, "error");
    }
}

// ==========================================
// YENİ ZAMANLAMA EKLEME MODALI
// ==========================================
async function openAddSchModal() {
    const token = localStorage.getItem("jwtToken");
    try {
        const res = await fetch("/api/schedules/scenarios", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (!res.ok) throw new Error("Senaryolar alınamadı");
        const scenarios = await res.json();
        const select = document.getElementById("addSchScenarioSelect");
        select.innerHTML = `<option value="">-- Senaryo seçin --</option>`;
        scenarios.forEach(s => {
            select.innerHTML += `<option value="${s.id}">#${s.id} — ${s.scenarioName}</option>`;
        });
    } catch (e) {
        toast("Senaryolar yüklenemedi: " + e.message, "error");
        return;
    }

    addSchSwitchMode("INTERVAL");
    document.getElementById("addSchIntervalInput").value = 60;
    document.getElementById("addSchDailyInput").value    = "03:00";
    _addSchIsActive = true;
    addSchSetActiveVisual(true);
    updateAddSchPreview();
    document.getElementById("addSchModal").style.display = "flex";
}

function closeAddSchModal() {
    document.getElementById("addSchModal").style.display = "none";
}

function addSchSwitchMode(mode) {
    const isInterval = mode === "INTERVAL";
    document.getElementById("addSchIntervalSection").style.display = isInterval ? "block" : "none";
    document.getElementById("addSchDailySection").style.display    = isInterval ? "none"  : "block";
    document.getElementById("addMcInterval").classList.toggle("selected", isInterval);
    document.getElementById("addMcDaily").classList.toggle("selected", !isInterval);
    document.getElementById("addMcInterval").querySelector(".mc-title").style.color = isInterval ? "#007bff" : "#555";
    document.getElementById("addMcDaily").querySelector(".mc-title").style.color    = isInterval ? "#555" : "#007bff";
}

function addSchSetInterval(min) {
    document.getElementById("addSchIntervalInput").value = min;
    updateAddSchPreview();
}

function updateAddSchPreview() {
    const v = parseInt(document.getElementById("addSchIntervalInput").value) || 60;
    let text = "";
    if (v < 60)        text = `Her ${v} dakikada bir çalışır`;
    else if (v === 60) text = "Her 1 saatte bir çalışır";
    else if (v < 1440) text = `Her ${(v/60).toFixed(1)} saatte bir çalışır`;
    else               text = `Her ${Math.round(v/1440)} günde bir çalışır`;
    document.getElementById("addSchIntervalPreview").textContent = "📌 " + text;
}

function addSchToggleActive() { addSchSetActiveVisual(!_addSchIsActive); }

function addSchSetActiveVisual(val) {
    _addSchIsActive = val;
    document.getElementById("addSchToggle").style.background = val ? "#28a745" : "#ccc";
    document.getElementById("addSchToggleDot").style.left    = val ? "22px" : "2px";
    document.getElementById("addSchToggleLabel").textContent = val ? "Aktif ✅" : "Pasif";
    document.getElementById("addSchToggleLabel").style.color = val ? "#28a745" : "#555";
}

async function saveAddSchConfig() {
    const scenarioId = document.getElementById("addSchScenarioSelect").value;
    if (!scenarioId) { toast("Lütfen bir senaryo seçin!", "error"); return; }

    const token           = localStorage.getItem("jwtToken");
    const scheduleMode    = document.getElementById("addSchIntervalSection").style.display !== "none" ? "INTERVAL" : "DAILY";
    const intervalMinutes = parseInt(document.getElementById("addSchIntervalInput").value) || 60;
    const dailyTime       = document.getElementById("addSchDailyInput").value || "03:00";

    const res = await fetch(`/api/schedules/${scenarioId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ scheduleMode, intervalMinutes, dailyTime, active: _addSchIsActive })
    });

    if (res.ok) {
        closeAddSchModal();
        toast(_addSchIsActive ? "✅ Zamanlama eklendi ve aktif" : "💾 Zamanlama eklendi (pasif)",
            _addSchIsActive ? "success" : "info");
        loadSchedules();
    } else {
        toast("Kaydetme başarısız! Durum: " + res.status, "error");
    }
}

// ==========================================
// YARDIMCI
// ==========================================
function formatDT(isoStr) {
    try { return new Date(isoStr).toLocaleString("tr-TR"); }
    catch { return isoStr; }
}

function escHtml(str) {
    return (str || "").replace(/'/g, "\\'");
}