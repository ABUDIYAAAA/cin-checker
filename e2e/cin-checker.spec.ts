import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("CIN & LLPIN Checker E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("renders cleanly and shows inline notice on empty submit", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: /CIN & LLPIN Checker/i })
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Decode CINs and LLPINs" })
      .click();

    await expect(page.locator("main").getByRole("alert")).toContainText(
      "Paste at least one CIN or LLPIN to decode."
    );
  });

  test("loads sample dataset, decodes valid & invalid entries, and fits viewport without horizontal overflow", async ({
    page,
    isMobile,
  }) => {
    await page.getByRole("button", { name: "Load sample" }).click();

    const results = page.getByRole("region", { name: "Decoded results" });
    await expect(results).toBeVisible();
    await expect(results).toContainText("10 checked");
    await expect(results).toContainText("7 valid");
    await expect(results).toContainText("3 invalid");

    // Check decoded fields and inline error reasons
    const container = isMobile
      ? results.locator("div.md\\:hidden")
      : results.locator("table");

    await expect(container).toBeVisible();
    await expect(container).toContainText("L17110MH1973PLC019786");
    await expect(container).toContainText("Maharashtra");
    await expect(container).toContainText("Public Limited Company");
    await expect(container).toContainText("019786");
    await expect(container).toContainText("AAA-1234");
    await expect(container).toContainText("Limited Liability Partnership");
    await expect(container).toContainText("Missing hyphen");
    await expect(container).toContainText("Unknown state code 'ZZ'");
    await expect(container).toContainText("20 characters");

    // Clicking a valid CIN toggles its 6-segment breakdown
    await container
      .getByRole("button", { name: "L17110MH1973PLC019786" })
      .click();
    await expect(
      container.getByLabel("Segment breakdown for L17110MH1973PLC019786")
    ).toContainText("ROC Reg. No.");

    // Ensure no unintended horizontal page overflow on mobile or desktop
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);
  });

  test("filters results by Valid / Invalid and resets on Clear or new submit", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Load sample" }).click();

    await page.getByRole("tab", { name: "Invalid" }).click();
    await expect(page.getByRole("tab", { name: "Invalid" })).toHaveAttribute(
      "aria-selected",
      "true"
    );

    const results = page.getByRole("region", { name: "Decoded results" });
    await expect(results).not.toContainText("L17110MH1973PLC019786");
    await expect(results).toContainText("AAB5678");

    // Submitting a new list should reset filter back to All
    const textarea = page.getByLabel("Paste CINs or LLPINs, one per line");
    await textarea.fill("l17110mh1973plc019786\naaa-1234");
    await page
      .getByRole("button", { name: "Decode CINs and LLPINs" })
      .click();

    await expect(page.getByRole("tab", { name: "All" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(results).toContainText("2 checked");
    await expect(results).toContainText("L17110MH1973PLC019786");

    // Clear resets both input and results
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(textarea).toHaveValue("");
    await expect(results).toBeHidden();
  });

  test("supports uploading a .csv file and skips header row", async ({
    page,
  }) => {
    const csvContent = [
      "CIN",
      "U72900DL2015PTC282123",
      "AAA-1234",
      "INVALID123",
    ].join("\n");

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "companies.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(csvContent, "utf-8"),
    });

    const results = page.getByRole("region", { name: "Decoded results" });
    await expect(results).toBeVisible();
    await expect(results).toContainText("3 checked");
    await expect(results).toContainText("2 valid");
    await expect(results).toContainText("1 invalid");
    await expect(results).toContainText("Delhi");
  });

  test("paginates very long lists and exports full CSV", async ({ page }) => {
    const lines = Array.from(
      { length: 120 },
      (_, i) => `U72900MH2020PTC${String(i + 1).padStart(6, "0")}`
    ).join("\n");

    await page
      .getByLabel("Paste CINs or LLPINs, one per line")
      .fill(lines);
    await page
      .getByRole("button", { name: "Decode CINs and LLPINs" })
      .click();

    const results = page.getByRole("region", { name: "Decoded results" });
    await expect(results).toContainText("120 checked");
    await expect(results).toContainText("Showing 1–50 of 120");
    await expect(results).toContainText("Page 1 of 3");

    await results.getByRole("button", { name: "Next", exact: true }).click();
    await expect(results).toContainText("Showing 51–100 of 120");
    await expect(results).toContainText("Page 2 of 3");

    // Export CSV should download all 120 rows + header = 121 lines
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export CSV" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^cin-check-all-.*\.csv$/);

    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }
    const csvText = Buffer.concat(chunks).toString("utf-8");
    expect(csvText.trim().split(/\r?\n/)).toHaveLength(121);
  });

  test("expands FAQ items on click", async ({ page }) => {
    const faqSummary = page.getByText(
      "How is a 21-character Indian CIN structured?"
    );
    await expect(faqSummary).toBeVisible();
    await faqSummary.click();

    await expect(
      page.getByText(/Ministry of Corporate Affairs \(MCA\) has six fixed segments/)
    ).toBeVisible();
  });

  test("handles BOM-prefixed CSV, Word en-dash LLPIN, and rejects binary files", async ({
    page,
  }) => {
    const fileInput = page.locator('input[type="file"]');

    // Binary file renamed to .csv should be rejected cleanly
    await fileInput.setInputFiles({
      name: "corrupt.csv",
      mimeType: "text/csv",
      buffer: Buffer.from([0x00, 0x01, 0x02, 0x03]),
    });
    await expect(page.locator("main").getByRole("alert")).toContainText(
      "doesn't look like plain text or CSV"
    );

    // UTF-8 BOM + Word en-dash LLPIN + zero-serial warning + historical state code
    const bomCsv =
      "\uFEFFCIN\nU17110OR2005PTC001234\nAAA\u20131234\nAAA-0000";
    await fileInput.setInputFiles({
      name: "tally-export.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(bomCsv, "utf-8"),
    });

    const results = page.getByRole("region", { name: "Decoded results" });
    await expect(results).toContainText("3 checked");
    await expect(results).toContainText("3 valid");
    await expect(results).toContainText("Odisha (legacy code, still valid)");
    await expect(results).toContainText("AAA-1234");
    await expect(results).toContainText(
      "Unusual all-zero LLPIN serial '0000'"
    );
  });

  test("passes WCAG 2.0/2.1 AA accessibility checks with zero console errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    // Check initial page state
    const initialScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(initialScan.violations).toEqual([]);

    // Load sample dataset and check results state
    await page.getByRole("button", { name: "Load sample" }).click();
    await expect(
      page.getByRole("region", { name: "Decoded results" })
    ).toBeVisible();

    const resultsScan = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(resultsScan.violations).toEqual([]);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("serves custom 404 page for unknown routes", async ({ page }) => {
    const response = await page.goto("/non-existent-route");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page not found" })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Back to CIN & LLPIN Checker/i })
    ).toBeVisible();
  });
});
