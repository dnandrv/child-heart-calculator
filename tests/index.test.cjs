const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("shows the five-factor formula and grade-2 ischemia wording", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

  assert.match(html, /Отметьте только те факторы, которые были у ребёнка или матери/u);
  assert.doesNotMatch(html, /по\s+исходным\s+данным/u);
  assert.doesNotMatch(html, /Для ишемии положительным считается только/u);
  assert.doesNotMatch(html, /ГИП ЦНС I степени/u);
  assert.doesNotMatch(html, /ОАП_гем/u);
  assert.doesNotMatch(html, /ЭНМТ_и_ОНМТ/u);
  assert.match(
    html,
    /z = -5\.39640\s+\+\s+1\.33326·Возр_мт_30\s+\+\s+1\.00704·ИВЛ\s+\+\s+0\.94841·Ишем_мозг\s+\+\s+2\.65588·масса_менее_2500\s+\+\s+1\.08385·Энд_заб_мат/u,
  );
});
