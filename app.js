(function attachCalculator(global) {
  const FIELD_CONFIG = {
    nervSystemDisease: {
      label: "Заболевания нервной системы",
      code: "Бол_нерв_сист",
      description: "Поставьте галочку, если этот фактор был.",
      coefficient: 2.24394,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    gestationalAge30: {
      label: "Возраст матери 30 лет и старше",
      code: "Возр_мт_30",
      description: "Поставьте галочку, если маме было 30 лет или больше.",
      coefficient: 1.68547,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    ventilation: {
      label: "Искусственная вентиляция легких",
      code: "ИВЛ",
      description: "Поставьте галочку, если ребёнку проводилась ИВЛ.",
      coefficient: 1.55496,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    cerebralIschemia: {
      label: "Гипоксически-ишемическое поражение ЦНС",
      code: "Ишем_мозг",
      description: "Выберите вариант: нет, ГИП ЦНС I степени или ГИП ЦНС II степени.",
      coefficient: -2.22704,
      control: "select",
      options: [
        { value: 0, label: "0 — нет" },
        { value: 1, label: "1 — да, ГИП ЦНС I степени" },
        { value: 2, label: "2 — да, ГИП ЦНС II степени" },
      ],
    },
    lowBirthWeight: {
      label: "Масса тела при рождении менее 2500 г",
      code: "масса_менее_2500",
      description: "Поставьте галочку, если масса при рождении была меньше 2500 г.",
      coefficient: 4.56832,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    hemodynamicPDA: {
      label: "Гемодинамически значимый открытый артериальный проток",
      code: "ОАП_гем",
      description: "Поставьте галочку, если этот фактор был.",
      coefficient: 1.91521,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    cesareanSection: {
      label: "Смешанное вскармливание",
      code: "СВ",
      description: "Поставьте галочку, если было смешанное вскармливание.",
      coefficient: 2.40018,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    maternalEndocrineDisease: {
      label: "Эндокринные заболевания у матери",
      code: "Энд_заб_мат",
      description: "Поставьте галочку, если у матери были эндокринные заболевания.",
      coefficient: 1.86812,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    elbw: {
      label: "Экстремально низкая масса тела при рождении",
      code: "ЭНМТ",
      description: "Поставьте галочку, если этот фактор был.",
      coefficient: 2.94474,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    elbwAndVlbw: {
      label: "Экстремально или очень низкая масса тела при рождении",
      code: "ЭНМТ_и_ОНМТ",
      description: "Поставьте галочку, если ребёнок относился к этой объединённой группе.",
      coefficient: -1.79638,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
  };

  const INTERCEPT = -6.5019;
  const FIELD_KEYS = Object.keys(FIELD_CONFIG);

  function validateInputs(values) {
    const errors = {};

    FIELD_KEYS.forEach((key) => {
      const allowedValues = FIELD_CONFIG[key].options.map((option) => option.value);
      const rawValue = values[key];
      const normalized =
        rawValue === "" || rawValue === null || rawValue === undefined
          ? Number.NaN
          : Number(rawValue);

      if (!Number.isInteger(normalized) || !allowedValues.includes(normalized)) {
        errors[key] = "Пожалуйста, выберите значение.";
      }
    });

    return {
      valid: Object.keys(errors).length === 0,
      errors,
    };
  }

  function calculateLogit(values) {
    return FIELD_KEYS.reduce(
      (score, key) => score + FIELD_CONFIG[key].coefficient * Number(values[key]),
      INTERCEPT,
    );
  }

  function calculateProbability(logit) {
    return 1 / (1 + Math.exp(-logit));
  }

  function formatPercentage(probability) {
    return `${(probability * 100).toFixed(2)}%`;
  }

  function formatDecimal(value) {
    return value.toFixed(5);
  }

  function collectFormValues(form) {
    return FIELD_KEYS.reduce((accumulator, key) => {
      const config = FIELD_CONFIG[key];
      const field = form.elements.namedItem(key);

      if (config.control === "checkbox") {
        accumulator[key] = field.checked ? 1 : 0;
      } else {
        accumulator[key] = field.value;
      }

      return accumulator;
    }, {});
  }

  function renderFields(container) {
    const fragment = document.createDocumentFragment();

    FIELD_KEYS.forEach((key) => {
      const config = FIELD_CONFIG[key];
      const wrapper = document.createElement("div");
      const hint = document.createElement("small");
      const error = document.createElement("p");

      wrapper.className = "field-card";
      wrapper.dataset.field = key;

      hint.id = `${key}-hint`;
      hint.textContent = config.description;

      error.id = `${key}-error`;
      error.className = "field-error";

      if (config.control === "checkbox") {
        const checkboxLabel = document.createElement("label");
        const checkbox = document.createElement("input");
        const textBlock = document.createElement("span");
        const copy = document.createElement("span");
        const caption = document.createElement("span");

        checkboxLabel.className = "checkbox-card";
        checkbox.htmlFor = key;

        checkbox.type = "checkbox";
        checkbox.id = key;
        checkbox.name = key;
        checkbox.value = "1";
        checkbox.className = "checkbox-input";
        checkbox.setAttribute("aria-describedby", `${key}-hint ${key}-error`);

        copy.className = "checkbox-copy";
        copy.textContent = config.label;

        caption.className = "checkbox-caption";
        caption.id = `${key}-hint`;
        caption.textContent = config.description;

        textBlock.className = "checkbox-text";
        textBlock.append(copy, caption);

        checkboxLabel.append(textBlock, checkbox);
        wrapper.append(checkboxLabel, error);
      } else {
        const label = document.createElement("label");
        const select = document.createElement("select");

        label.htmlFor = key;
        label.textContent = config.label;

        select.id = key;
        select.name = key;
        select.setAttribute("aria-describedby", `${key}-hint ${key}-error`);

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Выберите значение";
        placeholder.selected = true;
        placeholder.disabled = true;
        select.appendChild(placeholder);

        config.options.forEach((option) => {
          const optionElement = document.createElement("option");
          optionElement.value = String(option.value);
          optionElement.textContent = option.label;
          select.appendChild(optionElement);
        });

        wrapper.append(label, select, hint, error);
      }

      fragment.appendChild(wrapper);
    });

    container.appendChild(fragment);
  }

  function renderCoefficients(container) {
    const table = document.createElement("table");
    table.innerHTML = `
      <thead>
        <tr>
          <th>Переменная</th>
          <th>Обозначение</th>
          <th>Коэффициент</th>
        </tr>
      </thead>
      <tbody>
        ${FIELD_KEYS.map(
          (key) => `
            <tr>
              <td>${FIELD_CONFIG[key].label}</td>
              <td>${FIELD_CONFIG[key].code}</td>
              <td>${formatDecimal(FIELD_CONFIG[key].coefficient)}</td>
            </tr>
          `,
        ).join("")}
        <tr>
          <td>Константа</td>
          <td>Constant</td>
          <td>${formatDecimal(INTERCEPT)}</td>
        </tr>
      </tbody>
    `;

    container.appendChild(table);
  }

  function clearErrors(form) {
    FIELD_KEYS.forEach((key) => {
      const wrapper = form.querySelector(`[data-field="${key}"]`);
      const error = form.querySelector(`#${key}-error`);
      wrapper.classList.remove("is-invalid");
      error.textContent = "";
    });
  }

  function showErrors(form, errors) {
    FIELD_KEYS.forEach((key) => {
      const wrapper = form.querySelector(`[data-field="${key}"]`);
      const error = form.querySelector(`#${key}-error`);
      const message = errors[key] || "";
      wrapper.classList.toggle("is-invalid", Boolean(message));
      error.textContent = message;
    });
  }

  function renderResult(logit, probability) {
    document.getElementById("result-empty").classList.add("is-hidden");
    document.getElementById("result-card").classList.remove("is-hidden");
    document.getElementById("result-probability").textContent =
      formatPercentage(probability);
    document.getElementById("result-logit").textContent = formatDecimal(logit);
    document.getElementById("result-fraction").textContent =
      probability.toFixed(6);
    document.getElementById("result-interpretation").textContent =
      "Это вероятность, которую показывает модель. Чем выше число, тем выше расчётный риск по выбранным факторам.";
  }

  function resetResult() {
    document.getElementById("result-card").classList.add("is-hidden");
    document.getElementById("result-empty").classList.remove("is-hidden");
  }

  function setupDom() {
    const form = document.getElementById("risk-form");
    const fieldsContainer = document.getElementById("form-fields");
    const coefficientsContainer = document.getElementById("coefficients-table");

    renderFields(fieldsContainer);
    renderCoefficients(coefficientsContainer);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearErrors(form);

      const values = collectFormValues(form);
      const validation = validateInputs(values);

      if (!validation.valid) {
        showErrors(form, validation.errors);
        resetResult();
        return;
      }

      const logit = calculateLogit(values);
      const probability = calculateProbability(logit);
      renderResult(logit, probability);
    });

    form.addEventListener("reset", () => {
      global.requestAnimationFrame(() => {
        clearErrors(form);
        resetResult();
      });
    });
  }

  global.FIELD_CONFIG = FIELD_CONFIG;
  global.calculateLogit = calculateLogit;
  global.calculateProbability = calculateProbability;
  global.validateInputs = validateInputs;

  if (typeof document !== "undefined") {
    setupDom();
  }
})(typeof window !== "undefined" ? window : globalThis);
