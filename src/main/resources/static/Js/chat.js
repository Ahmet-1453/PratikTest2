(function () {
    function loadScript(src, cb) {
        const s = document.createElement("script");
        s.src = src; s.onload = cb;
        document.head.appendChild(s);
    }

    function initChat() {
        loadScript("/webjars/sockjs-client/1.5.1/sockjs.min.js", function () {
            loadScript("/webjars/stomp-websocket/2.3.4/stomp.min.js", buildChatWidget);
        });
    }

    function buildChatWidget() {
        let myEmail = "Kullanıcı", myName = "K";
        try {
            const token = localStorage.getItem("jwtToken");
            if (token) {
                const p = JSON.parse(decodeURIComponent(
                    atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))
                        .split('').map(c=>'%'+('00'+c.charCodeAt(0).toString(16)).slice(-2)).join('')
                ));
                myEmail = p.sub || "Kullanıcı";
                myName = myEmail.split("@")[0];
            }
        } catch(e) {}

        const style = document.createElement("style");
        style.innerHTML = `
        #aftBubble{position:fixed;bottom:24px;right:24px;width:52px;height:52px;background:#1a1e24;border-radius:50%;cursor:pointer;z-index:99990;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 20px rgba(0,0,0,0.4);transition:0.2s;}
        #aftBubble:hover{transform:scale(1.08);}
        #aftBadge{display:none;position:absolute;top:-2px;right:-2px;background:#e74c3c;color:#fff;border-radius:50%;width:18px;height:18px;font-size:10px;font-weight:700;align-items:center;justify-content:center;border:2px solid #fff;}
        #aftWin{display:none;position:fixed;bottom:88px;right:24px;width:580px;height:460px;background:#fff;border-radius:8px;z-index:99991;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.25);border:1px solid #dde1e7;flex-direction:row;font-family:'Inter','Segoe UI',sans-serif;}
        #aftLeft{width:210px;min-width:210px;background:#1a1e24;display:flex;flex-direction:column;border-right:1px solid #2a3038;}
        #aftLeftHeader{padding:14px 12px 10px;border-bottom:1px solid #2a3038;}
        #aftLeftHeader .me-name{color:#f39c12;font-weight:700;font-size:13px;}
        #aftLeftHeader .me-email{color:#888;font-size:10px;margin-top:2px;}
        #aftSearch{margin:10px 10px 0;padding:7px 10px;border:none;border-radius:6px;background:#242930;color:#fff;font-size:12px;outline:none;width:calc(100% - 20px);box-sizing:border-box;}
        #aftSearch::placeholder{color:#666;}
        #aftUserList{flex:1;overflow-y:auto;padding:6px 0;}
        #aftUserList::-webkit-scrollbar{width:3px;}
        #aftUserList::-webkit-scrollbar-thumb{background:#333;}
        .aft-user-item{display:flex;align-items:center;gap:9px;padding:9px 12px;cursor:pointer;transition:0.15s;}
        .aft-user-item:hover{background:#242930;}
        .aft-user-item.active{background:#2a3038;border-left:3px solid #f39c12;}
        .aft-user-avatar{width:30px;height:30px;border-radius:50%;background:#f39c12;color:#1a1e24;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;}
        .aft-user-avatar.general{background:#3498db;color:#fff;}
        .aft-user-info{overflow:hidden;}
        .aft-user-name{color:#ddd;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        .aft-user-sub{color:#666;font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
        #aftRight{flex:1;display:flex;flex-direction:column;}
        #aftRightHeader{background:#f8f9fb;padding:12px 16px;border-bottom:1px solid #e8ebef;display:flex;align-items:center;justify-content:space-between;}
        #aftRightHeader .chat-with{font-weight:700;color:#1a1e24;font-size:13px;}
        #aftRightHeader .chat-sub{font-size:11px;color:#888;margin-top:1px;}
        #aftCloseBtn{background:none;border:none;cursor:pointer;color:#aaa;font-size:16px;padding:4px;}
        #aftCloseBtn:hover{color:#333;}
        
        /* WHATSAPP BUBBLE CSS GÜNCELLEMELERİ */
        #aftMessages{flex:1;overflow-y:auto;padding:14px 12px;display:flex;flex-direction:column;gap:10px;background:#efeae2;}
        #aftMessages::-webkit-scrollbar{width:4px;}
        #aftMessages::-webkit-scrollbar-thumb{background:#bdc3c7;border-radius:4px;}
        .aft-row{display:flex;align-items:flex-end;gap:7px;}
        .aft-row.mine{flex-direction:row-reverse;}
        .aft-av{width:26px;height:26px;border-radius:50%;background:#dde1e7;color:#555;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex-shrink:0;}
        .aft-av.mine{background:#f39c12;color:#1a1e24;}
        .aft-bwrap{display:flex;flex-direction:column;max-width:230px;}
        .aft-row.mine .aft-bwrap{align-items:flex-end;}
        .aft-sname{font-size:10px;color:#888;margin-bottom:2px;padding:0 3px;}
        .aft-bbl{padding:8px 10px 18px 12px;border-radius:12px;font-size:13px;line-height:1.4;word-break:break-word;box-shadow:0 1px 2px rgba(0,0,0,0.15);position:relative;min-width:60px;}
        .aft-bbl.mine{background:#1a1e24;color:#f39c12;border-bottom-right-radius:0px;}
        .aft-bbl.theirs{background:#fff;color:#2c3e50;border:1px solid #e8ebef;border-bottom-left-radius:0px;}
        .aft-msg-text{display:block;white-space:pre-wrap;padding-right:44px;}
        .aft-time{font-size:10px;color:rgba(0,0,0,0.45);position:absolute;right:8px;bottom:4px;white-space:nowrap;}
        .aft-bbl.mine .aft-time{color:rgba(243,156,18,0.65);}
        .aft-system{text-align:center;font-size:11px;color:#aaa;padding:4px 0;}
        
        #aftInputArea{padding:10px 12px;border-top:1px solid #e8ebef;display:flex;align-items:center;gap:8px;background:#fff;}
        #aftInput{flex:1;padding:8px 14px;border:1px solid #dde1e7;border-radius:20px;font-size:13px;outline:none;font-family:inherit;background:#f8f9fb;transition:0.15s;}
        #aftInput:focus{border-color:#f39c12;background:#fff;}
        #aftSendBtn{width:34px;height:34px;border-radius:50%;background:#f39c12;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:14px;color:#1a1e24;transition:0.15s;flex-shrink:0;}
        #aftSendBtn:hover{background:#e67e22;}
        #aftSendBtn:disabled{background:#ddd;cursor:not-allowed;}
        #aftStatusBar{display:flex;align-items:center;gap:5px;padding:4px 12px;font-size:10px;color:#aaa;background:#f8f9fb;border-top:1px solid #eee;}
        .status-dot{width:7px;height:7px;border-radius:50%;background:#ccc;}
        .status-dot.on{background:#2ecc71;}
        `;
        document.head.appendChild(style);

        const widget = document.createElement("div");
        widget.id = "aftWidget";
        widget.innerHTML = `
            <div id="aftBubble" title="Ekip Sohbeti">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f39c12" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <span id="aftBadge">0</span>
            </div>
            <div id="aftWin">
                <div id="aftLeft">
                    <div id="aftLeftHeader">
                        <div class="me-name">${myName}</div>
                        <div class="me-email">${myEmail}</div>
                    </div>
                    <input id="aftSearch" type="text" placeholder="🔍 Kişi ara...">
                    <div id="aftUserList"><div style="color:#555;font-size:11px;padding:12px;">Yükleniyor...</div></div>
                </div>
                <div id="aftRight">
                    <div id="aftRightHeader">
                        <div>
                            <div class="chat-with" id="aftChatWith">Bir kişi seçin</div>
                            <div class="chat-sub" id="aftChatSub">Başlamak için soldaki listeden seçim yapın</div>
                        </div>
                        <button id="aftCloseBtn" onclick="document.getElementById('aftWin').style.display='none'">✕</button>
                    </div>
                    <div id="aftMessages"><div class="aft-system">Bir kişi seçerek sohbet başlatın 👈</div></div>
                    <div id="aftInputArea">
                        <input id="aftInput" type="text" placeholder="Mesaj yazın..." onkeydown="if(event.key==='Enter')window._aftSend()">
                        <button id="aftSendBtn" onclick="window._aftSend()" disabled>➤</button>
                    </div>
                    <div id="aftStatusBar">
                        <span class="status-dot" id="aftDot"></span>
                        <span id="aftStatusTxt">Bağlanıyor...</span>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(widget);

        let stompClient=null, activeChat=null, unread=0, allUsers=[], historyRequestCount=0;
        const pendingLocalSends = new Set();

        document.getElementById("aftBubble").addEventListener("click", function(){
            const win=document.getElementById("aftWin");
            const isOpen=win.style.display==="flex";
            win.style.display=isOpen?"none":"flex";
            if(!isOpen){resetBadge();loadUsers();}
        });

        document.getElementById("aftSearch").addEventListener("input",function(){
            const q=this.value.toLowerCase();
            renderUserList(allUsers.filter(u=>u.email.toLowerCase().includes(q)||(u.username||"").toLowerCase().includes(q)));
        });

        async function loadUsers(){
            try{
                const token=localStorage.getItem("jwtToken");
                const res=await fetch("/api/chat/users",{headers:{"Authorization":`Bearer ${token}`}});
                if(!res.ok)return;
                allUsers=await res.json();
                renderUserList(allUsers);
            }catch(e){}
        }

        function renderUserList(users){
            const list=document.getElementById("aftUserList");
            list.innerHTML="";
            list.appendChild(makeUserItem("ALL","📢 Genel Kanal","Herkese açık",true));
            users.filter(u=>u.email!==myEmail).forEach(u=>{
                const name=u.username||u.email.split("@")[0];
                list.appendChild(makeUserItem(u.email,name,u.role||u.email,false));
            });
        }

        function makeUserItem(id,name,sub,isGeneral){
            const div=document.createElement("div");
            div.className="aft-user-item"+(activeChat===id?" active":"");
            div.dataset.id=id;
            const initial=isGeneral?"📢":name.charAt(0).toUpperCase();
            div.innerHTML=`
                <div class="aft-user-avatar ${isGeneral?'general':''}">${initial}</div>
                <div class="aft-user-info">
                    <div class="aft-user-name">${name}</div>
                    <div class="aft-user-sub">${sub}</div>
                </div>`;
            div.addEventListener("click",()=>openChat(id,name));
            return div;
        }

        async function openChat(targetId,targetName){
            activeChat=targetId;
            document.getElementById("aftChatWith").textContent=targetId==="ALL"?"📢 Genel Kanal":targetName;
            document.getElementById("aftChatSub").textContent=targetId==="ALL"?"Tüm ekip görebilir":targetId;
            document.getElementById("aftSendBtn").disabled=!stompClient?.connected;
            document.getElementById("aftInput").focus();
            document.querySelectorAll(".aft-user-item").forEach(el=>el.classList.toggle("active",el.dataset.id===targetId));
            await loadHistory(targetId);
        }

        async function loadHistory(targetId){
            historyRequestCount++;
            const currentReqId = historyRequestCount;

            const msgs=document.getElementById("aftMessages");
            msgs.innerHTML=`<div class="aft-system">⏳ Geçmiş yükleniyor...</div>`;
            try{
                const token=localStorage.getItem("jwtToken");
                const url=targetId==="ALL"
                    ?"/api/chat/history/general"
                    :`/api/chat/history?user1=${encodeURIComponent(myEmail)}&user2=${encodeURIComponent(targetId)}`;
                const res=await fetch(url,{headers:{"Authorization":`Bearer ${token}`}});
                const history=await res.json();

                if (currentReqId !== historyRequestCount) return;

                msgs.innerHTML="";
                if(history.length===0){msgs.innerHTML=`<div class="aft-system">Henüz mesaj yok. İlk mesajı siz gönderin! 👋</div>`;return;}
                history.forEach(m=>appendMsg(m.sender,m.content,m.time,m.sender===myEmail));
            }catch(e){
                if (currentReqId === historyRequestCount) {
                    msgs.innerHTML=`<div class="aft-system" style="color:#e74c3c;">Geçmiş yüklenemedi.</div>`;
                }
            }
        }

        // WhatsApp yapısına uygun appendMsg
        function appendMsg(sender,content,time,isMine){
            const msgs=document.getElementById("aftMessages");
            const initial=sender.charAt(0).toUpperCase();
            const row=document.createElement("div");
            row.className="aft-row"+(isMine?" mine":"");
            row.innerHTML=`
                <div class="aft-av ${isMine?'mine':''}">${initial}</div>
                <div class="aft-bwrap">
                    ${!isMine?`<div class="aft-sname">${sender.split("@")[0]}</div>`:''}
                    <div class="aft-bbl ${isMine?'mine':'theirs'}">
                        <span class="aft-msg-text">${esc(content)}</span>
                        <span class="aft-time">${time}</span>
                    </div>
                </div>`;
            msgs.appendChild(row);
            msgs.scrollTop=msgs.scrollHeight;
        }

        function getLocalTimeStamp(){
            const now=new Date();
            const hh=String(now.getHours()).padStart(2,"0");
            const mm=String(now.getMinutes()).padStart(2,"0");
            const dd=String(now.getDate()).padStart(2,"0");
            const mo=String(now.getMonth()+1).padStart(2,"0");
            return `${hh}:${mm} ${dd}.${mo}`;
        }

        function makeDedupKey(sender,receiver,content,time){
            return `${sender}|${receiver}|${content}|${time}`;
        }

        window._aftSend=function(){
            const input=document.getElementById("aftInput");
            const content=input.value.trim();
            if(!content||!activeChat||!stompClient?.connected)return;

            const localTime=getLocalTimeStamp();
            const dedupKey=makeDedupKey(myEmail,activeChat,content,localTime);
            pendingLocalSends.add(dedupKey);

            appendMsg(myEmail,content,localTime,true);

            try {
                stompClient.send("/app/chat.send",{},JSON.stringify({sender:myEmail,receiver:activeChat,content:content}));
                input.value="";
                input.focus();
            } catch (e) {
                console.error("STOMP gönderim hatası", e);
            }
            setTimeout(()=>pendingLocalSends.delete(dedupKey),5000);
        };

        function resetBadge(){
            unread=0;
            const b=document.getElementById("aftBadge");
            b.style.display="none"; b.textContent="0";
        }

        function incBadge(){
            unread++;
            const b=document.getElementById("aftBadge");
            b.textContent=unread>9?"9+":unread;
            b.style.display="flex";
        }

        function setStatus(online){
            document.getElementById("aftDot").className="status-dot"+(online?" on":"");
            document.getElementById("aftStatusTxt").textContent=online?"Bağlı ✅":"Bağlantı kesildi...";
            document.getElementById("aftSendBtn").disabled=!online;
        }

        function connect(){
            const socket=new SockJS("/ws-chat");
            stompClient=Stomp.over(socket);
            stompClient.debug=null;
            stompClient.connect({},function(){
                setStatus(true);
                stompClient.subscribe("/topic/chat.ALL",function(msg){
                    const d=JSON.parse(msg.body);
                    const dupKey=makeDedupKey(d.sender,"ALL",d.content,d.time);
                    if(d.sender===myEmail && pendingLocalSends.has(dupKey)){
                        pendingLocalSends.delete(dupKey);
                        return;
                    }
                    if(activeChat==="ALL")appendMsg(d.sender,d.content,d.time,d.sender===myEmail);
                    else if(d.sender!==myEmail)incBadge();
                });
                stompClient.subscribe("/user/queue/messages",function(msg){
                    const d=JSON.parse(msg.body);
                    const dupKey=makeDedupKey(d.sender,d.receiver,d.content,d.time);
                    if(d.sender===myEmail && pendingLocalSends.has(dupKey)){
                        pendingLocalSends.delete(dupKey);
                        return;
                    }
                    const isRelevant = (d.sender === myEmail && activeChat === d.receiver) || (d.sender !== myEmail && activeChat === d.sender);
                    if (isRelevant) {
                        appendMsg(d.sender, d.content, d.time, d.sender === myEmail);
                    } else if (d.sender !== myEmail) {
                        incBadge();
                    }
                });
            },function(){
                setStatus(false);
                setTimeout(connect,4000);
            });
        }

        function esc(str){return(str||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}

        connect();
        loadUsers();
    }

    document.addEventListener("DOMContentLoaded",function(){
        const path=window.location.pathname.toLowerCase();
        if(path.includes("login")||path.includes("register"))return;
        if(!localStorage.getItem("jwtToken"))return;
        initChat();
    });
})();