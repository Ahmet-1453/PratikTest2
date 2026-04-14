document.getElementById("registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    const fullName = document.getElementById("username").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const mesajKutusu = document.getElementById("registerMesaj");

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

    if (password.length < 6) {
        return showMessage("Hata: Şifreniz en az 6 karakter olmalıdır!", true);
    }

    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: fullName, email: email, password: password })
        });

        if (response.ok) {
            showMessage("Kayıt başarılı! Giriş sayfasına yönlendiriliyorsunuz...", false);
            setTimeout(() => {
                window.location.href = "/Html/login.html";
            }, 2000);
        } else {
            const errorText = await response.text();
            const finalError = errorText ? errorText : "Bu e-posta zaten sistemde kayıtlı!";
            showMessage("Hata: " + finalError, true);
        }
    } catch (error) {
        showMessage("Kritik Hata: Sunucu (Java) şu an kapalı veya yanıt vermiyor!", true);
    }
});