package com.aft.compact.service;

import com.aft.compact.entity.Scenario;
import com.aft.compact.entity.TestRun;
import com.aft.compact.entity.TestStep;
import com.aft.compact.repository.ScenarioRepository;
import com.aft.compact.repository.TestRunRepository;
import org.openqa.selenium.*;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.interactions.Actions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;

import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Service
public class TestRunnerService {

    private static final Logger logger = LoggerFactory.getLogger(TestRunnerService.class);
    private static final int MAX_RETRIES = 3;
    private static final int DEFAULT_TIMEOUT_SECONDS = 15;

    @Autowired
    private ScenarioRepository scenarioRepository;

    @Autowired
    private TestRunRepository testRunRepository;

    // QA DÜZELTMESİ: Tüm test süreci tek bir güvenli Transaction içine alındı
    @Async("testExecutorPool")
    @Transactional
    public CompletableFuture<String> runScenerio(Long scenarioId) throws Exception {
        Scenario scenario = scenarioRepository.findById(scenarioId)
                .orElseThrow(() -> new RuntimeException("Senaryo bulunamadı!"));

        // QA DÜZELTMESİ: Async thread'de Lazy Loading patlamaması için listeyi garantiye alıyoruz (Detach)
        List<TestStep> steps = new ArrayList<>(scenario.getSteps());

        WebDriver driver = null;
        StringBuilder report = new StringBuilder();
        TestRun testRun = new TestRun();
        testRun.setScenario(scenario);
        testRun.setRunDate(java.time.LocalDateTime.now());

        long startTime = System.currentTimeMillis();
        boolean isSuccess = true;
        String base64Screenshot = null;
        String errorLog = null;

        // 🟢 DÜZELTME: Senin kodunda burada tırnak işaretleri (syntax) karışmıştı, onları düzelttim.
        report.append("==================================================\n");
        report.append("🚀 AFT COMPACT TEST MOTORU BAŞLATILDI\n");
        report.append("Senaryo: [").append(scenario.getScenarioName()).append("]\n");
        report.append("Toplam Adım: ").append(steps.size()).append("\n");
        report.append("==================================================\n\n");

        int stepCounter = 1; // Adım sayacı

        try {
            driver = createWebDriver();
            driver.manage().window().maximize();

            logger.info("Test başlat: scenarioId={}, steps={}", scenarioId, steps.size());

            // Garantiye aldığımız 'steps' listesi üzerinden dönüyoruz
            for (TestStep step : steps) {

                report.append(String.format("⏳ [%d. Adım] '%s' -> '%s' İşleniyor... ", stepCounter, step.getAction(), step.getTarget()));

                try {
                    executeStepWithRetry(driver, step, 0);
                    report.append("✅ BAŞARILI\n");
                    stepCounter++;
                    Thread.sleep(500);
                } catch (Exception stepError) {
                    report.append("❌ BAŞARISIZ!\n");

                    if (driver != null) {
                        report.append("   ↳ Kaza Anı URL: ").append(driver.getCurrentUrl()).append("\n");
                    }
                    isSuccess = false;
                    throw stepError; // 🟢 NOT: Bu throw, aşağıdaki senin yazdığın catch bloklarına düşmesini sağlar!
                }
            }

            report.append("\n🎉 TÜM Test Adımları Başarılı Tamamlandı!");
            logger.info("Test başarılı: scenarioId={}", scenarioId);

            // 🟢 Senin yazdığın detaylı catch blokları BURADA AYNNEN KORUNDU
        } catch (StaleElementReferenceException e) {
            errorLog = "StaleElementReferenceException - Element referans kaybetti: " + e.getMessage();
            isSuccess = false;
            report.append("   ↳ Hata: StaleElementReferenceException\n");
            report.append("   ↳ Detay: Element DOM'den kaldırıldı veya sayfa değişti\n");
            logger.error("StaleElementReferenceException: {}", errorLog);

        } catch (NoSuchElementException e) {
            errorLog = "NoSuchElementException - Element bulunamadı: " + e.getMessage();
            isSuccess = false;
            report.append("   ↳ Hata: NoSuchElementException\n");
            report.append("   ↳ Detay: Aranan element sayfada bulunamadı\n");
            logger.error("NoSuchElementException: {}", errorLog);

        } catch (TimeoutException e) {
            errorLog = "TimeoutException - Zaman aşımı: " + e.getMessage();
            isSuccess = false;
            report.append("   ↳ Hata: TimeoutException\n");
            report.append("   ↳ Detay: Element ").append(DEFAULT_TIMEOUT_SECONDS).append(" saniyede bulunamadı\n");
            logger.error("TimeoutException: {}", errorLog);

        } catch (Exception e) {
            errorLog = e.getClass().getSimpleName() + " - " + e.getMessage();
            isSuccess = false;
            report.append("   ↳ Hata: ").append(e.getClass().getSimpleName()).append("\n");
            report.append("   ↳ Detay: ").append(e.getMessage().split("\n")[0]).append("\n");
            logger.error("Test hatası: ", e);

        } finally {
            // 📸 Olay Yeri Fotoğrafını Çekme Kısmı
            if (!isSuccess && driver != null && driver instanceof TakesScreenshot) {
                try {
                    base64Screenshot = ((TakesScreenshot) driver).getScreenshotAs(OutputType.BASE64);
                    testRun.setScreenshotBase64(base64Screenshot);
                    report.append("\n📸 Olay Yeri Fotoğrafı Başarıyla Çekildi.");
                    logger.info("📸 Olay yeri fotoğrafı başarıyla çekildi.");
                } catch (Exception snapError) {
                    report.append("\n⚠️ Fotoğraf Çekilemedi: ").append(snapError.getMessage());
                    logger.error("Ekran görüntüsü alınamadı: " + snapError.getMessage());
                }
            }

            // 🟢 EKSİKTİ, EKLENDİ: Tarayıcıyı mutlaka kapatmalıyız, yoksa arka planda Chrome RAM'i şişirir!
            if (driver != null) {
                try {
                    driver.quit();
                } catch (Exception driverError) {
                    logger.error("Driver kapatılırken hata oluştu: {}", driverError.getMessage());
                }
            }

            long endTime = System.currentTimeMillis();
            testRun.setDurationInSeconds((endTime - startTime) / 1000);
            testRun.setSuccess(isSuccess);

            // 🟢 DÜZELTME: Veritabanına errorLog değil, o fıstık gibi hazırladığımız "report" (terminal logu) kaydedilmeli!
            testRun.setErrorMessage(report.toString());

            // Veritabanına kaydetme işini method ile yapıyoruz (Ana Transaction'a dahil olur)
            saveTestRunResult(testRun);
        }

        return CompletableFuture.completedFuture(report.toString());
    }

    private void saveTestRunResult(TestRun testRun) {
        testRunRepository.save(testRun);
        logger.info("Test kaydedildi: id={}, success={}, duration={}s",
                testRun.getId(), testRun.isSuccess(), testRun.getDurationInSeconds());
    }

    private void executeStepWithRetry(WebDriver driver, TestStep step, int attempt) throws Exception {
        try {
            executeStep(driver, step);
        } catch (StaleElementReferenceException e) {
            if (attempt < MAX_RETRIES) {
                logger.warn("StaleElementReferenceException, retry {}/{}", attempt + 1, MAX_RETRIES);
                Thread.sleep(500);
                executeStepWithRetry(driver, step, attempt + 1);
            } else {
                throw e;
            }
        }
    }

    private void executeStep(WebDriver driver, TestStep step) throws Exception {
        String action = step.getAction();
        String target = step.getTarget();
        String value = step.getValue();

        WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(DEFAULT_TIMEOUT_SECONDS));

        switch (action) {
            case "goto":
                logger.debug("Navigating to: {}", target);
                driver.get(target);
                wait.until(d -> ((JavascriptExecutor) d)
                        .executeScript("return document.readyState").equals("complete"));

                try {
                    System.out.println("Çerez paneli aranıyor...");
                    WebDriverWait cookieWait = new WebDriverWait(driver, Duration.ofSeconds(3));
                    WebElement cookieButton = cookieWait.until(
                            ExpectedConditions.elementToBeClickable(
                                    By.xpath(
                                            "//button[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜ', 'abcdefghijklmnopqrstuvwxyzçğıöşü'), 'kabul et')] | " +
                                                    "//button[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'accept')]"
                                    )
                            )
                    );
                    cookieButton.click();
                    System.out.println("Otomatik Çerez (Cookie) onayı geçildi.");
                    Thread.sleep(500);
                } catch (TimeoutException e) {
                    System.out.println("Çerez paneli bulunamadı, teste devam ediliyor.");
                } catch (Exception e) {
                    System.out.println("Çerez butonuna tıklanamadı: " + e.getMessage());
                }
                break;

            case "refresh":
                logger.debug("Refreshing page");
                driver.navigate().refresh();
                break;

            case "click":
                logger.debug("Clicking element: {}", target);
                WebElement clickElement = wait.until(
                        ExpectedConditions.elementToBeClickable(getLocator(target))
                );
                clickElement.click();
                break;

            case "type":
                logger.debug("Typing text: {} into {}", value, target);
                WebElement inputElement = wait.until(
                        ExpectedConditions.elementToBeClickable(getLocator(target))
                );
                inputElement.clear();
                inputElement.sendKeys(value);
                break;

            case "wait":
                int seconds = Integer.parseInt(target);
                logger.debug("Waiting {} seconds", seconds);
                Thread.sleep((long) seconds * 1000);
                break;

            case "select":
                logger.debug("Selecting option: {} from {}", value, target);
                WebElement selectElement = wait.until(
                        ExpectedConditions.elementToBeClickable(getLocator(target))
                );
                new Select(selectElement).selectByVisibleText(value);
                break;

            case "hover":
                logger.debug("Hovering over: {}", target);
                WebElement hoverElement = wait.until(
                        ExpectedConditions.visibilityOfElementLocated(getLocator(target))
                );
                new Actions(driver).moveToElement(hoverElement).perform();
                break;

            case "verifyText":
                logger.debug("Verifying text: {} in {}", value, target);
                String actualText = wait.until(
                        ExpectedConditions.presenceOfElementLocated(getLocator(target))
                ).getText();

                if (!actualText.contains(value) && !actualText.equals(value)) {
                    throw new AssertionError("Doğrulama Hatası: Ekranda '" + value
                            + "' Yazısı Bulunamadı! Gelen: " + actualText);
                }
                break;

            case "verifyElement":
                logger.debug("Verifying element exists: {}", target);
                boolean isPresent = wait.until(
                        ExpectedConditions.presenceOfElementLocated(getLocator(target))
                ) != null;

                if (!isPresent) {
                    throw new AssertionError("Doğrulama Hatası: Aranan Element Ekranda Yok! Hedef: " + target);
                }
                break;

            case "enter":
                logger.debug("Pressing Enter on: {}", target);
                WebElement enterElement = wait.until(
                        ExpectedConditions.elementToBeClickable(getLocator(target))
                );
                enterElement.sendKeys(Keys.ENTER);
                break;

            default:
                throw new IllegalArgumentException("Bilinmeyen Aksiyon Tipi: " + action);
        }
    }

    private By getLocator(String target) {
        if (target.startsWith("//") || target.startsWith("(")) {
            return By.xpath(target);
        } else if (target.startsWith("#")) {
            return By.id(target.substring(1));
        } else if (target.startsWith(".")) {
            return By.className(target.substring(1));
        } else if (target.startsWith("css=")) {
            return By.cssSelector(target.substring(4));
        } else {
            return By.name(target);
        }
    }

    private WebDriver createWebDriver() {
        ChromeOptions options = new ChromeOptions();

        options.addArguments("user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
        options.addArguments("--disable-blink-features=AutomationControlled");
        options.setExperimentalOption("excludeSwitches", java.util.Collections.singletonList("enable-automation"));
        options.setExperimentalOption("useAutomationExtension", false);
        options.addArguments("--no-sandbox");
        options.addArguments("--disable-dev-shm-usage");
        options.addArguments("--disable-plugins");
        options.addArguments("--start-maximized");

        Map<String, Object> prefs = new HashMap<>();
        prefs.put("credentials_enable_service", false);
        prefs.put("profile.password_manager_enabled", false);
        options.setExperimentalOption("prefs", prefs);

        WebDriver driver = new ChromeDriver(options);

        // QA DÜZELTMESİ: ShutdownHook kaldırıldı! driver.quit() zaten finally içinde güvenle çalışıyor.

        ((JavascriptExecutor) driver).executeScript(
                "Object.defineProperty(navigator, 'webdriver', {get: () => false})"
        );

        return driver;
    }

    @Async("testExecutorPool")
    @Transactional
    public CompletableFuture<String> runScenerioWithTrigger(Long scenarioId, String triggeredBy) throws Exception {
        // Mevcut motoru çağır, sonucu al
        CompletableFuture<String> result = runScenerio(scenarioId);
        String report = result.get();

        // triggeredBy bilgisini son kaydedilen TestRun'a işle
        try {
            java.util.List<com.aft.compact.entity.TestRun> runs =
                    testRunRepository.findAll();
            if (!runs.isEmpty()) {
                com.aft.compact.entity.TestRun lastRun = runs.get(runs.size() - 1);
                if (lastRun.getScenario() != null &&
                        lastRun.getScenario().getId().equals(scenarioId)) {
                    lastRun.setTriggeredBy(triggeredBy);
                    testRunRepository.save(lastRun);
                }
            }
        } catch (Exception ignored) {
        }

        return CompletableFuture.completedFuture(report);
    }
}