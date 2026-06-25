const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadCalculatorModule() {
  const appPath = path.join(__dirname, "..", "app.js");
  const source = fs.readFileSync(appPath, "utf8");
  const sandbox = {
    window: {},
    document: undefined,
    console,
    Math,
    globalThis: {},
  };

  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(source, sandbox, { filename: "app.js" });

  return {
    calculateLogit: sandbox.calculateLogit,
    calculateProbability: sandbox.calculateProbability,
    validateInputs: sandbox.validateInputs,
    FIELD_CONFIG: sandbox.FIELD_CONFIG,
    INTERCEPT: sandbox.INTERCEPT,
  };
}

test("calculates the logistic score exactly for a known case", () => {
  const { calculateLogit } = loadCalculatorModule();
  const values = {
    maternalAgeOver30: 1,
    ventilation: 1,
    cerebralIschemiaGrade2: 1,
    lowBirthWeight: 1,
    maternalEndocrineDisease: 1,
  };

  const result = calculateLogit(values);

  assert.ok(Math.abs(result - 1.63204) < 0.00001);
});

test("calculates a bounded probability from the logistic score", () => {
  const { calculateProbability } = loadCalculatorModule();
  const probability = calculateProbability(1.63204);

  assert.ok(probability > 0 && probability < 1);
  assert.ok(Math.abs(probability - 0.8364489067) < 0.0000001);
});

test("exposes exactly the requested five model fields", () => {
  const { FIELD_CONFIG, INTERCEPT } = loadCalculatorModule();

  assert.deepEqual(Object.keys(FIELD_CONFIG), [
    "maternalAgeOver30",
    "ventilation",
    "cerebralIschemiaGrade2",
    "lowBirthWeight",
    "maternalEndocrineDisease",
  ]);
  assert.equal(FIELD_CONFIG.maternalAgeOver30.label, "Возраст матери старше 30 лет");
  assert.match(FIELD_CONFIG.maternalAgeOver30.description, /старше 30 лет/u);
  assert.equal(FIELD_CONFIG.maternalAgeOver30.code, "Возр_мт_30");
  assert.equal(FIELD_CONFIG.maternalAgeOver30.coefficient, 1.33326);
  assert.equal(FIELD_CONFIG.cerebralIschemiaGrade2.control, "checkbox");
  assert.equal(
    FIELD_CONFIG.cerebralIschemiaGrade2.label,
    "Гипоксически-ишемическое поражение ЦНС 2 степени",
  );
  assert.match(
    FIELD_CONFIG.cerebralIschemiaGrade2.description,
    /указана ГИП ЦНС 2 степени/u,
  );
  assert.doesNotMatch(
    FIELD_CONFIG.cerebralIschemiaGrade2.description,
    /Все остальные варианты считаются 0/u,
  );
  assert.equal(FIELD_CONFIG.cerebralIschemiaGrade2.code, "Ишем_мозг");
  assert.equal(FIELD_CONFIG.cerebralIschemiaGrade2.coefficient, 0.94841);
  assert.equal(
    FIELD_CONFIG.cerebralIschemiaGrade2.options.map((option) => option.value).join(","),
    "0,1",
  );
  assert.equal(FIELD_CONFIG.lowBirthWeight.code, "масса_менее_2500");
  assert.equal(FIELD_CONFIG.lowBirthWeight.coefficient, 2.65588);
  assert.equal(FIELD_CONFIG.maternalEndocrineDisease.code, "Энд_заб_мат");
  assert.equal(FIELD_CONFIG.maternalEndocrineDisease.coefficient, 1.08385);
  assert.equal(FIELD_CONFIG.ventilation.code, "ИВЛ");
  assert.equal(FIELD_CONFIG.ventilation.coefficient, 1.00704);
  assert.equal(INTERCEPT, -5.3964);
});

test("rejects empty and invalid coded inputs", () => {
  const { validateInputs } = loadCalculatorModule();
  const result = validateInputs({
    maternalAgeOver30: "",
    ventilation: 1,
    cerebralIschemiaGrade2: 2,
    lowBirthWeight: 0,
    maternalEndocrineDisease: 1,
  });

  assert.equal(result.valid, false);
  assert.equal(result.errors.maternalAgeOver30, "Пожалуйста, выберите значение.");
  assert.equal(
    result.errors.cerebralIschemiaGrade2,
    "Пожалуйста, выберите значение.",
  );
});

test("accepts valid codes for all model fields", () => {
  const { validateInputs, FIELD_CONFIG } = loadCalculatorModule();
  const values = Object.fromEntries(
    Object.entries(FIELD_CONFIG).map(([key, config]) => [key, config.options[0].value]),
  );

  const result = validateInputs(values);

  assert.equal(result.valid, true);
  assert.equal(Object.keys(result.errors).length, 0);
});
