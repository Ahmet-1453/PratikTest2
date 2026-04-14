document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const mesajKutusu = document.getElementById("loginMesaj");

    const showMessage = (mesaj, isError) => {
        mesajKutusu.style.display = "block";
        mesajKutusu.style.padding = "10px";
        mesajKutusu.style.borderRadius = "5px";
        mesajKutusu.style.marginTop = "10px";
        mesajKutusu.style.fontWeight = "bold";
        mesajKutusu.style.color = isError ? "#721c24" : "#155724";
        mesajKutusu.style.backgroundColor = isError ? "#f8d7da" : "#d4edda";
        mesajKutusu.innerText = mesaj;
    };

    if (!email || !password) {
        return showMessage("Hata: Lütfen e-posta ve şifrenizi giriniz!", true);
    }

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
        });

        if (response.ok) {
            showMessage("Giriş başarılı! Panele yönlendiriliyorsunuz...", false);

            let rawResponse = await response.text();
            rawResponse = rawResponse.trim();

            if (rawResponse.startsWith('"') && rawResponse.endsWith('"')) {
                rawResponse = rawResponse.substring(1, rawResponse.length - 1);
            }
            let finalToken = rawResponse;

            console.log("Kaydedilen Token:", finalToken);
            localStorage.setItem("jwtToken", finalToken);

            setTimeout(() => {
                window.location.href = "/Html/dashboard.html";
            }, 1000);

        } else {
            showMessage("Giriş başarısız! E-posta veya şifre hatalı.", true);
        }
    } catch (error) {
        showMessage("Kritik Hata: Sisteme bağlanılamadı. Sunucu açık mı?", true);
    }
});