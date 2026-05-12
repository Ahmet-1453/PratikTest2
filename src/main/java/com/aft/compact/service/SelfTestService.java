package com.aft.compact.service;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Service
public class SelfTestService {

    private static final Logger logger = LoggerFactory.getLogger(SelfTestService.class);
    private static final String LOGIN_URL  = "http://localhost:8080/Html/login.html";
    private static final String TEST_EMAIL = "hasan.oguz@akgun.com.tr";
    private static final String TEST_PASS  = "144453";

    public Map<String, Object> runSelfTest() {
        Map<String, Object> result = new HashMap<>();
        WebDriver driver = null;
        long start = System.currentTimeMillis();

        logger.info("🔬 [SELF-TEST] Baslatiliyor...");

        try {
            ChromeOptions options = new ChromeOptions();
            options.addArguments("--headless=new");
            options.addArguments("--no-sandbox");
            options.addArguments("--disable-dev-shm-usage");
            options.addArguments("--window-size=1920,1080");
            options.addArguments("--disable-gpu");
            driver = new ChromeDriver(options);

            WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(20));

            // ADIM 1: Login sayfasına git
            driver.get(LOGIN_URL);
            wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("username")));
            logger.info("✅ [SELF-TEST] ADIM 1: Login sayfasi yuklendi");

            // ADIM 2: Bilgileri gir
            driver.findElement(By.id("username")).clear();
            driver.findElement(By.id("username")).sendKeys(TEST_EMAIL);
            driver.findElement(By.id("password")).clear();
            driver.findElement(By.id("password")).sendKeys(TEST_PASS);
            logger.info("✅ [SELF-TEST] ADIM 2: Kullanici bilgileri girildi");

            // ADIM 3: Login butonuna tıkla
            driver.findElement(By.cssSelector("button[type='submit']")).click();
            logger.info("✅ [SELF-TEST] ADIM 3: Login butonuna tiklandi");

            // ADIM 4: Dashboard yüklemesini bekle
            wait.until(ExpectedConditions.urlContains("dashboard"));
            logger.info("✅ [SELF-TEST] ADIM 4: Dashboard yuklendi: {}", driver.getCurrentUrl());

            long ms = System.currentTimeMillis() - start;
            result.put("status", "SUCCESS");
            result.put("message", "Self-Test BASARILI - Login ve Dashboard dogrulandi");
            result.put("durationMs", ms);
            result.put("finalUrl", driver.getCurrentUrl());

        } catch (Exception e) {
            long ms = System.currentTimeMillis() - start;
            logger.error("❌ [SELF-TEST] BASARISIZ: {}", e.getMessage());
            result.put("status", "FAILED");
            result.put("message", "Self-Test BASARISIZ: " + e.getMessage());
            result.put("durationMs", ms);
            result.put("error", e.getClass().getSimpleName());
        } finally {
            if (driver != null) {
                driver.quit();
                logger.info("🔒 [SELF-TEST] ChromeDriver kapatildi");
            }
        }

        return result;
    }
}