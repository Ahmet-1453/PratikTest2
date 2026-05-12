package com.aft.compact.service;

import com.aft.compact.entity.*;
import com.aft.compact.repository.*;
import org.openqa.selenium.*;
import org.openqa.selenium.NoSuchElementException;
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

import java.time.Duration;
import java.util.*;
import java.util.concurrent.CompletableFuture;

@Service
public class TestRunnerService {

    private static final Logger logger = LoggerFactory.getLogger(TestRunnerService.class);
    private static final int MAX_RETRIES = 3;
    private static final int DEFAULT_TIMEOUT_SECONDS = 15;

    @Autowired private ScenarioRepository     scenarioRepository;
    @Autowired private TestRunRepository      testRunRepository;
    @Autowired private NotificationRepository notificationRepository;
    @Autowired private TestRunStepRepository  testRunStepRepository;
    @Autowired private UserRepository         userRepository;
    @Autowired private AuditLogService        auditLogService;

    @Async("testExecutorPool")
    @Transactional
    public CompletableFuture<String> runScenerio(Long scenarioId) throws Exception {

        Scenario scenario = scenarioRepository.findById(scenarioId)
                .orElseThrow(() -> new RuntimeException("Senaryo bulunamadı!"));

        List<TestStep> steps = new ArrayList<>(scenario.getSteps());

        WebDriver driver    = null;
        StringBuilder report = new StringBuilder();
        TestRun testRun     = new TestRun();
        testRun.setScenario(scenario);
        testRun.setRunDate(java.time.LocalDateTime.now());

        long    startTime = System.currentTimeMillis();
        boolean isSuccess = true;

        report.append("==================================================\n");
        report.append("AFT COMPACT TEST MOTORU BASLATILDI\n");
        report.append("Senaryo: [").append(scenario.getScenarioName()).append("]\n");
        report.append("Toplam Adim: ").append(steps.size()).append("\n");
        report.append("==================================================\n\n");

        // Adım sonuçlarını tutacak liste
        List<TestRunStep> runSteps   = new ArrayList<>();
        int               stepCounter = 1;

        try {
            driver = createWebDriver();
            driver.manage().window().maximize();

            logger.info("Test baslat: scenarioId={}, steps={}", scenarioId, steps.size());

            for (TestStep step : steps) {
                report.append(String.format(
                        "[%d. Adim] '%s' -> '%s' Isleniyor... ",
                        stepCounter, step.getAction(), step.getTarget()));

                long        stepStart = System.currentTimeMillis();
                TestRunStep runStep   = new TestRunStep();
                runStep.setStepOrder(stepCounter);
                runStep.setAction(step.getAction());
                runStep.setTarget(step.getTarget());
                runStep.setValue(step.getValue());

                try {
                    executeStepWithRetry(driver, step, 0);
                    report.append("BASARILI\n");
                    runStep.setSuccess(true);
                    runStep.setDurationMs(System.currentTimeMillis() - stepStart);
                    stepCounter++;
                    Thread.sleep(500);
                } catch (Exception stepError) {
                    report.append("BASARISIZ!\n");
                    if (driver != null) {
                        report.append("   Kaza Ani URL: ")
                                .append(driver.getCurrentUrl()).append("\n");
                    }
                    runStep.setSuccess(false);
                    runStep.setErrorMessage(stepError.getMessage());
                    runStep.setDurationMs(System.currentTimeMillis() - stepStart);
                    runSteps.add(runStep);
                    isSuccess = false;
                    throw stepError;
                }
                runSteps.add(runStep);
            }

            report.append("\nTUM Test Adimlari Basarili Tamamlandi!");
            logger.info("Test basarili: scenarioId={}", scenarioId);

        } catch (StaleElementReferenceException e) {
            isSuccess = false;
            report.append("   Hata: StaleElementReferenceException\n");
            report.append("   Detay: Element DOM'den kaldirildi veya sayfa degisti\n");
            logger.error("StaleElementReferenceException: {}", e.getMessage());

        } catch (NoSuchElementException e) {
            isSuccess = false;
            report.append("   Hata: NoSuchElementException\n");
            report.append("   Detay: Aranan element sayfada bulunamadi\n");
            logger.error("NoSuchElementException: {}", e.getMessage());

        } catch (TimeoutException e) {
            isSuccess = false;
            report.append("   Hata: TimeoutException\n");
            report.append("   Detay: Element ").append(DEFAULT_TIMEOUT_SECONDS)
                    .append(" saniyede bulunamadi\n");
            logger.error("TimeoutException: {}", e.getMessage());

        } catch (Exception e) {
            isSuccess = false;
            report.append("   Hata: ").append(e.getClass().getSimpleName()).append("\n");
            if (e.getMessage() != null) {
                report.append("   Detay: ").append(e.getMessage().split("\n")[0]).append("\n");
            }
            logger.error("Test hatasi: ", e);

        } finally {
            // Ekran görüntüsü
            if (!isSuccess && driver instanceof TakesScreenshot) {
                try {
                    String ss = ((TakesScreenshot) driver).getScreenshotAs(OutputType.BASE64);
                    testRun.setScreenshotBase64(ss);
                    report.append("\nOlay Yeri Fotografı Basariyla Cekildi.");
                    logger.info("Ekran goruntusu alindi.");
                } catch (Exception snapError) {
                    report.append("\nFotograf Cekilemedi: ").append(snapError.getMessage());
                    logger.error("Ekran goruntusu alinamadi: {}", snapError.getMessage());
                }
            }

            // Driver kapat
            if (driver != null) {
                try { driver.quit(); }
                catch (Exception e) {
                    logger.error("Driver kapatilirken hata: {}", e.getMessage());
                }
            }

            long endTime = System.currentTimeMillis();
            testRun.setDurationInSeconds((endTime - startTime) / 1000);
            testRun.setSuccess(isSuccess);
            testRun.setErrorMessage(report.toString());

            // TestRun kaydet
            testRunRepository.save(testRun);
            logger.info("Test kaydedildi: id={}, success={}, duration={}s",
                    testRun.getId(), testRun.isSuccess(), testRun.getDurationInSeconds());

            // TestRunStep kayıtlarını kaydet
            try {
                for (TestRunStep rs : runSteps) {
                    rs.setTestRun(testRun);
                    testRunStepRepository.save(rs);
                }
            } catch (Exception e) {
                logger.error("TestRunStep kaydedilirken hata: {}", e.getMessage());
            }

            // AuditLog ve Notification — ana akışı etkilememesi için try-catch
            try {
                auditLogService.log(
                        "sistem", "RUN_TEST",
                        "Senaryo #" + scenarioId + " [" + scenario.getScenarioName()
                                + "] kosturuldu - " + (isSuccess ? "BASARILI" : "BASARISIZ")
                );

                Notification notif = new Notification();
                userRepository.findByEmail("hasan.oguz@akgun.com.tr").ifPresent(u -> {
                    notif.setUser(u);
                });
                notif.setTitle(isSuccess ? "Test Basarili" : "Test Basarisiz");
                notif.setMessage("Senaryo #" + scenarioId
                        + " [" + scenario.getScenarioName() + "] tamamlandi.");
                notif.setType(isSuccess ? "SUCCESS" : "FAILED");
                notificationRepository.save(notif);
            } catch (Exception e) {
                logger.error("Audit/Notification hatasi (test etkilenmedi): {}", e.getMessage());
            }
        }

        return CompletableFuture.completedFuture(report.toString());
    }

    @Async("testExecutorPool")
    @Transactional
    public CompletableFuture<String> runScenerioWithTrigger(Long scenarioId,
                                                            String triggeredBy) throws Exception {
        CompletableFuture<String> result = runScenerio(scenarioId);
        String report = result.get();

        try {
            List<TestRun> runs = testRunRepository.findAll();
            if (!runs.isEmpty()) {
                TestRun lastRun = runs.get(runs.size() - 1);
                if (lastRun.getScenario() != null
                        && lastRun.getScenario().getId().equals(scenarioId)) {
                    lastRun.setTriggeredBy(triggeredBy);
                    testRunRepository.save(lastRun);
                }
            }
        } catch (Exception ignored) {}

        try {
            auditLogService.log(
                    triggeredBy, "SCHEDULED_RUN",
                    "Senaryo #" + scenarioId + " otomatik kosturuldu (" + triggeredBy + ")"
            );
        } catch (Exception ignored) {}

        return CompletableFuture.completedFuture(report);
    }

    private void executeStepWithRetry(WebDriver driver, TestStep step,
                                      int attempt) throws Exception {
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
        String value  = step.getValue();

        WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(DEFAULT_TIMEOUT_SECONDS));

        switch (action) {
            case "goto":
                driver.get(target);
                wait.until(d -> ((JavascriptExecutor) d)
                        .executeScript("return document.readyState").equals("complete"));
                try {
                    WebDriverWait cookieWait = new WebDriverWait(driver, Duration.ofSeconds(3));
                    WebElement cookieButton = cookieWait.until(
                            ExpectedConditions.elementToBeClickable(By.xpath(
                                    "//button[contains(translate(.," +
                                            "'ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜ'," +
                                            "'abcdefghijklmnopqrstuvwxyzçğıöşü'),'kabul et')] | " +
                                            "//button[contains(translate(.," +
                                            "'ABCDEFGHIJKLMNOPQRSTUVWXYZ'," +
                                            "'abcdefghijklmnopqrstuvwxyz'),'accept')]"
                            ))
                    );
                    cookieButton.click();
                    Thread.sleep(500);
                } catch (TimeoutException e) {
                    // çerez yok, devam
                } catch (Exception ignored) {}
                break;

            case "refresh":
                driver.navigate().refresh();
                break;

            case "click":
                wait.until(ExpectedConditions.elementToBeClickable(getLocator(target))).click();
                break;

            case "type":
                WebElement inputEl = wait.until(
                        ExpectedConditions.elementToBeClickable(getLocator(target)));
                inputEl.clear();
                inputEl.sendKeys(value);
                break;

            case "wait":
                Thread.sleep((long) Integer.parseInt(target) * 1000);
                break;

            case "select":
                new Select(wait.until(
                        ExpectedConditions.elementToBeClickable(getLocator(target))))
                        .selectByVisibleText(value);
                break;

            case "hover":
                new Actions(driver).moveToElement(
                        wait.until(ExpectedConditions.visibilityOfElementLocated(
                                getLocator(target)))).perform();
                break;

            case "verifyText":
                String actualText = wait.until(
                                ExpectedConditions.presenceOfElementLocated(getLocator(target)))
                        .getText();
                if (!actualText.contains(value) && !actualText.equals(value)) {
                    throw new AssertionError("Dogrulama Hatasi: '" + value
                            + "' bulunamadi! Gelen: " + actualText);
                }
                break;

            case "verifyElement":
                if (wait.until(ExpectedConditions.presenceOfElementLocated(
                        getLocator(target))) == null) {
                    throw new AssertionError(
                            "Dogrulama Hatasi: Element ekranda yok! Hedef: " + target);
                }
                break;

            case "enter":
                wait.until(ExpectedConditions.elementToBeClickable(getLocator(target)))
                        .sendKeys(Keys.ENTER);
                break;

            default:
                throw new IllegalArgumentException("Bilinmeyen Aksiyon Tipi: " + action);
        }
    }

    private By getLocator(String target) {
        if (target.startsWith("//") || target.startsWith("(")) return By.xpath(target);
        else if (target.startsWith("#"))    return By.id(target.substring(1));
        else if (target.startsWith("."))    return By.className(target.substring(1));
        else if (target.startsWith("css=")) return By.cssSelector(target.substring(4));
        else                                return By.name(target);
    }

    private WebDriver createWebDriver() {
        ChromeOptions options = new ChromeOptions();
        options.addArguments(
                "user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36");
        options.addArguments("--disable-blink-features=AutomationControlled");
        options.setExperimentalOption("excludeSwitches",
                Collections.singletonList("enable-automation"));
        options.setExperimentalOption("useAutomationExtension", false);
        options.addArguments("--no-sandbox", "--disable-dev-shm-usage",
                "--disable-plugins", "--start-maximized");

        Map<String, Object> prefs = new HashMap<>();
        prefs.put("credentials_enable_service", false);
        prefs.put("profile.password_manager_enabled", false);
        options.setExperimentalOption("prefs", prefs);

        WebDriver driver = new ChromeDriver(options);
        ((JavascriptExecutor) driver).executeScript(
                "Object.defineProperty(navigator, 'webdriver', {get: () => false})");
        return driver;
    }
}