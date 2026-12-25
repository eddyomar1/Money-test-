/* global console, document, innerWidth */
import { chromium } from "playwright";
import assert from "node:assert/strict";
import process from "node:process";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
});
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(5000);
    page.on("pageerror", console.error);
    await page.goto(process.env.TEST_URL || "http://localhost:5173");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await page.getByText("Mi estrategia").waitFor();
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
    await page.getByLabel("Gráfico").selectOption("1");
    await page.locator("tbody button").nth(1).click();
    await click("Editar");
    await click("Añadir acción en Q2");
    await page.locator("[name=amount]").last().fill("999999");
    await page.getByText("Aplicar", { exact: true }).last().click();
    await page.reload();
    await page.getByText(/Primer déficit Q2/).waitFor();
    await click("Supuestos");
    await page.locator("[name=months]").fill("12");
    await click("Aplicar supuestos");
    await page.getByText(/24 quincenas/).waitFor();
    await click("Supuestos");
    const download = page.waitForEvent("download");
    await page.getByText("Exportar JSON").click();
    const path = await (await download).path();
    page.once("dialog", (d) => d.accept());
    await click("Borrar y reiniciar");
    await page.getByText(/12 quincenas/).waitFor();
    await click("Supuestos");
    await page.locator("[type=file]").setInputFiles(path);
    await page.waitForFunction(
      () => document.querySelector("[name=months]").value === "12",
    );
    await click("Resumen");
    await page.getByText(/Primer déficit Q2/).waitFor();
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
