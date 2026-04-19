// ==========================================
// AFT COMPACT — SCENARIO.JS (FULL CLEAN)
// ==========================================

window.onload = () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) window.location.href = "/Html/login.html";
};

// ==========================================
// BÖLÜM 1: GÖRÜNÜM TOGGLE (Tablo / Diyagram)
// ==========================================
const viewTableBtn    = document.getElementById("viewTableBtn");
const viewCanvasBtn   = document.getElementById("viewCanvasBtn");
const toggleHighlight = document.getElementById("toggleHighlight");
const tableViewArea   = document.getElementById("tableViewArea");
const canvasViewArea  = document.getElementById("canvasViewArea");
const canvasPalette   = document.getElementById("canvasPalette");
const closePaletteBtn = document.getElementById("closePaletteBtn");
const openPaletteBtn  = document.getElementById("openPaletteBtn");

if (viewTableBtn && viewCanvasBtn) {
    viewTableBtn.addEventListener("click", () => {
        toggleHighlight.style.transform = "translateX(0px)";
        toggleHighlight.style.width = "165px";
        viewTableBtn.style.color = "#333";
        viewCanvasBtn.style.color = "#777";
        tableViewArea.style.display = "block";
        canvasViewArea.style.display = "none";
    });

    viewCanvasBtn.addEventListener("click", () => {
        toggleHighlight.style.transform = "translateX(165px)";
        toggleHighlight.style.width = "175px";
        viewCanvasBtn.style.color = "#333";
        viewTableBtn.style.color = "#777";
        tableViewArea.style.display = "none";
        canvasViewArea.style.display = "block";
        updateCanvasTransform();
    });
}

if (closePaletteBtn && openPaletteBtn) {
    closePaletteBtn.addEventListener("click", () => {
        canvasPalette.style.transform = "translateX(-100%)";
        setTimeout(() => { if (openPaletteBtn) openPaletteBtn.style.display = "block"; }, 300);
    });
    openPaletteBtn.addEventListener("click", () => {
        openPaletteBtn.style.display = "none";
        canvasPalette.style.transform = "translateX(0)";
    });
}

// Palet stil düzenlemesi
if (canvasPalette) {
    canvasPalette.style.height       = "calc(100% - 30px)";
    canvasPalette.style.top          = "15px";
    canvasPalette.style.borderRadius = "0 8px 8px 0";
    canvasPalette.style.boxShadow    = "2px 4px 15px rgba(0,0,0,0.15)";
}

// ==========================================
// BÖLÜM 2: CANVAS MOTORİ — STATE
// ==========================================
let canvasNodes         = [];
let connections         = [];

// Node sürükleme state
let isDraggingNode      = false;
let currentDraggedNode  = null;
let nodeDragOffsetX     = 0;
let nodeDragOffsetY     = 0;

// Pan state
let scale               = 1;
let panX                = 0;
let panY                = 0;
let isPanning           = false;
let panStartX           = 0;
let panStartY           = 0;

// Bağlantı çizme state
let isConnecting        = false;
let connectStartNodeId  = null;

const canvasInner       = document.getElementById("canvasInner");
const canvasContainer   = document.getElementById("canvasNodesContainer");
const svgLines          = document.getElementById("canvasLines");

// ==========================================
// BÖLÜM 3: SAĞ ÜST KONTROL BUTONLARI
// ==========================================
if (canvasViewArea) {
    const topControls = document.createElement("div");
    topControls.style.cssText = "position:absolute;right:15px;top:15px;z-index:20;display:flex;gap:10px;";
    canvasViewArea.appendChild(topControls);

    const goHomeBtn = document.createElement("button");
    goHomeBtn.innerHTML = "🎯 1. Adıma Git";
    goHomeBtn.style.cssText = "background:#f39c12;color:white;border:none;padding:8px 12px;border-radius:4px;cursor:pointer;font-weight:bold;box-shadow:0 2px 4px rgba(0,0,0,0.1);";
    topControls.appendChild(goHomeBtn);

    const fullscreenBtn = document.createElement("button");
    fullscreenBtn.id = "fsToggleBtn";
    fullscreenBtn.innerHTML = "🔲 Tam Ekran (F)";
    fullscreenBtn.style.cssText = "background:white;color:#333;border:1px solid #ddd;padding:8px 12px;border-radius:4px;cursor:pointer;font-weight:bold;box-shadow:0 2px 4px rgba(0,0,0,0.1);";
    topControls.appendChild(fullscreenBtn);

    goHomeBtn.addEventListener("click", focusFirstNode);

    fullscreenBtn.addEventListener("click", () => {
        if (!document.fullscreenElement) {
            canvasViewArea.requestFullscreen().catch(() => showModernToast("Tam ekran desteklenmiyor", "error"));
            fullscreenBtn.innerHTML = "✖ Çık (F)";
        } else {
            document.exitFullscreen();
            fullscreenBtn.innerHTML = "🔲 Tam Ekran (F)";
        }
    });

    document.addEventListener("fullscreenchange", () => {
        if (!document.fullscreenElement) fullscreenBtn.innerHTML = "🔲 Tam Ekran (F)";
    });
}

function focusFirstNode() {
    if (canvasNodes.length === 0) return showModernToast("Henüz bir adım eklemediniz!", "info");
    const incomingCounts = {};
    canvasNodes.forEach(n => incomingCounts[n.id] = 0);
    connections.forEach(c => { incomingCounts[c.to] = (incomingCounts[c.to] || 0) + 1; });
    const first = canvasNodes.find(n => incomingCounts[n.id] === 0) || canvasNodes[0];
    scale = 1;
    panX  = -(parseInt(first.element.style.left) - 120);
    panY  = -(parseInt(first.element.style.top)  - 120);
    updateCanvasTransform();
}

// ==========================================
// BÖLÜM 4: KİSAYOL TUŞLARI
// ==========================================
document.addEventListener("keydown", (e) => {
    if (!canvasViewArea || canvasViewArea.style.display === "none") return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

    const key = e.key.toLowerCase();

    if (key === "f") {
        e.preventDefault();
        const fsBtn = document.getElementById("fsToggleBtn");
        if (fsBtn) fsBtn.click();
    }
    if (key === "1") focusFirstNode();

    if (key === "t") {
        e.preventDefault();
        const isClosed = canvasPalette.style.transform === "translateX(-100%)" || canvasPalette.style.transform === "";
        if (isClosed) {
            canvasPalette.style.transform = "translateX(0)";
            if (openPaletteBtn) openPaletteBtn.style.display = "none";
        } else {
            canvasPalette.style.transform = "translateX(-100%)";
            if (openPaletteBtn) setTimeout(() => { openPaletteBtn.style.display = "block"; }, 300);
        }
    }

    const speed = 60;
    if (key === "w") { panY += speed; updateCanvasTransform(); }
    if (key === "s") { panY -= speed; updateCanvasTransform(); }
    if (key === "a") { panX += speed; updateCanvasTransform(); }
    if (key === "d") { panX -= speed; updateCanvasTransform(); }
});

// ==========================================
// BÖLÜM 5: ZOOM & PAN
// ==========================================

// ✅ DÜZELTİLDİ: Grid artık canvasInner içinde olduğundan
// sadece canvasInner'ı transform etmek yeterli.
function updateCanvasTransform() {
    if (canvasInner) {
        canvasInner.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }
}

if (canvasViewArea) {
    canvasViewArea.addEventListener("wheel", (e) => {
        e.preventDefault();
        const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
        scale = Math.min(2.5, Math.max(0.4, scale * zoomFactor));
        updateCanvasTransform();
    }, { passive: false });

    // ✅ DÜZELTİLDİ: Pan sadece arka plan tıklamalarında başlıyor.
    // canvasGrid pointer-events:none olduğundan sadece canvasViewArea veya canvasInner yakalanıyor.
    canvasViewArea.addEventListener("mousedown", (e) => {
        // Node sürükleme veya port bağlama aktifse pan başlatma
        if (isDraggingNode || isConnecting) return;
        // Palet alanı içindeyse pan başlatma
        if (canvasPalette && canvasPalette.contains(e.target)) return;
        // Node veya port içindeyse pan başlatma
        if (e.target.closest(".canvas-node") || e.target.closest(".node-port")) return;

        isPanning = true;
        panStartX = e.clientX - panX;
        panStartY = e.clientY - panY;
        canvasViewArea.style.cursor = "grabbing";
        e.preventDefault();
    });
}

// ✅ DÜZELTİLDİ: Tüm mouseup ve mousemove global'de — birleşik ve çakışmasız
window.addEventListener("mousemove", (e) => {
    // Pan
    if (isPanning) {
        panX = e.clientX - panStartX;
        panY = e.clientY - panStartY;
        updateCanvasTransform();
    }

    // Node sürükleme
    if (isDraggingNode && currentDraggedNode) {
        const rect = canvasViewArea.getBoundingClientRect();
        // ✅ DÜZELTİLDİ: Doğru koordinat dönüşümü
        const newX = (e.clientX - rect.left - panX) / scale - nodeDragOffsetX;
        const newY = (e.clientY - rect.top  - panY) / scale - nodeDragOffsetY;
        currentDraggedNode.style.left = `${newX}px`;
        currentDraggedNode.style.top  = `${newY}px`;
        drawConnections();
    }

    // Geçici bağlantı çizgisi
    if (isConnecting && connectStartNodeId) {
        const startEl = document.getElementById(connectStartNodeId);
        if (!startEl) return;
        const parentRect = canvasInner.getBoundingClientRect();
        const startRect  = startEl.getBoundingClientRect();

        // ✅ DÜZELTİLDİ: Scale'i doğru uyguluyoruz
        const x1 = (startRect.right  - parentRect.left) / scale;
        const y1 = (startRect.top    - parentRect.top + startRect.height / 2) / scale;
        const x2 = (e.clientX        - parentRect.left) / scale;
        const y2 = (e.clientY        - parentRect.top)  / scale;
        const cp = x1 + Math.max((x2 - x1) / 2, 50);

        tempLine.setAttribute("d", `M ${x1} ${y1} C ${cp} ${y1}, ${cp} ${y2}, ${x2} ${y2}`);
    }
});

window.addEventListener("mouseup", (e) => {
    // Pan bitir
    if (isPanning) {
        isPanning = false;
        if (canvasViewArea) canvasViewArea.style.cursor = "default";
    }
    // Node sürükleme bitir
    if (isDraggingNode) {
        isDraggingNode = false;
        if (currentDraggedNode) {
            const header = currentDraggedNode.querySelector(".node-header");
            if (header) header.style.cursor = "grab";
        }
        currentDraggedNode = null;
    }
    // Bağlantı çizme bitir (port'a bırakmadan bırakılırsa)
    if (isConnecting) {
        isConnecting = false;
        connectStartNodeId = null;
        if (tempLine.parentNode) tempLine.parentNode.removeChild(tempLine);
    }
});

// ==========================================
// BÖLÜM 6: PALET SÜRÜKLE-BIRAK
// ==========================================
document.querySelectorAll(".palette-item").forEach(item => {
    item.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("actionType", item.getAttribute("data-action"));
        e.dataTransfer.setData("actionName", item.innerText);
    });
});

if (canvasViewArea) {
    canvasViewArea.addEventListener("dragover", (e) => e.preventDefault());
    canvasViewArea.addEventListener("drop", (e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("actionType");
        const name = e.dataTransfer.getData("actionName");
        if (!type || !name) return;

        // Palet açıksa ve drop palet içindeyse yoksay
        if (canvasPalette &&
            canvasPalette.style.transform !== "translateX(-100%)" &&
            e.clientX < canvasViewArea.getBoundingClientRect().left + 280) return;

        const rect = canvasViewArea.getBoundingClientRect();
        const x = (e.clientX - rect.left - panX) / scale;
        const y = (e.clientY - rect.top  - panY) / scale;
        createCanvasNode(type, name, x, y);
    });
}

// ==========================================
// BÖLÜM 7: NODE OLUŞTURMA
// ==========================================
const ACTION_COLORS = {
    goto:          "#e3f2fd",
    refresh:       "#e3f2fd",
    click:         "#e8f5e9",
    type:          "#e8f5e9",
    enter:         "#e8f5e9",
    select:        "#e8f5e9",
    hover:         "#e8f5e9",
    verifyText:    "#fff3e0",
    verifyElement: "#fff3e0",
    wait:          "#f3e5f5"
};

const ACTION_LABELS = {
    goto:          "Adrese Git",
    refresh:       "Sayfayı Yenile",
    click:         "Tıkla",
    type:          "Metin Gir",
    enter:         "Enter'a Bas",
    select:        "Listeden Seç",
    hover:         "Üzerine Gel",
    verifyText:    "Metni Doğrula",
    verifyElement: "Element Doğrula",
    wait:          "Bekle"
};

function buildNodeInputs(type) {
    const base = `style="width:100%;padding:6px;border:1px solid #ccc;border-radius:3px;font-size:12px;outline:none;box-sizing:border-box;"`;
    if (type === "wait") {
        return `<input type="number" class="canvas-target" placeholder="Kaç saniye? (Örn: 3)" ${base}>`;
    }
    if (["click", "hover", "verifyElement", "enter"].includes(type)) {
        return `<input type="text" class="canvas-target" placeholder="Hedef (ID/XPath)" ${base}>`;
    }
    if (type === "goto") {
        return `<input type="text" class="canvas-target" placeholder="URL (https://...)" ${base}>`;
    }
    if (type === "refresh") {
        return `<div style="font-size:12px;color:#999;text-align:center;padding:4px;font-style:italic;">Hedef/Değer gerekmez</div>`;
    }
    // type, select, verifyText
    return `
        <input type="text" class="canvas-target" placeholder="Hedef (ID/XPath)" ${base} style="width:100%;padding:6px;border:1px solid #ccc;border-radius:3px;font-size:12px;outline:none;box-sizing:border-box;margin-bottom:6px;">
        <input type="text" class="canvas-value"  placeholder="Girilecek değer"  ${base}>
    `;
}

function createCanvasNode(type, name, x, y) {
    const nodeId    = "node_" + Date.now();
    const bgColor   = ACTION_COLORS[type] || "#f0f0f0";
    const labelText = name ? name.split(" (")[0] : type;

    const node = document.createElement("div");
    node.id    = nodeId;
    node.className = "canvas-node";
    node.style.cssText = `
        position:absolute;left:${x}px;top:${y}px;width:240px;
        background:white;border:2px solid #333;border-radius:8px;
        box-shadow:0 4px 12px rgba(0,0,0,0.15);user-select:none;z-index:10;
    `;

    node.innerHTML = `
        <div class="node-port port-in"  data-node="${nodeId}" title="Giriş"></div>
        <div class="node-port port-out" data-node="${nodeId}" title="Çıkış — sürükleyerek bağla"></div>
        <div class="node-header" style="background:#2c3e50;color:white;padding:8px 12px;border-radius:6px 6px 0 0;font-weight:bold;display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:grab;">
            <span class="node-title" style="background:${bgColor};color:#333;padding:2px 6px;border-radius:3px;font-size:12px;">❓ ${labelText}</span>
            <span class="node-delete" style="color:#ff6b6b;cursor:pointer;font-size:16px;line-height:1;" title="Sil">✖</span>
        </div>
        <div style="padding:10px;">${buildNodeInputs(type)}</div>
    `;

    // Silme
    node.querySelector(".node-delete").addEventListener("click", () => deleteCanvasNode(nodeId));

    // Header sürükleme — ✅ DÜZELTİLDİ
    const header = node.querySelector(".node-header");
    header.addEventListener("mousedown", (e) => {
        if (e.target.classList.contains("node-delete")) return;
        e.stopPropagation(); // Pan'ı engelle
        const nodeRect = node.getBoundingClientRect();
        isDraggingNode     = true;
        currentDraggedNode = node;
        // Offset: mouse'un node sol-üst köşesinden farkı, scale'e bölünmüş
        nodeDragOffsetX = (e.clientX - nodeRect.left)  / scale;
        nodeDragOffsetY = (e.clientY - nodeRect.top)   / scale;
        header.style.cursor = "grabbing";
    });

    canvasContainer.appendChild(node);
    canvasNodes.push({ id: nodeId, type: type, element: node });

    setupPorts(nodeId);
    updateNodeNumbers();
}

window.deleteCanvasNode = function(id) {
    document.getElementById(id)?.remove();
    canvasNodes  = canvasNodes.filter(n => n.id !== id);
    connections  = connections.filter(c => c.from !== id && c.to !== id);
    drawConnections();
    updateNodeNumbers();
};

// ==========================================
// BÖLÜM 8: PORT BAĞLANTI MOTORU
// ==========================================
const tempLine = document.createElementNS("http://www.w3.org/2000/svg", "path");
tempLine.setAttribute("fill", "none");
tempLine.setAttribute("stroke", "#adb5bd");
tempLine.setAttribute("stroke-width", "3");
tempLine.setAttribute("stroke-dasharray", "5,5");
tempLine.setAttribute("pointer-events", "none");

function setupPorts(nodeId) {
    const node    = document.getElementById(nodeId);
    const outPort = node.querySelector(".port-out");
    const inPort  = node.querySelector(".port-in");

    outPort.addEventListener("mousedown", (e) => {
        e.stopPropagation();
        e.preventDefault();
        isConnecting        = true;
        connectStartNodeId  = nodeId;
        if (!svgLines.contains(tempLine)) svgLines.appendChild(tempLine);
    });

    inPort.addEventListener("mouseup", (e) => {
        e.stopPropagation();
        if (!isConnecting || !connectStartNodeId || connectStartNodeId === nodeId) return;

        // Tek giriş, tek çıkış kuralı
        connections = connections.filter(c => c.to   !== nodeId);
        connections = connections.filter(c => c.from !== connectStartNodeId);
        connections.push({ from: connectStartNodeId, to: nodeId });

        isConnecting       = false;
        connectStartNodeId = null;
        if (tempLine.parentNode) tempLine.parentNode.removeChild(tempLine);

        drawConnections();
        updateNodeNumbers();
    });
}

// ==========================================
// BÖLÜM 9: BAĞLANTI ÇİZGİLERİ
// ==========================================
function drawConnections() {
    // Geçici çizgi hariç hepsini temizle
    Array.from(svgLines.children).forEach(child => {
        if (child !== tempLine) svgLines.removeChild(child);
    });

    connections.forEach(conn => {
        const nodeA = document.getElementById(conn.from);
        const nodeB = document.getElementById(conn.to);
        if (!nodeA || !nodeB) return;

        const parentRect = canvasInner.getBoundingClientRect();
        const rectA = nodeA.getBoundingClientRect();
        const rectB = nodeB.getBoundingClientRect();

        const x1 = (rectA.right  - parentRect.left) / scale;
        const y1 = (rectA.top    - parentRect.top + rectA.height / 2) / scale;
        const x2 = (rectB.left   - parentRect.left) / scale;
        const y2 = (rectB.top    - parentRect.top + rectB.height / 2) / scale;
        const cp = x1 + Math.max((x2 - x1) / 2, 50);
        const d  = `M ${x1} ${y1} C ${cp} ${y1}, ${cp} ${y2}, ${x2} ${y2}`;

        const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
        group.style.cursor = "pointer";

        // ✅ DÜZELTİLDİ: Hitbox için görünmez kalın path (tıklama kolaylığı)
        const hitPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        hitPath.setAttribute("d", d);
        hitPath.setAttribute("fill", "none");
        hitPath.setAttribute("stroke", "transparent");
        hitPath.setAttribute("stroke-width", "20");
        hitPath.style.pointerEvents = "all"; // ✅ Tıklanabilir

        // Görünür çizgi
        const visPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
        visPath.setAttribute("d", d);
        visPath.setAttribute("fill", "none");
        visPath.setAttribute("stroke", "#f39c12");
        visPath.setAttribute("stroke-width", "2.5");
        visPath.setAttribute("stroke-dasharray", "6,6");
        visPath.setAttribute("pointer-events", "none"); // ✅ Sadece hitPath tıklanır
        visPath.style.animation = "dashFlow 0.5s linear infinite";

        // Hover efekti
        group.addEventListener("mouseenter", () => {
            visPath.setAttribute("stroke", "#e74c3c");
            visPath.setAttribute("stroke-width", "4");
        });
        group.addEventListener("mouseleave", () => {
            visPath.setAttribute("stroke", "#f39c12");
            visPath.setAttribute("stroke-width", "2.5");
        });

        // ✅ DÜZELTİLDİ: Çift tıklama ile silme — hitPath üzerinde çalışıyor
        group.addEventListener("dblclick", (e) => {
            e.stopPropagation();
            connections = connections.filter(c => !(c.from === conn.from && c.to === conn.to));
            drawConnections();
            updateNodeNumbers();
            showModernToast("Bağlantı silindi.", "info");
        });

        const tooltip = document.createElementNS("http://www.w3.org/2000/svg", "title");
        tooltip.textContent = "Çift tıkla → bağlantıyı kopar";

        group.appendChild(tooltip);
        group.appendChild(hitPath);
        group.appendChild(visPath);
        svgLines.appendChild(group);
    });
}

// ==========================================
// BÖLÜM 10: OTOMATIK NUMARALANDIRMA
// ==========================================
function updateNodeNumbers() {
    // Önce tüm başlıkları sıfırla
    canvasNodes.forEach(n => {
        const span = n.element.querySelector(".node-title");
        if (!span) return;
        const text = span.innerText.replace(/^\d+\.\s/, "").replace(/^❓\s/, "");
        span.innerText = `❓ ${text}`;
    });

    // Giriş bağlantısı olmayan node'ları bul
    const incomingCount = {};
    canvasNodes.forEach(n => incomingCount[n.id] = 0);
    connections.forEach(c => { incomingCount[c.to] = (incomingCount[c.to] || 0) + 1; });

    const startNodes = canvasNodes.filter(n => incomingCount[n.id] === 0);
    if (startNodes.length !== 1) return; // Dallanma veya boş

    let currentId = startNodes[0].id;
    let step = 1;
    const visited = new Set();

    while (currentId) {
        if (visited.has(currentId)) break; // Kısır döngü koruması
        visited.add(currentId);

        const nodeObj = canvasNodes.find(n => n.id === currentId);
        if (nodeObj) {
            const span = nodeObj.element.querySelector(".node-title");
            if (span) {
                const text = span.innerText.replace(/^\d+\.\s/, "").replace(/^❓\s/, "");
                span.style.background = ACTION_COLORS[nodeObj.type] || "#eee";
                span.innerText = `${step}. ${text}`;
                step++;
            }
        }

        const next = connections.find(c => c.from === currentId);
        currentId  = next ? next.to : null;
    }
}

// ==========================================
// BÖLÜM 11: KAYDETME MOTORU (Tablo + Diyagram)
// ==========================================
function hasCycle(startId) {
    const visited = new Set();
    let cur = startId;
    while (cur) {
        if (visited.has(cur)) return true;
        visited.add(cur);
        const next = connections.find(c => c.from === cur);
        cur = next ? next.to : null;
    }
    return false;
}

const saveScenarioBtn = document.getElementById("saveScenarioBtn");
if (saveScenarioBtn) {
    // Orijinal butonu klonla (eski listener'ları temizle)
    const newBtn = saveScenarioBtn.cloneNode(true);
    saveScenarioBtn.parentNode.replaceChild(newBtn, saveScenarioBtn);

    newBtn.addEventListener("click", async () => {
        const scenarioName = document.getElementById("scenarioName").value.trim();
        const feedbackBox  = document.getElementById("feedbackBox");

        const showFeedback = (msg, isError) => {
            feedbackBox.style.display       = "block";
            feedbackBox.style.padding       = "10px";
            feedbackBox.style.borderRadius  = "5px";
            feedbackBox.style.marginBottom  = "15px";
            feedbackBox.style.fontWeight    = "bold";
            feedbackBox.style.color         = isError ? "#721c24" : "#155724";
            feedbackBox.style.background    = isError ? "#f8d7da" : "#d4edda";
            feedbackBox.innerText           = msg;
        };

        if (!scenarioName) return showFeedback("Hata: Senaryo adı boş bırakılamaz!", true);

        let stepsArray = [];

        // --- DİYAGRAM MODU ---
        if (canvasViewArea && canvasViewArea.style.display === "block") {
            if (canvasNodes.length === 0)
                return showFeedback("Hata: Diyagrama hiç aksiyon eklemediniz!", true);

            const inCount = {};
            canvasNodes.forEach(n => inCount[n.id] = 0);
            connections.forEach(c => { inCount[c.to] = (inCount[c.to] || 0) + 1; });

            const startNodes = canvasNodes.filter(n => inCount[n.id] === 0);

            if (startNodes.length === 0)
                return showFeedback("Hata: Başlangıç noktası yok (kısır döngü?)", true);
            if (startNodes.length > 1 && connections.length > 0)
                return showFeedback("Hata: Birden fazla bağımsız akış var. Tek bir zincir oluşturun.", true);

            // ✅ DÜZELTİLDİ: Doğru kısır döngü tespiti (DFS)
            if (hasCycle(startNodes[0].id))
                return showFeedback("Hata: Çizgiler kısır döngüye giriyor!", true);

            let currentId = startNodes[0].id;
            let order = 1;

            while (currentId) {
                const nodeObj = canvasNodes.find(n => n.id === currentId);
                if (nodeObj) {
                    const inputs  = nodeObj.element.querySelectorAll(".canvas-target, .canvas-value");
                    const target  = inputs[0] ? inputs[0].value.trim() : "";
                    const value   = inputs[1] ? inputs[1].value.trim() : "";

                    // ✅ DÜZELTİLDİ: refresh ve diğer "hedef gerekmez" node'ları kontrol dışı
                    const needsTarget = !["refresh"].includes(nodeObj.type);
                    if (needsTarget && inputs[0] && !inputs[0].disabled && target === "")
                        return showFeedback(`Hata: ${order}. adımın hedef alanı boş!`, true);

                    stepsArray.push({ stepOrder: order, action: nodeObj.type, target, value });
                    order++;
                }
                const next = connections.find(c => c.from === currentId);
                currentId  = next ? next.to : null;
            }

            if (stepsArray.length !== canvasNodes.length)
                return showFeedback("Hata: Bağlanmamış (boşta duran) kutular var. Bağlayın ya da silin.", true);

        } else {
            // --- TABLO MODU ---
            const rows = document.querySelectorAll("#stepsTableBody tr");
            if (rows.length === 0)
                return showFeedback("Hata: En az bir test adımı eklemelisiniz!", true);

            for (let i = 0; i < rows.length; i++) {
                const action = rows[i].querySelector(".action-type").value;
                const target = rows[i].querySelector(".action-target").value.trim();
                const value  = rows[i].querySelector(".action-value").value.trim();

                if (!action)
                    return showFeedback(`Hata: ${i + 1}. adımda aksiyon tipi boş!`, true);
                if (!rows[i].querySelector(".action-target").disabled && !target)
                    return showFeedback(`Hata: ${i + 1}. adımda hedef alanı boş!`, true);

                stepsArray.push({ stepOrder: i + 1, action, target, value });
            }
        }

        // --- API İSTEĞİ ---
        const token = localStorage.getItem("jwtToken");
        if (!token) {
            showFeedback("Oturum bulunamadı, yönlendiriliyorsunuz...", true);
            setTimeout(() => window.location.href = "/Html/login.html", 500);
            return;
        }

        newBtn.innerText = "Kaydediliyor...";
        newBtn.disabled  = true;

        try {
            const response = await fetch("/api/scenarios/create", {
                method: "POST",
                headers: {
                    "Content-Type":  "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({ scenarioName, steps: stepsArray })
            });

            if (response.status === 401 || response.status === 403) {
                localStorage.removeItem("jwtToken");
                showFeedback("Oturum süresi doldu.", true);
                setTimeout(() => window.location.href = "/Html/login.html", 500);
                return;
            }

            if (response.ok) {
                showFeedback("Senaryo başarıyla kaydedildi!", false);
                setTimeout(() => window.location.reload(), 1800);
            } else {
                const errText = await response.text().catch(() => "");
                showFeedback(`Kayıt başarısız! (HTTP ${response.status}) ${errText}`, true);
            }
        } catch {
            showFeedback("Kritik Hata: Sunucuya bağlanılamadı!", true);
        } finally {
            newBtn.innerText = "Senaryoyu Kaydet";
            newBtn.disabled  = false;
        }
    });
}

// ==========================================
// BÖLÜM 12: TABLO MODU — ADIM YÖNETİMİ
// ==========================================
const addStepBtn     = document.getElementById("addStepBtn");
const stepsTableBody = document.getElementById("stepsTableBody");

function updateStepTargetValue(action, targetInput, valueInput) {
    targetInput.disabled = false;
    valueInput.disabled  = false;
    targetInput.style.backgroundColor = "#fff";
    valueInput.style.backgroundColor  = "#fff";

    const disable = (el) => { el.disabled = true; el.style.backgroundColor = "#e9ecef"; };

    switch (action) {
        case "goto":
            targetInput.placeholder = "Örn: https://www.google.com";
            valueInput.placeholder  = "Gerekmez";
            disable(valueInput);
            break;
        case "refresh":
            targetInput.placeholder = "Gerekmez";
            valueInput.placeholder  = "Gerekmez";
            disable(targetInput); disable(valueInput);
            break;
        case "click":
        case "hover":
        case "verifyElement":
            targetInput.placeholder = "Örn: #loginBtn veya //button[@id='x']";
            valueInput.placeholder  = "Gerekmez";
            disable(valueInput);
            break;
        case "type":
            targetInput.placeholder = "Nereye yazılacak? (ID/XPath)";
            valueInput.placeholder  = "Yazılacak metin";
            break;
        case "select":
            targetInput.placeholder = "Liste nerede? (ID/XPath)";
            valueInput.placeholder  = "Seçilecek seçenek";
            break;
        case "verifyText":
            targetInput.placeholder = "Kontrol edilecek element (ID/XPath)";
            valueInput.placeholder  = "Beklenen metin";
            break;
        case "wait":
            targetInput.placeholder = "Kaç saniye? (Örn: 3)";
            valueInput.placeholder  = "Gerekmez";
            disable(valueInput);
            break;
        case "enter":
            targetInput.placeholder = "Hangi alanda Enter basılacak?";
            valueInput.placeholder  = "Gerekmez";
            disable(valueInput);
            break;
        default:
            targetInput.placeholder = "Hedef (ID/XPath)";
            valueInput.placeholder  = "Değer";
    }
}

if (addStepBtn && stepsTableBody) {
    addStepBtn.addEventListener("click", () => {
        const row = document.createElement("tr");
        row.style.borderBottom = "1px solid #ddd";

        row.innerHTML = `
            <td style="padding:10px;width:25%;">
                <select class="action-type" style="width:100%;padding:8px;border-radius:4px;border:1px solid #ccc;font-weight:bold;">
                    <option value="">Seçiniz...</option>
                    <optgroup label="Navigasyon">
                        <option value="goto">Adrese Git</option>
                        <option value="refresh">Sayfayı Yenile</option>
                    </optgroup>
                    <optgroup label="Etkileşim">
                        <option value="click">Tıkla</option>
                        <option value="type">Metin Gir</option>
                        <option value="enter">Enter'a Bas</option>
                        <option value="select">Listeden Seç</option>
                        <option value="hover">Üzerine Gel</option>
                    </optgroup>
                    <optgroup label="Doğrulama & Bekleme">
                        <option value="verifyText">Metni Doğrula</option>
                        <option value="verifyElement">Element Doğrula</option>
                        <option value="wait">Bekle</option>
                    </optgroup>
                </select>
            </td>
            <td style="padding:10px;width:35%;">
                <input type="text" class="action-target" placeholder="Önce aksiyon seçin"
                    style="width:100%;padding:8px;border-radius:4px;border:1px solid #ccc;box-sizing:border-box;">
            </td>
            <td style="padding:10px;width:30%;">
                <input type="text" class="action-value" placeholder="Önce aksiyon seçin"
                    style="width:100%;padding:8px;border-radius:4px;border:1px solid #ccc;box-sizing:border-box;">
            </td>
            <td style="padding:10px;width:10%;text-align:center;">
                <button class="delete-row-btn" style="background:#dc3545;color:white;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;">Sil</button>
            </td>
        `;

        const actionSel = row.querySelector(".action-type");
        const targetIn  = row.querySelector(".action-target");
        const valueIn   = row.querySelector(".action-value");

        actionSel.addEventListener("change", () => updateStepTargetValue(actionSel.value, targetIn, valueIn));

        row.querySelector(".delete-row-btn").addEventListener("click", async () => {
            const ok = await showModernConfirm("Bu adımı silmek istediğinize emin misiniz?");
            if (ok) { row.remove(); showModernToast("Adım silindi.", "success"); }
        });

        stepsTableBody.appendChild(row);
    });

    addStepBtn.click(); // İlk adımı otomatik ekle
}

// ==========================================
// BÖLÜM 13: KAYITLI SENARYOLAR LİSTESİ
// ==========================================
async function loadSavedScenarios() {
    const tableBody = document.getElementById("savedScenariosTableBody");
    if (!tableBody) return;

    const token = localStorage.getItem("jwtToken");
    if (!token) {
        tableBody.innerHTML = `<tr><td colspan="4" style="padding:15px;text-align:center;color:#dc3545;">Oturum bulunamadı.</td></tr>`;
        setTimeout(() => window.location.href = "/Html/login.html", 300);
        return;
    }

    try {
        const res = await fetch("/api/scenarios/list", {
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("jwtToken");
            setTimeout(() => window.location.href = "/Html/login.html", 300);
            return;
        }

        const raw = await res.text();
        let scenarios = [];
        try { scenarios = raw ? JSON.parse(raw) : []; } catch { scenarios = []; }

        tableBody.innerHTML = "";

        if (scenarios.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="4" style="padding:15px;text-align:center;color:#666;">Henüz senaryo yok.</td></tr>`;
            return;
        }

        scenarios.forEach(s => {
            const tr = document.createElement("tr");
            tr.style.borderBottom = "1px solid #eee";

            const stepCount = Array.isArray(s.steps) ? s.steps.length : 0;

            tr.innerHTML = `
                <td style="padding:12px;font-weight:bold;color:#555;">#${s.id}</td>
                <td style="padding:12px;">${s.scenarioName}</td>
                <td style="padding:12px;"></td>
                <td style="padding:12px;"></td>
            `;

            // Adım butonu
            const stepBtn = document.createElement("button");
            stepBtn.innerHTML = `⚙️ ${stepCount} Adım (Düzenle)`;
            stepBtn.style.cssText = "background:#1a1e24;color:#f39c12;border:none;padding:6px 12px;border-radius:4px;cursor:pointer;font-weight:bold;font-size:13px;";
            stepBtn.onclick = () => openStepModal(s.id, s.scenarioName);
            tr.cells[2].appendChild(stepBtn);

            // Aksiyon hücresi
            const badge = document.createElement("span");
            badge.textContent = "Hazır";
            badge.style.cssText = "background:#28a745;color:white;padding:3px 8px;border-radius:10px;font-size:12px;margin-right:5px;";

            const runBtn = document.createElement("button");
            runBtn.textContent = "▶ Çalıştır";
            runBtn.style.cssText = "background:#007bff;color:white;border:none;padding:4px 9px;border-radius:4px;cursor:pointer;font-size:12px;margin-right:5px;";
            runBtn.addEventListener("click", () => runScenario(s.id));

            const delBtn = document.createElement("button");
            delBtn.textContent = "Sil";
            delBtn.style.cssText = "background:#dc3545;color:white;border:none;padding:4px 9px;border-radius:4px;cursor:pointer;font-size:12px;";
            delBtn.addEventListener("click", () => deleteScenario(s.id));

            tr.cells[3].append(badge, runBtn, delBtn);
            tableBody.appendChild(tr);
        });
    } catch {
        tableBody.innerHTML = `<tr><td colspan="4" style="padding:15px;text-align:center;color:#dc3545;">Senaryolar yüklenemedi.</td></tr>`;
    }
}
loadSavedScenarios();

// ==========================================
// BÖLÜM 14: SENARYO ÇALIŞTIR (DAKTİLO TERMINAL) / SİL
// ==========================================

// 🚀 Çekmece Kontrolleri
window.openDesignTerminal = function () {
    const terminal = document.getElementById("designTerminal");
    const body = document.getElementById("designTerminalBody");
    if(terminal) terminal.style.bottom = "0";
    if(body) body.innerHTML = "> 🚀 Test motoru hazırlanıyor...\n";
};

window.closeDesignTerminal = function () {
    const terminal = document.getElementById("designTerminal");
    if(terminal) terminal.style.bottom = "-350px";
};

// ⚡ Renkli Daktilo Efekti (Satır satır yazdırma ve renklendirme)
async function typeWriterEffect(text, element) {
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
        let line = lines[i];

        // 🎨 KELİME DEDEKTÖRÜ (Renklendirme Mantığı)
        if (line.includes("❌") || line.includes("Hata:") || line.includes("Detay:") || line.includes("Kaza Anı") || line.includes("SUNUCU ÇÖKTÜ")) {
            // Hatalar Kırmızı ve Kalın
            line = `<span style="color: #ff4d4d; font-weight: bold;">${line}</span>`;
        }
        else if (line.includes("✅") || line.includes("KUSURSUZ TAMAMLANDI") || line.includes("İŞLEM TAMAMLANDI")) {
            // Başarılar Parlak Yeşil
            line = `<span style="color: #28a745; font-weight: bold;">${line}</span>`;
        }
        else if (line.includes("⏳") || line.includes("İşleniyor")) {
            // İşlemde Olanlar Turuncu/Sarı
            line = `<span style="color: #f39c12;">${line}</span>`;
        }
        else if (line.includes("📸")) {
            // Fotoğraf/Medya olayları Açık Mavi
            line = `<span style="color: #0dcaf0; font-weight: bold;">${line}</span>`;
        }

        element.innerHTML += line + "\n";
        element.scrollTop = element.scrollHeight; // Hep en alta kaydır

        // Satır aralarında 120 milisaniye bekle (Canlı akıyor hissi verir)
        await new Promise(r => setTimeout(r, 120));
    }
}

// ⚡ Terminal Entegreli Koşum Fonksiyonu
window.runScenario = async function(id) {
    const token = localStorage.getItem("jwtToken");
    if (!token) {
        showModernToast("Oturum bulunamadı.", "error");
        setTimeout(() => window.location.href = "/Html/login.html", 300);
        return;
    }

    openDesignTerminal();
    const terminalBody = document.getElementById("designTerminalBody");
    terminalBody.innerHTML += `> ⏳ #${id} numaralı senaryo arka planda Chrome üzerinde ayağa kaldırılıyor...\n> ⚠️ Lütfen test bitene kadar bekleyin...\n\n`;

    try {
        const res = await fetch(`/api/scenarios/run/${id}`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${token}` }
        });

        if (res.status === 401 || res.status === 403) {
            localStorage.removeItem("jwtToken");
            terminalBody.innerHTML += "> ❌ Oturum süresi doldu. Çıkış yapılıyor...";
            setTimeout(() => window.location.href = "/Html/login.html", 500);
            return;
        }

        const rawText = await res.text();

        if (res.ok) {
            // BAŞARILI DURUM: Gelen logu daktilo efektiyle satır satır bas!
            await typeWriterEffect(rawText, terminalBody);
            terminalBody.innerHTML += "\n> ✅ İŞLEM TAMAMLANDI.";
            terminalBody.scrollTop = terminalBody.scrollHeight;
        } else {
            // ADAM GİBİ HATA YAKALAMA (Backend tamamen çökerse)
            terminalBody.innerHTML += `\n> ❌ SUNUCU ÇÖKTÜ (HTTP ${res.status}):\n`;

            // Eğer Spring Boot çirkin bir HTML hata sayfası döndüyse, sadece başlığını al
            if(rawText.includes("<html>") || rawText.includes("Whitelabel Error")) {
                terminalBody.innerHTML += `> Sistem Hatası: Backend (Java) tarafında beklenmeyen bir çökme yaşandı (Örn: ChromeDriver eksik veya DB koptu).\n`;
            } else {
                terminalBody.innerHTML += `> Detay: ${rawText.substring(0, 300)}...\n`;
            }
            terminalBody.scrollTop = terminalBody.scrollHeight;
        }

    } catch (error) {
        // ADAM GİBİ HATA YAKALAMA (Ağ bağlantısı koparsa veya API hiç yoksa)
        terminalBody.innerHTML += `\n> ❌ KRİTİK AĞ HATASI: Test motoruna ulaşılamadı!\n> Detay: Sunucu kapalı olabilir veya internet bağlantınız koptu. (${error.message})`;
        terminalBody.scrollTop = terminalBody.scrollHeight;
    }
};

// (Silme fonksiyonu aynen kalıyor)
async function deleteScenario(id) {
    const ok = await showModernConfirm("Bu senaryoyu silmek istediğinize emin misiniz?");
    if (!ok) return;

    const token = localStorage.getItem("jwtToken");
    if (!token) {
        showModernToast("Oturum bulunamadı.", "error");
        setTimeout(() => window.location.href = "/Html/login.html", 300);
        return;
    }

    try {
        const res = await fetch(`/api/scenarios/delete/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            showModernToast("Senaryo silindi.", "success");
            loadSavedScenarios();
        } else {
            showModernToast("Silme başarısız.", "error");
        }
    } catch {
        showModernToast("Sunucuya bağlanılamadı.", "error");
    }
}

// ==========================================
// BÖLÜM 15: ADIM DÜZENLEYICI MODAL
// ==========================================
const STEP_MODAL_HTML = `
<style>
#stepModalOverlay{position:fixed;inset:0;background:rgba(0,0,0,0.6);display:none;align-items:center;justify-content:center;z-index:1050;backdrop-filter:blur(3px);}
#stepModalOverlay.active{display:flex;}
.step-modal{background:#fff;width:860px;max-width:95%;max-height:85vh;border-radius:8px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,0.25);font-family:'Inter',sans-serif;}
.smodal-header{padding:15px 20px;background:#f8f9fa;border-bottom:1px solid #ddd;display:flex;justify-content:space-between;align-items:center;}
.smodal-body{padding:20px;overflow-y:auto;flex-grow:1;}
.smodal-footer{padding:15px 20px;background:#f8f9fa;border-top:1px solid #ddd;text-align:right;}
.step-row{display:grid;grid-template-columns:30px 1.5fr 2fr 2fr auto;gap:10px;margin-bottom:8px;padding:10px;background:#f8f9fa;border:1px solid #eee;border-radius:4px;align-items:center;transition:background 0.2s;}
.step-row.dragging{opacity:0.5;background:#e9ecef;}
.drag-handle{cursor:grab;font-size:18px;color:#adb5bd;text-align:center;line-height:1;}
.drag-handle:active{cursor:grabbing;}
.row-actions{display:flex;gap:5px;}
.step-row input,.step-row select{padding:7px;border:1px solid #ccc;border-radius:4px;width:100%;box-sizing:border-box;outline:none;font-size:13px;}
.step-row input:focus,.step-row select:focus{border-color:#f39c12;}
</style>
<div id="stepModalOverlay">
  <div class="step-modal">
    <div class="smodal-header">
      <h3 id="stepModalTitle" style="margin:0;font-size:17px;color:#333;">Adım Düzenleyici</h3>
      <button onclick="closeStepModal()" style="border:none;background:none;font-size:24px;cursor:pointer;color:#666;line-height:1;">&times;</button>
    </div>
    <div class="smodal-body" id="stepModalBody"></div>
    <div class="smodal-footer">
      <button onclick="addModalStepRow()" style="background:#28a745;color:#fff;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;float:left;font-weight:bold;">+ Yeni Adım</button>
      <button onclick="closeStepModal()" style="background:#6c757d;color:#fff;border:none;padding:8px 15px;border-radius:4px;cursor:pointer;margin-right:10px;font-weight:bold;">İptal</button>
      <button onclick="saveModalSteps()" id="modalSaveBtn" style="background:#f39c12;color:#fff;border:none;padding:8px 20px;border-radius:4px;cursor:pointer;font-weight:bold;">Kaydet</button>
    </div>
  </div>
</div>
`;

if (!document.getElementById("stepModalOverlay")) {
    document.body.insertAdjacentHTML("beforeend", STEP_MODAL_HTML);
}

let currentModalScenarioId = null;
let draggedModalItem        = null;

function escAttr(v = "") {
    return String(v)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function getModalRowHTML(step) {
    const safeId     = Number.isFinite(Number(step.id)) ? Number(step.id) : "";
    const safeTarget = escAttr(step.target || "");
    const safeValue  = escAttr(step.value  || "");
    return `
    <div class="step-row" data-id="${safeId}" draggable="true"
         ondragstart="handleModalDragStart(event)" ondragend="handleModalDragEnd(event)"
         ondragover="handleModalDragOver(event)" ondrop="handleModalDrop(event)">
      <div class="drag-handle" title="Sürükle">☰</div>
      <select class="s-action">
        <option value="">Seçiniz...</option>
        <optgroup label="Navigasyon">
          <option value="goto"          ${step.action==="goto"          ?"selected":""}>Adrese Git</option>
          <option value="refresh"       ${step.action==="refresh"       ?"selected":""}>Yenile</option>
        </optgroup>
        <optgroup label="Etkileşim">
          <option value="click"         ${step.action==="click"         ?"selected":""}>Tıkla</option>
          <option value="type"          ${step.action==="type"          ?"selected":""}>Metin Gir</option>
          <option value="enter"         ${step.action==="enter"         ?"selected":""}>Enter</option>
          <option value="select"        ${step.action==="select"        ?"selected":""}>Seç</option>
          <option value="hover"         ${step.action==="hover"         ?"selected":""}>Üzerine Gel</option>
        </optgroup>
        <optgroup label="Doğrulama">
          <option value="verifyText"    ${step.action==="verifyText"    ?"selected":""}>Metni Doğrula</option>
          <option value="verifyElement" ${step.action==="verifyElement" ?"selected":""}>Element Doğrula</option>
          <option value="wait"          ${step.action==="wait"          ?"selected":""}>Bekle</option>
        </optgroup>
      </select>
      <input type="text" class="s-target" value="${safeTarget}" placeholder="Hedef / URL / Süre">
      <input type="text" class="s-value"  value="${safeValue}"  placeholder="Değer">
      <div class="row-actions">
        <button type="button" class="btn-insert" title="Altına adım ekle" style="background:#17a2b8;color:#fff;border:none;padding:7px 11px;border-radius:4px;cursor:pointer;font-weight:bold;">➕</button>
        <button type="button" class="btn-delete" title="Sil" style="background:#dc3545;color:#fff;border:none;padding:7px 11px;border-radius:4px;cursor:pointer;font-weight:bold;">🗑️</button>
      </div>
    </div>`;
}

function applyModalSmartUI(row) {
    const sel    = row.querySelector(".s-action");
    const target = row.querySelector(".s-target");
    const value  = row.querySelector(".s-value");
    if (sel && target && value) updateStepTargetValue(sel.value, target, value);
}

function drawModalSteps(steps) {
    const body = document.getElementById("stepModalBody");
    body.innerHTML = `
    <div style="display:grid;grid-template-columns:30px 1.5fr 2fr 2fr auto;gap:10px;margin-bottom:5px;padding:0 10px;font-weight:bold;font-size:12px;color:#555;">
        <div></div><div>Aksiyon</div><div>Hedef</div><div>Değer</div><div>İşlem</div>
    </div>
    <div id="stepRowsContainer"></div>
    `;

    const container = document.getElementById("stepRowsContainer");

    container.addEventListener("click", (e) => {
        if (e.target.closest(".btn-insert")) {
            const row = e.target.closest(".step-row");
            if (row) {
                row.insertAdjacentHTML("afterend", getModalRowHTML({ action:"", target:"", value:"", id:"" }));
                applyModalSmartUI(row.nextElementSibling);
            }
        }
        if (e.target.closest(".btn-delete")) {
            e.target.closest(".step-row").remove();
        }
    });

    container.addEventListener("change", (e) => {
        if (e.target.classList.contains("s-action"))
            applyModalSmartUI(e.target.closest(".step-row"));
    });

    if (steps.length === 0) addModalStepRow();
    else steps.forEach(s => {
        container.insertAdjacentHTML("beforeend", getModalRowHTML(s));
        applyModalSmartUI(container.lastElementChild);
    });
}

window.addModalStepRow = function() {
    const container = document.getElementById("stepRowsContainer");
    if (container) {
        container.insertAdjacentHTML("beforeend", getModalRowHTML({ action:"", target:"", value:"", id:"" }));
        applyModalSmartUI(container.lastElementChild);
    }
};

async function openStepModal(id, name) {
    currentModalScenarioId = id;
    document.getElementById("stepModalTitle").innerText = `${name} — Adım Düzenleyici`;
    document.getElementById("stepModalOverlay").classList.add("active");

    const body = document.getElementById("stepModalBody");
    body.innerHTML = `<div style="text-align:center;padding:30px;color:#666;font-weight:bold;">⏳ Adımlar yükleniyor...</div>`;

    const token = localStorage.getItem("jwtToken");
    if (!token) {
        body.innerHTML = `<div style="color:red;text-align:center;padding:20px;">Oturum bulunamadı!</div>`;
        setTimeout(() => window.location.href = "/Html/login.html", 800);
        return;
    }

    try {
        const res = await fetch(`/api/scenarios/${id}`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            drawModalSteps(data.steps || []);
        } else {
            body.innerHTML = `<div style="color:red;text-align:center;padding:20px;">Adımlar yüklenemedi (${res.status})</div>`;
        }
    } catch {
        body.innerHTML = `<div style="color:red;text-align:center;padding:20px;">Sunucuya bağlanılamadı.</div>`;
    }
}

window.closeStepModal = function() {
    document.getElementById("stepModalOverlay").classList.remove("active");
    currentModalScenarioId = null;
};

window.saveModalSteps = async function() {
    if (!currentModalScenarioId) return;

    const rows  = document.querySelectorAll("#stepRowsContainer .step-row");
    const steps = [];

    rows.forEach((row, i) => {
        const idVal  = row.getAttribute("data-id");
        const action = row.querySelector(".s-action")?.value.trim()  || "";
        const target = row.querySelector(".s-target")?.value.trim()  || "";
        const value  = row.querySelector(".s-value")?.value.trim()   || "";
        steps.push({
            id: (idVal && idVal !== "" && idVal !== "null") ? parseInt(idVal) : null,
            stepOrder: i + 1,
            action, target, value
        });
    });

    if (steps.some(s => !s.action))
        return showModernToast("Hata: Aksiyon tipi boş adımlar var!", "error");

    const btn   = document.getElementById("modalSaveBtn");
    const token = localStorage.getItem("jwtToken");

    if (!token) {
        showModernToast("Oturum bulunamadı.", "error");
        setTimeout(() => window.location.href = "/Html/login.html", 300);
        return;
    }

    if (btn) { btn.innerText = "Kaydediliyor..."; btn.disabled = true; }

    try {
        const res = await fetch(`/api/scenarios/${currentModalScenarioId}/steps`, {
            method: "PUT",
            headers: {
                "Authorization": `Bearer ${token}`,
                "Content-Type":  "application/json"
            },
            body: JSON.stringify(steps)
        });

        if (res.ok) {
            showModernToast("Adımlar başarıyla kaydedildi!", "success");
            window.closeStepModal();
            loadSavedScenarios();
        } else {
            showModernToast(`Kayıt başarısız! (${res.status})`, "error");
        }
    } catch {
        showModernToast("Bağlantı hatası!", "error");
    } finally {
        if (btn) { btn.innerText = "Kaydet"; btn.disabled = false; }
    }
};

// Modal Drag & Drop
window.handleModalDragStart = function(e) {
    draggedModalItem = e.target.closest(".step-row");
    e.dataTransfer.effectAllowed = "move";
    setTimeout(() => { if (draggedModalItem) draggedModalItem.classList.add("dragging"); }, 0);
};
window.handleModalDragEnd = function() {
    if (draggedModalItem) draggedModalItem.classList.remove("dragging");
    draggedModalItem = null;
    document.querySelectorAll("#stepRowsContainer .step-row").forEach(r => {
        r.style.borderTop = ""; r.style.borderBottom = "";
    });
};
window.handleModalDragOver = function(e) {
    e.preventDefault();
    const target = e.target.closest(".step-row");
    if (!target || target === draggedModalItem) return;
    document.querySelectorAll("#stepRowsContainer .step-row").forEach(r => {
        r.style.borderTop = ""; r.style.borderBottom = "";
    });
    const rect = target.getBoundingClientRect();
    const isAfter = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
    if (isAfter) target.style.borderBottom = "3px solid #f39c12";
    else         target.style.borderTop    = "3px solid #f39c12";
};
window.handleModalDrop = function(e) {
    e.preventDefault();
    const target = e.target.closest(".step-row");
    document.querySelectorAll("#stepRowsContainer .step-row").forEach(r => {
        r.style.borderTop = ""; r.style.borderBottom = "";
    });
    if (!target || target === draggedModalItem) return;
    const rect    = target.getBoundingClientRect();
    const isAfter = (e.clientY - rect.top) / (rect.bottom - rect.top) > 0.5;
    if (isAfter) target.after(draggedModalItem);
    else         target.before(draggedModalItem);
};

// ==========================================
// BÖLÜM 16: YARDIMCI FONKSİYONLAR
// ==========================================
function showModernToast(message, type = "info") {
    const colors = { success: "#28a745", error: "#dc3545", info: "#007bff", warning: "#f39c12" };
    const toast  = document.createElement("div");
    toast.style.cssText = `
        position:fixed;top:20px;right:-320px;z-index:9999;
        background:${colors[type] || colors.info};color:white;
        padding:14px 20px;border-radius:6px;
        box-shadow:0 4px 12px rgba(0,0,0,0.25);
        font-family:'Inter',sans-serif;font-size:13px;font-weight:bold;
        max-width:300px;white-space:pre-line;line-height:1.4;
        transition:right 0.35s ease,opacity 0.35s;
    `;
    toast.innerText = message;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.right = "20px"; }, 10);
    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.right   = "-320px";
        setTimeout(() => toast.remove(), 380);
    }, 4500);
}

function showModernConfirm(message) {
    return new Promise(resolve => {
        const overlay = document.createElement("div");
        overlay.style.cssText = `
            position:fixed;inset:0;background:rgba(0,0,0,0.55);
            z-index:10000;display:flex;align-items:center;justify-content:center;
            opacity:0;transition:opacity 0.2s;
        `;

        const modal = document.createElement("div");
        modal.style.cssText = `
            background:white;padding:28px 32px;border-radius:8px;
            box-shadow:0 6px 20px rgba(0,0,0,0.3);text-align:center;
            font-family:'Inter',sans-serif;min-width:320px;
            transform:scale(0.85);transition:transform 0.2s;
        `;

        const txt = document.createElement("p");
        txt.innerText = message;
        txt.style.cssText = "margin:0 0 20px;color:#333;font-weight:600;font-size:15px;";

        const cancelBtn  = document.createElement("button");
        cancelBtn.innerText  = "İptal";
        cancelBtn.style.cssText = "padding:8px 16px;margin-right:10px;border:none;border-radius:4px;cursor:pointer;background:#6c757d;color:white;font-weight:bold;font-size:14px;";

        const confirmBtn = document.createElement("button");
        confirmBtn.innerText = "Onayla";
        confirmBtn.style.cssText = "padding:8px 16px;border:none;border-radius:4px;cursor:pointer;background:#dc3545;color:white;font-weight:bold;font-size:14px;";

        const close = (result) => {
            overlay.style.opacity = "0";
            modal.style.transform = "scale(0.85)";
            setTimeout(() => { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 200);
            resolve(result);
        };

        cancelBtn.onclick  = () => close(false);
        confirmBtn.onclick = () => close(true);

        modal.append(txt, cancelBtn, confirmBtn);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        setTimeout(() => {
            overlay.style.opacity = "1";
            modal.style.transform = "scale(1)";
        }, 10);
    });
}

// Logout
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
    logoutBtn.onclick = () => {
        localStorage.removeItem("jwtToken");
        window.location.href = "/Html/login.html";
    };
}