(function attachCalculator(global) {
  const FIELD_CONFIG = {
    maternalAgeOver30: {
      label: "Возраст матери старше 30 лет",
      code: "Возр_мт_30",
      description: "Поставьте галочку, если матери было старше 30 лет.",
      coefficient: 1.33326,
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
      coefficient: 1.00704,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    cerebralIschemiaGrade2: {
      label: "Гипоксически-ишемическое поражение ЦНС 2 степени",
      code: "Ишем_мозг",
      description: "Поставьте галочку только если в исходных данных указана ГИП ЦНС 2 степени.",
      coefficient: 0.94841,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
    lowBirthWeight: {
      label: "Масса тела при рождении менее 2500 г",
      code: "масса_менее_2500",
      description: "Поставьте галочку, если масса при рождении была меньше 2500 г.",
      coefficient: 2.65588,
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
      coefficient: 1.08385,
      control: "checkbox",
      options: [
        { value: 0, label: "0" },
        { value: 1, label: "1" },
      ],
    },
  };

  const INTERCEPT = -5.3964;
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
  global.INTERCEPT = INTERCEPT;
  global.calculateLogit = calculateLogit;
  global.calculateProbability = calculateProbability;
  global.validateInputs = validateInputs;

  if (typeof document !== "undefined") {
    setupDom();
  }
})(typeof window !== "undefined" ? window : globalThis);
