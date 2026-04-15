window.onload = () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) window.location.href = "/Html/login.html";
};

// --- ARAYÜZ (UI) ANİMASYON VE ÇEKMECE KONTROLLERİ ---

// 1. Elemanları HTML'den yakalıyoruz
const viewTableBtn = document.getElementById("viewTableBtn");
const viewCanvasBtn = document.getElementById("viewCanvasBtn");
const toggleHighlight = document.getElementById("toggleHighlight");
const tableViewArea = document.getElementById("tableViewArea");
const canvasViewArea = document.getElementById("canvasViewArea");

const canvasPalette = document.getElementById("canvasPalette");
const closePaletteBtn = document.getElementById("closePaletteBtn");
const openPaletteBtn = document.getElementById("openPaletteBtn");

// 2. Işıklı (Raylı) Geçiş Mantığı
if (viewTableBtn && viewCanvasBtn) {
    viewTableBtn.addEventListener("click", () => {
        // Işığı Tablo butonunun altına (sola) kaydır
        toggleHighlight.style.transform = "translateX(0px)";
        toggleHighlight.style.width = "165px";

        // Yazı renklerini değiştir
        viewTableBtn.style.color = "#333";
        viewCanvasBtn.style.color = "#777";

        // Tabloyu göster, Diyagramı gizle
        tableViewArea.style.display = "block";
        canvasViewArea.style.display = "none";
    });

    viewCanvasBtn.addEventListener("click", () => {
        // Işığı Diyagram butonunun altına (sağa) kaydır
        // (165px Tablo butonunun genişliği)
        toggleHighlight.style.transform = "translateX(165px)";
        toggleHighlight.style.width = "175px";

        // Yazı renklerini değiştir
        viewCanvasBtn.style.color = "#333";
        viewTableBtn.style.color = "#777";

        // Diyagramı göster, Tabloyu gizle
        tableViewArea.style.display = "none";
        canvasViewArea.style.display = "block";
    });
}

// 3. Çekmeceyi Açıp Kapatma Mantığı
if (closePaletteBtn && openPaletteBtn) {
    closePaletteBtn.addEventListener("click", () => {
        // Paleti CSS ile ekranın soluna (görünmez alana) şutla
        canvasPalette.style.transform = "translateX(-100%)";

        // Yarım saniye sonra küçük "Araçları Aç" butonunu göster
        setTimeout(() => {
            openPaletteBtn.style.display = "block";
        }, 300);
    });

    openPaletteBtn.addEventListener("click", () => {
        // Küçük butonu gizle
        openPaletteBtn.style.display = "none";

        // Paleti eski yerine (sıfır noktasına) geri çağır
        canvasPalette.style.transform = "translateX(0)";
    });
}

// --- 4. SÜRÜKLE-BIRAK (DRAG & DROP) VE ÇİZGİ MOTORU ---

// Nodeları (vagonları) ve sırasını hafızada tutacağımız dizi
let canvasNodes = [];
let connections = [];
let isDraggingNode = false;
let currentDraggedNode = null;
let offsetX, offsetY;

let scale = 1;
let panX = 0; let panY = 0;
let isPanning = false;
let startPanX, startPanY;

const canvasInner = document.getElementById("canvasInner");
const canvasGrid = document.getElementById("canvasGrid");
const canvasContainer = document.getElementById("canvasNodesContainer");
const svgLines = document.getElementById("canvasLines");
const canvasArea = document.getElementById("canvasViewArea");
const paletteArea = document.getElementById("canvasPalette");
const fullScreenBtn = document.getElementById("fullScreenBtn");

// Tam Ekran Mantığı
if (fullScreenBtn) {
    fullScreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement) {
            canvasArea.requestFullscreen().catch(err => {
                showModernToast("Tam ekran desteklenmiyor", "error");
            });
            fullScreenBtn.innerText = "Kapat";
        } else {
            document.exitFullscreen();
            fullScreenBtn.innerText = "🔲 Tam Ekran";
        }
    });
}

// Zoom yakınlaştırma ve uzaklaştırma
canvasArea.addEventListener("wheel", (e) => {
    e.preventDefault();
    const zoomAmount = e.deltaY > 0 ? 0.9 : 1.1;
    scale *= zoomAmount;
    scale = Math.max(0.5, Math.min(scale, 2)); // 0.5x ile 2x arasında sınırla
    updateCanvasTransform();
});

// Pan (Ekranda sürükleyerek gezinme)
canvasArea.addEventListener("mousedown", (e) => {
    if (e.target === canvasArea || e.target === canvasGrid || e.button === 1) {
        isPanning = true;
        startPanX = e.clientX - panX;
        startPanY = e.clientY - panY;
        canvasArea.style.cursor = "grabbing";
    }
});

window.addEventListener("mousemove", (e) => {
   if (isPanning) {
       panX = e.clientX - startPanX;
       panY = e.clientY - startPanY;
       updateCanvasTransform();
   }
});

window.addEventListener("mouseup", () => {
   isPanning = false;
   canvasArea.style.cursor = "default";
});

function updateCanvasTransform() {
    canvasInner.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    canvasGrid.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
}

// 4.1 Paletten Malzemeyi Tutunca (Drag Start)
document.querySelectorAll(".palette-item").forEach(item => {
    item.addEventListener("dragstart", (e) => {
        // Hangi malzemeyi tuttuğumuzu aklımızda tutuyoruz
        e.dataTransfer.setData("actionType", item.getAttribute("data-action"));
        e.dataTransfer.setData("actionName", item.innerText);
    });
});

// 4.2 Canvas Üzerinde Gezinirken Drop'a İzin Ver
canvasArea.addEventListener("dragover", (e) => {
    e.preventDefault();
});

// 4.3 Malzemeyi Canvasa Bırakırken (Drop)
canvasArea.addEventListener("drop", (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("actionType");
    const name = e.dataTransfer.getData("actionName");

    // Çekmece açıkken yanlışlıkla çekmecenin altına bırakılmasını engelle (Görsel hata olmasın)
    if(paletteArea.style.transform !== "translateX(-100%)" && e.clientX < canvasArea.getBoundingClientRect().left + 280) {
        return;
    }

    if(type && name) {
        // Fare neredeyse vagonu tam oraya indir
        const rect = canvasArea.getBoundingClientRect();
        createCanvasNode(type, name, (e.clientX - rect.left - panX) / scale, (e.clientY - rect.top - panY) / scale);
    }
});

// 4.4 Yeni Vagon (Node) Oluşturma Fabrikası
function createCanvasNode(type, name, x, y) {
    const nodeId = "node_" + Date.now();
    const node = document.createElement("div");
    node.id = nodeId;
    node.className = "canvas-node";

    // Kutunun şık tasarımı
    node.style.cssText = `
        position: absolute; left: ${x}px; top: ${y}px; width: 230px; 
        background: white; border: 2px solid #333; border-radius: 8px; 
        box-shadow: 0 4px 10px rgba(0,0,0,0.15); user-select: none; z-index: 10;
    `;

    // 💡 İŞTE İSTEDİĞİN ÖZEL DİNAMİK İÇERİK!
    let inputsHTML = '';
    if (type === 'wait') {
        inputsHTML = `<input type="number" placeholder="Beklenecek Saniye (Örn: 3)" style="width: 100%; padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px; outline: none;">`;
    } else if (['click', 'hover', 'verifyElement', 'enter'].includes(type)) {
        inputsHTML = `<input type="text" placeholder="Hedef Element (ID/XPath)" style="width: 100%; padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px; outline: none;">`;
    } else if (type === 'goto') {
        inputsHTML = `<input type="text" placeholder="Gidilecek URL (https://...)" style="width: 100%; padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px; outline: none;">`;
    } else if (type === 'refresh') {
        inputsHTML = `<div style="font-size: 12px; color: #666; text-align: center; padding: 4px;">Hedef/Değer Gerekmez</div>`;
    } else {
        inputsHTML = `
            <input type="text" placeholder="Hedef (ID/XPath)" style="width: 100%; margin-bottom: 8px; padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px; outline: none;">
            <input type="text" placeholder="Girilecek Değer" style="width: 100%; padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px; outline: none;">
        `;
    }

    node.innerHTML = `
        <div class="node-port port-in" data-node="${nodeId}" title="Buraya bağla"></div>
        <div class="node-port port-out" data-node="${nodeId}" title="Buradan çek"></div>
        
        <div style="background: #333; color: white; padding: 8px 12px; border-radius: 5px 5px 0 0; font-weight: bold; display: flex; justify-content: space-between; font-size: 13px; cursor: grab;" class="node-header">
            <span>${name.split(' (')[0]}</span>
            <span style="color: #ff4d4d; cursor: pointer;" onclick="deleteCanvasNode('${nodeId}')">✖</span>
        </div>
        <div style="padding: 10px;">
            ${inputsHTML}
        </div>
    `;

    // Vagonu Sürükleme Mantığı (Sadece siyah başlıktan tutarak sürüklenir)
    const header = node.querySelector('.node-header');
    header.addEventListener("mousedown", (e) => {
        if(e.target.tagName === "SPAN" && e.target.innerText === "✖") return; // Kapatmaya basıldıysa iptal
        isDraggingNode = true;
        currentDraggedNode = node;
        offsetX = (e.clientX - node.getBoundingClientRect().left) / scale
        offsetY = (e.clientY - node.getBoundingClientRect().top) / scale;
        header.style.cursor = "grabbing";
    });

    canvasContainer.appendChild(node);

    // Hafızaya kaydet
    canvasNodes.push({ id: nodeId, type: type, element: node });

    // Yeni vagon geldi, çizgileri yeniden çek!
    setupPorts(nodeId);
}

// 4.5 Vagonu Ekran İçinde Kaydırma
document.addEventListener("mousemove", (e) => {
    if (!isDraggingNode || !currentDraggedNode) return;
    const rect = canvasArea.getBoundingClientRect();

    let newX = (e.clientX - rect.left) / scale - offsetX;
    let newY = (e.clientY - rect.top) / scale - offsetY;

    currentDraggedNode.style.left = `${newX}px`;
    currentDraggedNode.style.top = `${newY}px`;


    drawConnections();
});

document.addEventListener("mouseup", () => {
    if (currentDraggedNode) currentDraggedNode.querySelector('.node-header').style.cursor = "grab";
    isDraggingNode = false;
    currentDraggedNode = null;
})

let isConnecting = false;
let startNodeId = null;
let tempLine = document.createElementNS("http://www.w3.org/2000/svg", "path");
tempLine.setAttribute("fill", "none");
tempLine.setAttribute("stroke", "#adb5bd");
tempLine.setAttribute("stroke-width", "3");
tempLine.setAttribute("stroke-dasharray", "4,4");

function setupPorts(nodeId) {
    const node = document.getElementById(nodeId);
    const outPort = node.querySelector(".port-out");
    const inPort = node.querySelector(".port-in");

    //Sağ prizden(Çıkış) kablo çekmeye başla
    outPort.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        isConnecting = true;
        startNodeId = nodeId;
        svgLines.appendChild(tempLine);
    });

    //Sol prize gelince kabloyu oraya bağla
    inPort.addEventListener("mouseup", (e) => {
        e.stopPropagation();
        if (isConnecting && startNodeId && startNodeId !== nodeId) {
        // Bağlantıyı kaydet
            const exists = connections.some(c => c.from === startNodeId && c.to === nodeId);
            if (!exists) {
                connections.push({ from: startNodeId, to: nodeId });
                drawConnections();
            }
        }
    })
}

// Kablo çekerken farenin ucunda çizgi çıksın
document.addEventListener('mousemove', (e) => {
    if (isConnecting && startNodeId) {
        const startNode = document.getElementById(startNodeId)
        if (!startNode) return;

        const parentRect = canvasInner.getBoundingClientRect();
        const startRect = startNode.getBoundingClientRect();

        // Prizin ortasını bul
        const x1 = (startRect.right - parentRect.left) / scale;
        const y1 = (startRect.top - parentRect.top + startRect.height / 2) / scale;
        const x2 = (e.clientX - parentRect.left) / scale;
        const y2 = (e.clientY - parentRect.top) / scale;

        const cp1x = x1 + Math.max((x2 - x1) / 2, 50);
        tempLine.setAttribute("d", `M ${x1} ${y1} C ${cp1x} ${y1}, ${cp1x} ${y2}, ${x2} ${y2}`);
    }
});

// Fareyi boşluğa bırakırsak kablo çekme iptal olsun
document.addEventListener("mouseup", () => {
    if (isConnecting) {
        isConnecting = false;
        startNodeId = null;
        if (tempLine.parentNode) tempLine.parentNode.removeChild(tempLine);
    }
});

// 4.6 Vagonları Birbirine Bağlayan Raylar (N8N tarzı Bezier Kavisleri)
function drawConnections() {
    // Mevcut çizgileri temizle ama tempLine'a dokunma
    Array.from(svgLines.children).forEach(child => {
        if(child !== tempLine) svgLines.removeChild(child);
    });

    connections.forEach(conn => {
        const nodeA = document.getElementById(conn.from);
        const nodeB = document.getElementById(conn.to);

        if(nodeA && nodeB) {
            const parentRect = canvasInner.getBoundingClientRect();
            const rectA = nodeA.getBoundingClientRect();
            const rectB = nodeB.getBoundingClientRect();

            // Portların koordinatlarını hesapla
            const x1 = (rectA.right - parentRect.left) / scale;
            const y1 = (rectA.top - parentRect.top + rectA.height / 2) / scale;
            const x2 = (rectB.left - parentRect.left) / scale;
            const y2 = (rectB.top - parentRect.top + rectB.height / 2) / scale;

            const cp1x = x1 + Math.max((x2 - x1) / 2, 50);
            const pathData = `M ${x1} ${y1} C ${cp1x} ${y1}, ${cp1x} ${y2}, ${x2} ${y2}`;

            const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
            path.setAttribute("d", pathData);
            path.setAttribute("fill", "none");
            path.setAttribute("stroke", "#f39c12");
            path.setAttribute("stroke-width", "3");
            path.setAttribute("class", "animated-line"); // Hareketli Karınca Efekti!

            // Çizgiye tıklanınca bağlantıyı silme özelliği
            path.style.cursor = "pointer";
            path.addEventListener("dblclick", () => {
                connections = connections.filter(c => !(c.from === conn.from && c.to === conn.to));
                drawConnections();
            });

            svgLines.appendChild(path);
        }
    });
}

// 4.7 Vagon Silme (Aradan vagon çıkarsa bağları onarır)
window.deleteCanvasNode = function(id) {
    document.getElementById(id)?.remove();
    canvasNodes = canvasNodes.filter(n => n.id !== id);
    drawLines();
};


const logoutBtn = document.getElementById("logoutBtn");
if(logoutBtn) {
    logoutBtn.onclick = () => {
        localStorage.removeItem("jwtToken");
        window.location.href = "/Html/login.html";
    };
}

const addStepBtn = document.getElementById("addStepBtn");
const stepsTableBody = document.getElementById("stepsTableBody");

if(addStepBtn) {
    addStepBtn.addEventListener("click", () => {
        const newRow = document.createElement("tr");
        newRow.style.borderBottom = "1px solid #ddd";

        newRow.innerHTML = `
            <td style="padding: 10px; width: 25%;">
                <select class="action-type" style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #ccc; font-weight: bold; color: #333;">
                    <option value="">Seçiniz...</option>
                    <optgroup label="Navigasyon (Sayfa İşlemleri)">
                        <option value="goto">Adrese Git (Go to URL)</option>
                        <option value="refresh">Sayfayı Yenile (Refresh)</option>
                    </optgroup>
                    <optgroup label="Etkileşim (Kullanıcı Hareketleri)">
                        <option value="click">Tıkla (Click)</option>
                        <option value="type">Metin Gir (Type / SendKeys)</option>
                        <option value="enter">Enter Tuşuna Bas (Press Enter)</option>
                        <option value="select">Açılır Listeden Seç (Select)</option>
                        <option value="hover">Üzerine Gel (Mouse Hover)</option>
                    </optgroup>
                    <optgroup label="Doğrulama ve Bekleme (Validasyon Amaçlı İşlemler)">
                        <option value="verifyText">Metni Doğrula (Verify Text)</option>
                        <option value="verifyElement">Element Var Mı? (Verify Element Present)</option>
                        <option value="wait">Bekle (Pause / Wait)</option>
                    </optgroup>
                </select>
            </td>
            <td style="padding: 10px; width: 35%;">
                <input type="text" class="action-target" placeholder="Hedef (Önce Aksiyon Seçin)" style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #ccc; transition: all 0.3s;">
            </td>
            <td style="padding: 10px; width: 30%;">
                <input type="text" class="action-value" placeholder="Değer (Önce Aksiyon Seçin)" style="width: 100%; padding: 8px; border-radius: 4px; border: 1px solid #ccc; transition: all 0.3s;">
            </td>
            <td style="padding: 10px; width: 10%; text-align: center;">
                <button class="delete-btn" style="background-color: #dc3545; color: white; border: none; padding: 6px 10px; border-radius: 4px; cursor: pointer;">Sil</button>
            </td>
        `;

        stepsTableBody.appendChild(newRow);

        const actionSelect = newRow.querySelector(".action-type");
        const targetInput = newRow.querySelector(".action-target");
        const valueInput = newRow.querySelector(".action-value");

        actionSelect.addEventListener("change", function() {
            const action = this.value;
            targetInput.disabled = false;
            valueInput.disabled = false;
            targetInput.style.backgroundColor = "#fff";
            valueInput.style.backgroundColor = "#fff";

            switch(action) {
                case "goto":
                    targetInput.placeholder = "Örn: https://www.google.com";
                    valueInput.placeholder = "Gerekmez";
                    valueInput.disabled = true;
                    valueInput.style.backgroundColor = "#e9ecef";
                    break;
                case "refresh":
                    targetInput.placeholder = "Gerekmez";
                    valueInput.placeholder = "Gerekmez";
                    targetInput.disabled = true;
                    valueInput.disabled = true;
                    targetInput.style.backgroundColor = "#e9ecef";
                    valueInput.style.backgroundColor = "#e9ecef";
                    break;
                case "click":
                case "hover":
                case "verifyElement":
                    targetInput.placeholder = "Örn: #loginBtn veya //button[@id='loginBtn']";
                    valueInput.placeholder = 'Gerekmez';
                    valueInput.disabled = true;
                    valueInput.style.backgroundColor = "#e9ecef";
                    break;
                case "type":
                    targetInput.placeholder = "Nereye yazılacak? (ID/XPath)";
                    valueInput.placeholder = "Yazılacak metin (Örn: admin)";
                    break;
                case "select":
                    targetInput.placeholder = "Liste nerede? (ID/XPath)";
                    valueInput.placeholder = "Seçilecek seçenek (Örn: Turkey)";
                    break;
                case "verifyText":
                    targetInput.placeholder = "Neresi kontrol edilecek? (ID/XPath)";
                    valueInput.placeholder = "Beklenen metin (Örn: Başarılı)";
                    break;
                case "wait":
                    targetInput.placeholder = "Kaç saniye beklenecek? (Örn: 3)";
                    valueInput.placeholder = "Gerekmez";
                    valueInput.disabled = true;
                    valueInput.style.backgroundColor = "#e9ecef";
                    break;
                case "enter":
                    targetInput.placeholder = "Hangi kutuda Enter'a basılacak? (ID/XPath)";
                    valueInput.placeholder = "Gerekmez";
                    valueInput.disabled = true;
                    valueInput.style.backgroundColor = "#e9ecef";
                    break;
                default:
                    targetInput.placeholder = "Hedef (Element ID/XPath)";
                    valueInput.placeholder = "Değer (Girilecek Metin)";
            }
        });

        newRow.querySelector(".delete-btn").addEventListener("click", async function() {
            const isConfirmed = await showModernConfirm("Bu Test Adımını Silmek İstediğinize Emin Misiniz?");
            if (isConfirmed) {
                newRow.remove();
                showModernToast("Adım Başarıyla Silindi.","success");
            }
        });
    });

    addStepBtn.click();
}

const saveScenarioBtn = document.getElementById("saveScenarioBtn");
if(saveScenarioBtn) {
    saveScenarioBtn.addEventListener("click", async () => {
        const scenarioName = document.getElementById("scenarioName").value.trim();
        const feedbackBox = document.getElementById("feedbackBox");

        const showMessage = (mesaj, isError) => {
            feedbackBox.style.display = "block";
            feedbackBox.style.padding = "10px";
            feedbackBox.style.borderRadius = "5px";
            feedbackBox.style.marginBottom = "15px";
            feedbackBox.style.fontWeight = "bold";
            feedbackBox.style.color = isError ? "#721c24" : "#155724";
            feedbackBox.style.backgroundColor = isError ? "#f8d7da" : "#d4edda";
            feedbackBox.innerText = mesaj;
        };

        if (!scenarioName) return showMessage("Hata: Lütfen senaryo için bir isim belirleyin!", true);

        const rows = document.querySelectorAll("#stepsTableBody tr");
        if (rows.length === 0) return showMessage("Hata: Senaryoya en az bir test adımı eklemelisiniz!", true);

        const stepsArray = [];
        for (let i = 0; i < rows.length; i++) {
            const actionType = rows[i].querySelector(".action-type").value;
            const actionTarget = rows[i].querySelector(".action-target").value.trim();
            const actionValue = rows[i].querySelector(".action-value").value.trim();

            if (!actionType) return showMessage(`Hata: ${i + 1}. adımda "Aksiyon Tipi" boş bırakılamaz!`, true);
            if (!rows[i].querySelector(".action-target").disabled && !actionTarget) return showMessage(`Hata: ${i + 1}. adımda "Hedef" alanı boş bırakılamaz!`, true);

            stepsArray.push({
                stepOrder: i + 1, action: actionType, target: actionTarget, value: actionValue
            });
        }

        try {
            const token = localStorage.getItem("jwtToken");

            // GÜVENLİK YAMASI 1: Token kontrolü
            if (!token) {
                showMessage("Oturum bulunamadı. Giriş sayfasına yönlendiriliyorsunuz...", true);
                setTimeout(() => window.location.href = "/Html/login.html", 300);
                return;
            }

            const response = await fetch("/api/scenarios/create", {
                method: "POST",
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
                body: JSON.stringify({ scenarioName: scenarioName, steps: stepsArray })
            });

            // GÜVENLİK YAMASI 2: 401/403 Kontrolü
            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("jwtToken");
                showMessage("Oturum süresi doldu. Lütfen tekrar giriş yapın.", true);
                setTimeout(() => window.location.href = "/Html/login.html", 300);
                return;
            }

            if (response.ok) {
                showMessage("Harika! Senaryo başarıyla veritabanına kaydedildi.", false);
                setTimeout(() => window.location.reload(), 2000);
            } else {
                const errorText = await response.text().catch(() => "");
                showMessage(`Kayıt başarısız! Sunucu bu senaryoyu reddetti. (HTTP ${response.status})${errorText ? " - " + errorText : ""}`, true);
            }
        } catch (error) {
            showMessage("Kritik Hata: Sunucuya bağlanılamadı!", true);
        }
    });
}

async function loadSavedScenarios() {
    const tableBody = document.getElementById("savedScenariosTableBody");
    if(!tableBody) return;

    const token = localStorage.getItem("jwtToken");

    try {
        if (!token) {
            tableBody.innerHTML = `<tr><td colspan="4" style="padding: 15px; text-align: center; color: #dc3545;">Oturum bulunamadı. Giriş sayfasına yönlendiriliyorsunuz...</td></tr>`;
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        const response = await fetch("/api/scenarios/list",{
            method: "GET", headers: {"Authorization": `Bearer ${token}` }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("jwtToken");
            tableBody.innerHTML = `<tr><td colspan="4" style="padding: 15px; text-align: center; color: #dc3545;">Oturum süresi doldu. Giriş sayfasına yönlendiriliyorsunuz...</td></tr>`;
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        if (response.ok) {
            const raw = await response.text();
            let scenarios = [];
            try {
                scenarios = raw ? JSON.parse(raw) : [];
            } catch(e) {
                console.error("JSON Hatası! API'den geçersiz veri geldi:", raw);
                scenarios = [];
            }

            tableBody.innerHTML = "";

            if (scenarios.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="4" style="padding: 15px; text-align: center; color: #666;">Henüz kaydedilmiş bir senaryo bulunmamaktadır.</td></tr>`;
                return;
            }

            scenarios.forEach(scenario => {
                const tr = document.createElement("tr");
                tr.style.borderBottom = "1px solid #eee";

                const idCell = document.createElement("td");
                idCell.style.cssText = "padding: 12px; font-weight: bold; color: #555;";
                idCell.textContent = "#" + scenario.id;
                tr.appendChild(idCell);

                const nameCell = document.createElement("td");
                nameCell.style.cssText = "padding: 12px; color: #333;";
                nameCell.textContent = scenario.scenarioName;
                tr.appendChild(nameCell);

                const stepsCell = document.createElement("td");
                stepsCell.style.cssText = "padding: 12px; color: #007bff; font-weight: bold;";
                const stepBtn = document.createElement("button");
                const stepCount = Array.isArray(scenario.steps) ? scenario.steps.length : 0;
                stepBtn.innerHTML = `⚙️ ${stepCount} Adım (Düzenle)`;
                stepBtn.style.cssText = "background: #1a1e24; color: #f39c12; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 13px;";
                stepBtn.onclick = () => openStepModal(scenario.id, scenario.scenarioName);

                stepsCell.appendChild(stepBtn);
                tr.appendChild(stepsCell);

                const actionCell = document.createElement("td");
                actionCell.style.cssText = "padding: 12px;";

                const statusBadge = document.createElement("span");
                statusBadge.textContent = "Hazır";
                statusBadge.style.cssText = "background-color: #28a745; color: white; padding: 4px 8px; border-radius: 12px; font-size: 12px; margin-right: 5px;";
                actionCell.appendChild(statusBadge);

                const runBtn = document.createElement("button");
                runBtn.textContent = "▶ Çalıştır";
                runBtn.style.cssText = "background-color: #007bff; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px; margin-right: 5px;";
                runBtn.addEventListener("click", () => runScenario(scenario.id));
                actionCell.appendChild(runBtn);

                const deleteBtn = document.createElement("button");
                deleteBtn.textContent = "Sil";
                deleteBtn.style.cssText = "background-color: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 12px;";
                deleteBtn.addEventListener("click", () => deleteScenario(scenario.id));
                actionCell.appendChild(deleteBtn);

                tr.appendChild(actionCell);
                tableBody.appendChild(tr);
            });
        } else {
            tableBody.innerHTML = `<tr><td colspan="4" style="padding: 15px; text-align: center; color: #dc3545;">Senaryolar yüklenemedi (HTTP ${response.status}).</td></tr>`;
        }
    }catch (error) {
        tableBody.innerHTML = `<tr><td colspan="4" style="padding: 15px; text-align: center; color: #dc3545;">Kayıtlı senaryolar yüklenirken hata oluştu.</td></tr>`;
    }
}
loadSavedScenarios();

function showModernToast(message, type = "info") {
    const toast = document.createElement("div");
    const bgColor = type === "success" ? "#28a745" : type === "error" ? "#dc3545" : "#007bff";

    toast.style.cssText = `
        position: fixed; top: 20px; right: -300px; z-index: 9999;
        background: ${bgColor}; color: white; padding: 15px 20px;
        border-radius: 5px; box-shadow: 0 4px 10px rgba(0,0,0,0.2);
        font-family: 'Inter', sans-serif; font-size: 14px; font-weight: bold;
        transition: right 0.4s ease-in-out, opacity 0.4s; opacity: 1; white-space: pre-line;
    `;
    toast.innerText = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.style.right = "20px", 10);
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 400);
    }, 4500);
}

function showModernConfirm(message) {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.6); z-index: 10000;
            display: flex; justify-content: center; align-items: center;
            opacity: 0; transition: opacity 0.2s;
        `;

        const modal = document.createElement("div");
        modal.style.cssText = `
            background: white; padding: 25px 30px; border-radius: 8px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3); text-align: center;
            font-family: 'Inter', sans-serif; min-width: 320px;
            transform: scale(0.8); transition: transform 0.2s;
        `;

        const text = document.createElement("p");
        text.innerText = message;
        text.style.cssText = "margin-bottom: 20px; color: #333; font-weight: 600; font-size: 16px;";

        const btnCancel = document.createElement("button");
        btnCancel.innerText = "İptal";
        btnCancel.style.cssText = "padding: 8px 15px; margin-right: 10px; border: none; border-radius: 4px; cursor: pointer; background: #6c757d; color: white; font-weight: bold;";

        const btnConfirm = document.createElement("button");
        btnConfirm.innerText = "Onayla";
        btnConfirm.style.cssText = "padding: 8px 15px; border: none; border-radius: 4px; cursor: pointer; background: #dc3545; color: white; font-weight: bold;";

        btnCancel.onclick = () => { closeDialog(); resolve(false); };
        btnConfirm.onclick = () => { closeDialog(); resolve(true); };

        function closeDialog() {
            overlay.style.opacity = "0";
            modal.style.transform = "scale(0.8)";
            setTimeout(() => document.body.removeChild(overlay), 200);
        }

        modal.append(text, btnCancel, btnConfirm);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        setTimeout(() => { overlay.style.opacity = "1"; modal.style.transform = "scale(1)"; }, 10);
    });
}

async function deleteScenario(id) {
    const isConfirmed = await showModernConfirm("Bu senaryoyu silmek istediğinize emin misiniz?");
    if (!isConfirmed) return;

    const token = localStorage.getItem("jwtToken");

    // GÜVENLİK YAMASI 3: Delete Token ve 401/403 Kontrolü
    if (!token) {
        showModernToast("Oturum bulunamadı. Giriş sayfasına yönlendiriliyorsunuz...", "error");
        setTimeout(() => window.location.href = "/Html/login.html", 300);
        return;
    }

    try {
        const response = await fetch(`/api/scenarios/delete/${id}`, {
            method: "DELETE", headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("jwtToken");
            showModernToast("Oturum süresi doldu. Lütfen tekrar giriş yapın.", "error");
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        if (response.ok) {
            showModernToast("Senaryo başarıyla silindi.", "success");
            loadSavedScenarios();
        } else {
            showModernToast("Silme işlemi başarısız oldu.", "error");
        }
    } catch (error) {
        showModernToast("Kritik Hata: Sunucuya bağlanılamadı.", "error");
    }
}

async function runScenario(id) {
    const token = localStorage.getItem("jwtToken");

    // GÜVENLİK YAMASI 4: Run Token ve 401/403 Kontrolü
    if (!token) {
        showModernToast("Oturum bulunamadı. Giriş sayfasına yönlendiriliyorsunuz...", "error");
        setTimeout(() => window.location.href = "/Html/login.html", 300);
        return;
    }

    showModernToast(`#${id} numaralı senaryo başlatılıyor...\nArka planda test motoru (Chrome) ayağa kalkacak, bekleyiniz.`, "info");

    try {
        const response = await fetch(`/api/scenarios/run/${id}`, {
            method: "POST", headers: { "Authorization": `Bearer ${token}` }
        });

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("jwtToken");
            showModernToast("Oturum süresi doldu. Lütfen tekrar giriş yapın.", "error");
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        if (response.ok) {
            const resultMessage = await response.text();
            showModernToast(`TEST SONUCU:\n${resultMessage}`, "success");
        } else {
            const errorText = await response.text().catch(() => "");
            showModernToast(`Sunucu Hatası (${response.status}):\n${errorText || "Test başlatılamadı."}`, "error");
        }
    } catch (error) {
        showModernToast("Kritik Hata: Test motoruna ulaşılamadı!", "error");
    }
}

let currentScenarioId = null;
let draggedItem = null;

const stepModalHTML = `
<style>
#stepModalOverlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: none; align-items: center; justify-content: center; z-index: 1050; backdrop-filter: blur(3px); }
#stepModalOverlay.active { display: flex; }
.step-modal { background: #fff; width: 850px; max-width: 95%; max-height: 85vh; border-radius: 8px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.2); font-family: 'Inter', sans-serif; }
.step-header { padding: 15px 20px; background: #f8f9fa; border-bottom: 1px solid #ddd; display: flex; justify-content: space-between; align-items: center; }
.step-body { padding: 20px; overflow-y: auto; flex-grow: 1; }
.step-footer { padding: 15px 20px; background: #f8f9fa; border-top: 1px solid #ddd; text-align: right; }
.step-row { display: grid; grid-template-columns: 30px 1.5fr 2fr 2fr auto; gap: 10px; margin-bottom: 10px; padding: 10px; background: #f8f9fa; border: 1px solid #eee; border-radius: 4px; align-items: center; transition: background 0.2s; }
.step-row.dragging { opacity: 0.5; background: #e9ecef; }
.drag-handle { cursor: grab; font-size: 18px; color: #adb5bd; text-align: center; }
.drag-handle:active { cursor: grabbing; }
.row-actions { display: flex; gap: 5px; }
.step-row input, .step-row select { padding: 8px; border: 1px solid #ccc; border-radius: 4px; width: 100%; box-sizing: border-box; outline: none; }
.step-row input:focus, .step-row select:focus { border-color: #f39c12; }
</style>
<div id="stepModalOverlay">
    <div class="step-modal">
        <div class="step-header">
            <h3 id="stepModalTitle" style="margin:0; font-size: 18px; color:#333;">Adımlar</h3>
            <button onclick="closeStepModal()" style="border:none; background:none; font-size:24px; cursor:pointer; color:#666;">&times;</button>
        </div>
        <div class="step-body" id="stepModalBody"></div>
        <div class="step-footer">
            <button onclick="addStepRow()" style="background:#28a745; color:#fff; border:none; padding:8px 15px; border-radius:4px; cursor:pointer; float:left; font-weight:bold;">+ Yeni Adım</button>
            <button onclick="closeStepModal()" style="background:#6c757d; color:#fff; border:none; padding:8px 15px; border-radius:4px; cursor:pointer; margin-right:10px; font-weight:bold;">İptal</button>
            <button onclick="saveSteps()" id="saveBtn" style="background:#f39c12; color:#fff; border:none; padding:8px 20px; border-radius:4px; cursor:pointer; font-weight:bold;">Kaydet</button>
        </div>
    </div>
</div>
`;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (!document.getElementById('stepModalOverlay')) document.body.insertAdjacentHTML('beforeend', stepModalHTML);
    });
} else {
    if (!document.getElementById('stepModalOverlay')) document.body.insertAdjacentHTML('beforeend', stepModalHTML);
}

async function openStepModal(id, name){
    currentScenarioId = id;
    document.getElementById('stepModalTitle').innerText = `${name} - Adım Düzenleyici`;
    document.getElementById('stepModalOverlay').classList.add('active');

    const body = document.getElementById('stepModalBody');
    body.innerHTML = `<div style="text-align: center; padding: 20px; font-weight: bold; color: #666 ">⏳ Adımlar çekiliyor...</div>`;

    try {
        const token = localStorage.getItem("jwtToken");

        // GÜVENLİK YAMASI 5: Modal Token ve 401/403 Kontrolü
        if (!token) {
            body.innerHTML = '<div style="color:red; text-align:center; padding: 20px;">Hata: Oturum bulunamadı!</div>';
            setTimeout(() => window.location.href = "/Html/login.html", 1000);
            return;
        }

        const response = await fetch(`/api/scenarios/${id}`, { headers: { "Authorization": `Bearer ${token}` }});

        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem("jwtToken");
            body.innerHTML = '<div style="color:red; text-align:center; padding: 20px;">Oturum süresi doldu!</div>';
            setTimeout(() => window.location.href = "/Html/login.html", 1000);
            return;
        }

        if (response.ok) {
            const data = await response.json();
            drawSteps(data.steps || []);
        } else {
            body.innerHTML = '<div style="color:red; text-align:center; padding: 20px;">Hata: Adımlar bulunamadı!</div>';
        }
    }catch (err) {
        body.innerHTML = '<div style="color:red; text-align:center; padding: 20px;">Hata: Sunucuya bağlanılamadı!</div>';
    }
}

function drawSteps(steps) {
    const body = document.getElementById('stepModalBody');
    body.innerHTML = `
    <div style="display: grid; grid-template-columns: 30px 1.5fr 2fr 2fr auto; gap: 10px; margin-bottom: 5px; padding: 0 10px; font-weight: bold; font-size: 13px; color: #555;">
        <div></div> <div>Aksiyon Tipi</div><div>Hedef (ID/XPath/URL)</div><div>Değer (Metin)</div><div>İşlem</div>
    </div>
    <div id="stepRowsContainer"></div>
    `;

    const container = document.getElementById('stepRowsContainer');
    if (!container.hasListener) {
        container.addEventListener('click', handleStepRowActions);
        container.addEventListener('change', handleActionChange);
        container.hasListener = true;
    }

    if (steps.length === 0) addStepRow();
    else steps.forEach(step => container.insertAdjacentHTML('beforeend', getRowHTML(step)));

    document.querySelectorAll('#stepRowsContainer .step-row').forEach(row => applySmartUI(row));
}

function applySmartUI(row) {
    const actionSelect = row.querySelector('.s-action');
    const targetInput = row.querySelector('.s-target');
    const valueInput = row.querySelector('.s-value');
    if (!actionSelect || !targetInput || !valueInput) return;
    updateInputStates(actionSelect.value, targetInput, valueInput);
}

function updateInputStates(action, targetInput, valueInput) {
    targetInput.disabled = false; valueInput.disabled = false;
    targetInput.style.backgroundColor = '#fff'; valueInput.style.backgroundColor = '#fff';

    switch(action) {
        case 'goto':
            targetInput.placeholder = 'Örn: https://www.google.com'; valueInput.placeholder = 'Gerekmez';
            valueInput.disabled = true; valueInput.style.backgroundColor = '#e9ecef'; break;
        case 'refresh':
            targetInput.placeholder = 'Gerekmez'; valueInput.placeholder = 'Gerekmez';
            targetInput.disabled = true; valueInput.disabled = true;
            targetInput.style.backgroundColor = '#e9ecef'; valueInput.style.backgroundColor = '#e9ecef'; break;
        case 'click': case 'hover': case 'verifyElement':
            targetInput.placeholder = "Örn: #loginBtn"; valueInput.placeholder = "Gerekmez";
            valueInput.disabled = true; valueInput.style.backgroundColor = "#e9ecef"; break;
        case 'type':
            targetInput.placeholder = 'Nereye yazılacak? (ID/XPath)'; valueInput.placeholder = 'Yazılacak metin'; break;
        case 'select':
            targetInput.placeholder = 'Liste nerede? (ID/XPath)'; valueInput.placeholder = 'Seçilecek seçenek'; break;
        case 'verifyText':
            targetInput.placeholder = 'Neresi kontrol edilecek? (ID/XPath)'; valueInput.placeholder = 'Beklenen metin'; break;
        case 'wait':
            targetInput.placeholder = 'Kaç saniye beklenecek? (Örn: 3)'; valueInput.placeholder = 'Gerekmez';
            valueInput.disabled = true; valueInput.style.backgroundColor = '#e9ecef'; break;
        case 'enter':
            targetInput.placeholder = 'Hangi kutuda Enter basılacak?'; valueInput.placeholder = 'Gerekmez';
            valueInput.disabled = true; valueInput.style.backgroundColor = '#e9ecef'; break;
        default:
            targetInput.placeholder = 'Hedef (Element ID/XPath)'; valueInput.placeholder = 'Değer (Girilecek Metin)';
    }
}

function handleActionChange(e) {
    if (e.target.classList.contains('s-action')) applySmartUI(e.target.closest('.step-row'));
}

function handleStepRowActions(e) {
    const btnInsert = e.target.closest('button.btn-insert');
    const btnDelete = e.target.closest('button.btn-delete');

    if (btnInsert) {
        e.preventDefault();
        const row = e.target.closest('.step-row');
        if (row) {
            row.insertAdjacentHTML('afterend', getRowHTML({action:'', target:'', value:'', id:''}));
            applySmartUI(row.nextElementSibling);
        }
    } else if (btnDelete) e.target.closest('.step-row').remove();
}

function addStepRow() {
    const container = document.getElementById('stepRowsContainer');
    if (container) {
        container.insertAdjacentHTML('beforeend', getRowHTML({action:'', target:'', value:'', id:''}));
        applySmartUI(container.lastElementChild);
    }
}

// GÜVENLİK YAMASI 6: XSS Önleyici Metot ve Entegrasyonu
function escapeHtmlAttr(value = "") {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function getRowHTML(step) {
    const safeId = Number.isFinite(Number(step.id)) ? Number(step.id) : "";
    const safeTarget = escapeHtmlAttr(step.target || "");
    const safeValue = escapeHtmlAttr(step.value || "");
    return `
    <div class="step-row" data-id="${safeId}" draggable="true" 
         ondragstart="handleDragStart(event)" ondragend="handleDragEnd(event)" 
         ondragover="handleDragOver(event)" ondrop="handleDrop(event)">
        <div class="drag-handle" title="Kaydırmak için sürükleyin">☰</div>
        <select class="s-action">
            <option value="">Seçiniz...</option>
            <optgroup label="Navigasyon">
                <option value="goto" ${step.action==='goto'?'selected':''}>Adrese Git</option>
                <option value="refresh" ${step.action==='refresh'?'selected':''}>Yenile</option>
            </optgroup>
            <optgroup label="Etkileşim">
                <option value="click" ${step.action==='click'?'selected':''}>Tıkla</option>
                <option value="type" ${step.action==='type'?'selected':''}>Metin Gir</option>
                <option value="enter" ${step.action==='enter'?'selected':''}>Enter'a Bas</option>
                <option value="select" ${step.action==='select'?'selected':''}>Seç</option>
                <option value="hover" ${step.action==='hover'?'selected':''}>Üzerine Gel</option>
            </optgroup>
            <optgroup label="Doğrulama">
                <option value="verifyText" ${step.action==='verifyText'?'selected':''}>Metni Doğrula</option>
                <option value="verifyElement" ${step.action==='verifyElement'?'selected':''}>Element Doğrula</option>
                <option value="wait" ${step.action==='wait'?'selected':''}>Bekle</option>
            </optgroup>
        </select>
        <input type="text" class="s-target" value="${safeTarget}" placeholder="Hedef element veya URL">
        <input type="text" class="s-value" value="${safeValue}" placeholder="Girilecek değer">
        <div class="row-actions">
            <button type="button" class="btn-insert" title="Altına yeni adım ekle" style="background:#17a2b8; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer; font-weight:bold;">➕</button>
            <button type="button" class="btn-delete" title="Bu adımı sil" style="background:#dc3545; color:white; border:none; padding:8px 12px; border-radius:4px; cursor:pointer; font-weight:bold;">🗑️</button>
        </div>
    </div>`;
}

function closeStepModal() {
    document.getElementById('stepModalOverlay').classList.remove('active');
    currentScenarioId = null;
}

async function saveSteps(){
    if (!currentScenarioId) return;
    const rows = document.querySelectorAll('#stepRowsContainer .step-row');
    const steps = [];

    rows.forEach((row, index) => {
        const idVal = row.getAttribute('data-id');
        const actionEl = row.querySelector('.s-action');
        const targetEl = row.querySelector('.s-target');
        const valueEl = row.querySelector('.s-value');
        steps.push({
            id: (idVal && idVal !== "null" && idVal !== "") ? parseInt(idVal) : null,
            stepOrder: index + 1,
            action: actionEl ? actionEl.value.trim() : "",
            target: targetEl ? targetEl.value.trim() : "",
            value: valueEl ? valueEl.value.trim() : ""
        });
    });

    if (steps.some(s => !s.action)) {
        showModernToast("Hata: Aksiyon tipi boş olan adımlar var!", "error"); return;
    }

    const btn = document.getElementById('saveBtn');
    if (btn) { btn.innerText = "Kaydediliyor..."; btn.disabled = true; }

    try {
        const token = localStorage.getItem("jwtToken");

        // GÜVENLİK YAMASI 7: Save Steps Token ve 401/403 Kontrolü
        if (!token) {
            showModernToast("Oturum bulunamadı. Giriş sayfasına yönlendiriliyorsunuz...", "error");
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        const res = await fetch(`/api/scenarios/${currentScenarioId}/steps`, {
            method: 'PUT', headers: {"Authorization": `Bearer ${token}`, "Content-Type": "application/json"},
            body: JSON.stringify(steps)
        });

        if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("jwtToken");
            showModernToast("Oturum süresi doldu. Lütfen tekrar giriş yapın.", "error");
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        if (res.ok) {
            showModernToast("Adımlar başarıyla kaydedildi!", "success");
            closeStepModal();
            if (typeof loadSavedScenarios === 'function') loadSavedScenarios();
        } else {
            showModernToast("Kaydetme başarısız! (" + res.status + ")", "error");
        }
    } catch (err) {
        showModernToast("Bağlantı hatası!", "error");
    } finally {
        if (btn) { btn.innerText = "Kaydet"; btn.disabled = false; }
    }
}

function handleDragStart(e) {
    draggedItem = e.target.closest('.step-row');
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => draggedItem.classList.add('dragging'), 0);
}

function handleDragEnd() {
    if (draggedItem) draggedItem.classList.remove('dragging');
    draggedItem = null;
    document.querySelectorAll('.step-row').forEach(row => { row.style.borderTop = ''; row.style.borderBottom = ''; });
}

function handleDragOver(e) {
    e.preventDefault();
    const targetRow = e.target.closest('.step-row');
    if (targetRow && targetRow !== draggedItem) {
        const rect = targetRow.getBoundingClientRect();
        const next = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
        document.querySelectorAll('.step-row').forEach(r => {r.style.borderTop = ''; r.style.borderBottom = ''; });
        if (next) targetRow.style.borderBottom = '3px solid #f39c12';
        else targetRow.style.borderTop = '3px solid #f39c12';
    }
}

function handleDrop(e) {
    e.preventDefault();
    const targetRow = e.target.closest('.step-row');
    document.querySelectorAll('.step-row').forEach(r => { r.style.borderTop = ''; r.style.borderBottom = ''; });
    if (targetRow && targetRow !== draggedItem) {
        const rect = targetRow.getBoundingClientRect();
        const next = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
        if (next) targetRow.after(draggedItem);
        else targetRow.before(draggedItem);
    }
}