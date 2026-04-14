document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("jwtToken");
    if (!token) {
        window.location.href = "/Html/login.html";
        return;
    }
    try {
        const base64Url = token.split('.')[1];
        if (!base64Url) throw new Error("Invalid token format");
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join('')));

        const profileEmailField = document.getElementById("profileEmail");
        if (profileEmailField) profileEmailField.value = payload.sub;
    } catch (error) {
        console.error("Token parse hatası:", error);
        localStorage.removeItem("jwtToken");
        window.location.replace("/Html/login.html");
    }
});

document.querySelector(".update-btn").addEventListener("click", async () => {
    const email = document.getElementById("profileEmail").value;
    const newPassword = document.getElementById("newPassword").value;
    const feedbackBox = document.getElementById("feedbackBox");

    const showMessage = (mesaj, isError) => {
        feedbackBox.style.display = "block";
        feedbackBox.style.padding = "10px";
        feedbackBox.style.marginTop = "10px";
        feedbackBox.style.borderRadius = "5px";
        feedbackBox.style.fontWeight = "bold";
        feedbackBox.style.color = isError ? "#721c24" : "#155724";
        feedbackBox.style.backgroundColor = isError ? "#f8d7da" : "#d4edda";
        feedbackBox.innerText = mesaj;
    };

    if (!newPassword || newPassword.trim() === "" || newPassword.length < 6) {
        return showMessage("Lütfen en az 6 karakterli yeni bir şifre giriniz!", true);
    }

    try {
        const response = await fetch("/api/auth/update-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, newPassword: newPassword })
        });

        if (response.ok) {
            showMessage("Şifreniz başarıyla güncellendi! Güvenliğiniz için lütfen yeniden giriş yapın.", false);
            localStorage.removeItem("jwtToken");
            setTimeout(() => { window.location.replace("/Html/login.html"); }, 2000);
        } else {
            const errorMsg = await response.text();
            showMessage("Güncelleme başarısız: " + errorMsg, true);
        }
    } catch (error) {
        showMessage("Sunucu bağlantı hatası!", true);
    }
});