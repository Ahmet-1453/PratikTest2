document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) { window.location.href = "/Html/login.html"; return; }
    loadHistory();
});

async function runSelfTest() {
    const token  = localStorage.getItem("jwtToken");
    const btn    = document.getElementById("runBtn");
    const icon   = document.getElementById("btnIcon");
    const text   = document.getElementById("btnText");
    const steps  = document.getElementById("stepsWrap");
    const result = document.getElementById("resultBox");

    btn.disabled = true;
    icon.innerHTML = `<span class="spinner"></span>`;
    text.textContent = "Test çalışıyor...";
    result.style.display = "none";
    steps.style.display = "flex";

    const stepIds = ["step1", "step2", "step3", "step4"];
    stepIds.forEach(id => {
        const el = document.getElementById(id);
        el.className = "step-item";
        el.querySelector(".step-icon").textContent = "⏳";
    });

    for (let i = 0; i < stepIds.length; i++) {
        await delay(800);
        const el = document.getElementById(stepIds[i]);
        el.className = "step-item running";
        el.querySelector(".step-icon").textContent = "🔄";
    }

    try {
        const res = await fetch("/api/self-test/run", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();
        const isOk = data.status === "SUCCESS";

        stepIds.forEach(id => {
            const el = document.getElementById(id);
            el.className = isOk ? "step-item done" : "step-item error";
            el.querySelector(".step-icon").textContent = isOk ? "✅" : "❌";
        });

        result.className = "result-box " + (isOk ? "success" : "failed");
        result.style.display = "block";
        document.getElementById("resultTitle").textContent = isOk
            ? "✅ Self-Test BAŞARILI"
            : "❌ Self-Test BAŞARISIZ";
        document.getElementById("resultDetail").innerHTML = `
            <strong>Mesaj:</strong> ${data.message}<br>
            <strong>Süre:</strong> ${data.durationMs} ms<br>
            ${data.finalUrl ? `<strong>Final URL:</strong> ${data.finalUrl}<br>` : ""}
            ${data.error ? `<strong>Hata:</strong> ${data.error}<br>` : ""}
            <strong>Tarih:</strong> ${data.runAt}
        `;

        loadHistory();

    } catch (e) {
        stepIds.forEach(id => {
            const el = document.getElementById(id);
            el.className = "step-item error";
            el.querySelector(".step-icon").textContent = "❌";
        });
        result.className = "result-box failed";
        result.style.display = "block";
        document.getElementById("resultTitle").textContent = "❌ Bağlantı Hatası";
        document.getElementById("resultDetail").textContent = e.message;
    }

    btn.disabled = false;
    icon.textContent = "🚀";
    text.textContent = "Self-Test Başlat";
}

async function loadHistory() {
    const token = localStorage.getItem("jwtToken");
    const tbody = document.getElementById("histTableBody");

    try {
        const res = await fetch("/api/self-test/history", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const data = await res.json();

        if (!data || data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5"
                style="text-align:center;color:#999;padding:20px;">
                Henüz koşum yok.
            </td></tr>`;
            return;
        }

        tbody.innerHTML = "";
        data.forEach((item, i) => {
            const isOk = item.status === "SUCCESS";
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-weight:700;color:#888;">${i + 1}</td>
                <td style="color:#555;">${item.runAt || "-"}</td>
                <td>
                    <span class="${isOk ? 'badge-ok' : 'badge-err'}">
                        ${isOk ? "✅ BAŞARILI" : "❌ BAŞARISIZ"}
                    </span>
                </td>
                <td style="color:#555;">${item.durationMs || "-"} ms</td>
                <td style="color:#666;font-size:12px;max-width:300px;">
                    ${item.message || "-"}
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (e) {
        tbody.innerHTML = `<tr><td colspan="5"
            style="text-align:center;color:#dc3545;padding:20px;">
            Geçmiş yüklenemedi.
        </td></tr>`;
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}