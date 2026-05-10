document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) {
        window.location.href = "/Html/login.html";
        return;
    }

    let role = "";
    try {
        const p = JSON.parse(decodeURIComponent(
            atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
                .split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
        ));
        role = (p.role || "").toUpperCase();
    } catch(e) {
        window.location.href = "/Html/login.html";
        return;
    }

    if (role !== "ADMIN") {
        document.getElementById("statsRow").style.display  = "none";
        document.getElementById("tableCard").style.display = "none";
        document.getElementById("pageContent").innerHTML = `
            <div class="access-denied">
                <div class="icon">🚫</div>
                <h2>Erişim Engellendi</h2>
                <p>Bu sayfaya sadece <strong>ADMIN</strong> rolündeki kullanıcılar erişebilir.</p>
                <button onclick="history.back()"
                        style="padding:10px 24px;background:#1a1e24;color:#f39c12;
                               border:none;border-radius:6px;cursor:pointer;font-weight:700;font-size:14px;">
                    ← Geri Dön
                </button>
            </div>
        `;
        return;
    }

    loadUsers();
});

async function loadUsers() {
    const token = localStorage.getItem("jwtToken");
    const tbody = document.getElementById("permTableBody");
    tbody.innerHTML = `
        <tr>
            <td colspan="6" style="text-align:center;color:#999;padding:30px;">
                ⏳ Yükleniyor...
            </td>
        </tr>
    `;

    try {
        const res = await fetch("/api/chat/users", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (!res.ok) throw new Error("Kullanıcılar alınamadı — HTTP " + res.status);

        const users = await res.json();

        // İstatistikleri güncelle
        document.getElementById("statTotal").textContent  = users.length;
        document.getElementById("statAdmin").textContent  = users.filter(u => u.role === "ADMIN").length;
        document.getElementById("statTester").textContent = users.filter(u => u.role === "Tester").length;
        document.getElementById("statViewer").textContent = users.filter(u => u.role === "VIEWER" || u.role === "USER").length;

        tbody.innerHTML = "";

        if (users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" style="text-align:center;color:#999;padding:30px;">
                        Kayıtlı kullanıcı bulunamadı.
                    </td>
                </tr>`;
            return;
        }

        users.forEach((u, i) => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-weight:700;color:#888;">${i + 1}</td>
                <td style="font-weight:600;color:#1a1e24;">${u.username || "—"}</td>
                <td style="color:#555;font-size:13px;">${u.email}</td>
                <td>
                    <span class="role-badge role-${u.role}">
                        ${roleLabel(u.role)}
                    </span>
                </td>
                <td>
                    <select class="role-select" id="sel_${i}">
                        <option value="ADMIN" ${u.role==='ADMIN' ?'selected':''}>⭐ ADMIN</option>
                        <option value="USER"  ${u.role==='USER'  ?'selected':''}>👤 USER</option>
                    </select>
                </td>
                <td>
                    <button class="btn-save" onclick="saveRole('${u.email}', ${i})">
                        💾 Kaydet
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });

    } catch(e) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;color:#dc3545;padding:30px;">
                    ❌ ${e.message}
                </td>
            </tr>`;
    }
}

async function saveRole(email, index) {
    const token   = localStorage.getItem("jwtToken");
    const newRole = document.getElementById(`sel_${index}`).value;

    try {
        const res = await fetch("/api/auth/update-role", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ email: email, role: newRole })
        });

        if (res.ok) {
            if (typeof showModernToast === "function") {
                showModernToast(`✅ ${email} → ${roleLabel(newRole)} olarak güncellendi`, "success");
            }
            // Tabloyu yenile
            loadUsers();
        } else {
            const errText = await res.text();
            if (typeof showModernToast === "function") {
                showModernToast("❌ Güncelleme başarısız: " + errText, "error");
            }
        }
    } catch(e) {
        if (typeof showModernToast === "function") {
            showModernToast("❌ Bağlantı hatası: " + e.message, "error");
        }
    }
}

function roleLabel(role) {
    if (role === "ADMIN")  return "⭐ ADMIN";
    if (role === "Tester") return "🧪 Tester";
    if (role === "VIEWER") return "👁 VIEWER";
    return "👤 USER";
}