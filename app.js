(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const cryptoObject = globalThis.crypto;
  const hasCrypto = Boolean(cryptoObject && typeof cryptoObject.getRandomValues === "function");

  const els = {
    themeToggle: $("#themeToggle"),
    tabRandom: $("#tabRandom"),
    tabPassword: $("#tabPassword"),
    panelRandom: $("#panelRandom"),
    panelPassword: $("#panelPassword"),
    randomForm: $("#randomForm"),
    minValue: $("#minValue"),
    maxValue: $("#maxValue"),
    countValue: $("#countValue"),
    sortOrder: $("#sortOrder"),
    uniqueOnly: $("#uniqueOnly"),
    randomError: $("#randomError"),
    randomPlaceholder: $("#randomPlaceholder"),
    randomResult: $("#randomResult"),
    randomMeta: $("#randomMeta"),
    rangeInfo: $("#rangeInfo"),
    copyRandom: $("#copyRandom"),
    randomReset: $("#randomReset"),
    passwordForm: $("#passwordForm"),
    passwordLength: $("#passwordLength"),
    lengthNumber: $("#lengthNumber"),
    lengthOutput: $("#lengthOutput"),
    requireEach: $("#requireEach"),
    avoidAmbiguous: $("#avoidAmbiguous"),
    avoidRepeat: $("#avoidRepeat"),
    passwordError: $("#passwordError"),
    passwordPlaceholder: $("#passwordPlaceholder"),
    passwordValue: $("#passwordValue"),
    strengthText: $("#strengthText"),
    entropyText: $("#entropyText"),
    strengthBar: $("#strengthBar"),
    charsetCount: $("#charsetCount"),
    passwordTime: $("#passwordTime"),
    copyPassword: $("#copyPassword"),
    regenerate: $("#regenerate"),
    passwordReset: $("#passwordReset"),
    toast: $("#toast"),
    year: $("#year"),
    themeColor: $('meta[name="theme-color"]')
  };

  const CHARSETS = {
    lower: "abcdefghijklmnopqrstuvwxyz",
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?/"
  };

  const AMBIGUOUS = new Set(["0", "O", "o", "1", "l", "I", "|"]);
  const MAX_ABS = 1000000000000000n;
  const MIN_PASSWORD_LENGTH = 4;
  const MAX_PASSWORD_LENGTH = 128;
  const MAX_RANDOM_COUNT = 500;
  let toastTimer = 0;

  function setError(element, message) {
    element.textContent = message || "";
    element.hidden = !message;
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 2200);
  }

  function formatTime(date) {
    return date.toLocaleTimeString("zh-CN", {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function initTheme() {
    let theme = "dark";
    try {
      theme = localStorage.getItem("rpf-theme") || "dark";
    } catch (_) {
      theme = "dark";
    }
    if (theme !== "light" && theme !== "dark") theme = "dark";
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const nextTheme = theme === "dark" ? "浅色" : "深色";
    els.themeToggle.setAttribute("aria-label", `切换为${nextTheme}主题`);
    els.themeToggle.setAttribute("aria-pressed", String(theme === "light"));
    if (els.themeColor) {
      els.themeColor.setAttribute("content", theme === "dark" ? "#080b14" : "#f4f6fb");
    }
    try {
      localStorage.setItem("rpf-theme", theme);
    } catch (_) {
      // localStorage may be unavailable in private browsing.
    }
  }

  function selectTab(tab, shouldFocus = false) {
    const isRandom = tab === els.tabRandom;
    els.tabRandom.setAttribute("aria-selected", String(isRandom));
    els.tabPassword.setAttribute("aria-selected", String(!isRandom));
    els.tabRandom.tabIndex = isRandom ? 0 : -1;
    els.tabPassword.tabIndex = isRandom ? -1 : 0;
    els.panelRandom.hidden = !isRandom;
    els.panelPassword.hidden = isRandom;
    if (shouldFocus) tab.focus();
  }

  function randomBigInt(upperExclusive) {
    if (upperExclusive <= 0n) throw new Error("随机范围无效");
    if (upperExclusive === 1n) return 0n;

    const bits = (upperExclusive - 1n).toString(2).length;
    const byteLength = Math.ceil(bits / 8);
    const mask = (1n << BigInt(bits)) - 1n;
    const buffer = new Uint8Array(byteLength);

    while (true) {
      cryptoObject.getRandomValues(buffer);
      let value = 0n;
      for (let i = 0; i < byteLength; i += 1) {
        value = (value << 8n) | BigInt(buffer[i]);
      }
      value &= mask;
      if (value < upperExclusive) return value;
    }
  }

  function randomIndex(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 0x100000000) {
      throw new Error("随机索引范围无效");
    }
    const range = 0x100000000;
    const limit = Math.floor(range / maxExclusive) * maxExclusive;
    const buffer = new Uint32Array(1);
    do {
      cryptoObject.getRandomValues(buffer);
    } while (buffer[0] >= limit);
    return buffer[0] % maxExclusive;
  }

  function parseIntegerInput(input, label) {
    const raw = String(input.value).trim();
    if (!/^-?\d+$/.test(raw)) throw new Error(`${label}必须是整数`);
    const value = BigInt(raw);
    if (value > MAX_ABS || value < -MAX_ABS) {
      throw new Error(`${label}超出支持范围（±1,000,000,000,000,000）`);
    }
    return value;
  }

  function parseCountInput() {
    const raw = String(els.countValue.value).trim();
    if (!/^\d+$/.test(raw)) {
      throw new Error(`生成数量必须是 1 到 ${MAX_RANDOM_COUNT} 之间的整数`);
    }
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 1 || value > MAX_RANDOM_COUNT) {
      throw new Error(`生成数量必须是 1 到 ${MAX_RANDOM_COUNT} 之间的整数`);
    }
    return value;
  }

  function renderNumbers(numbers) {
    const fragment = document.createDocumentFragment();
    numbers.forEach((value, index) => {
      const chip = document.createElement("span");
      chip.className = "number-chip";
      chip.textContent = value.toString();
      chip.style.setProperty("--delay", `${Math.min(index * 16, 320)}ms`);
      fragment.appendChild(chip);
    });
    els.randomResult.replaceChildren(fragment);
  }

  function generateRandomNumbers() {
    const min = parseIntegerInput(els.minValue, "最小值");
    const max = parseIntegerInput(els.maxValue, "最大值");
    const count = parseCountInput();
    if (min > max) throw new Error("最小值不能大于最大值");

    const rangeSize = max - min + 1n;
    const unique = els.uniqueOnly.checked;
    if (unique && BigInt(count) > rangeSize) {
      throw new Error(`范围容量为 ${rangeSize.toString()} 个数字，无法生成 ${count} 个不重复结果`);
    }

    const numbers = [];
    if (unique) {
      const used = new Set();
      while (numbers.length < count) {
        const value = min + randomBigInt(rangeSize);
        const key = value.toString();
        if (used.has(key)) continue;
        used.add(key);
        numbers.push(value);
      }
    } else {
      for (let i = 0; i < count; i += 1) {
        numbers.push(min + randomBigInt(rangeSize));
      }
    }

    const order = els.sortOrder.value;
    if (order === "asc") {
      numbers.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    } else if (order === "desc") {
      numbers.sort((a, b) => (a > b ? -1 : a < b ? 1 : 0));
    }

    renderNumbers(numbers);
    els.randomPlaceholder.hidden = true;
    els.randomResult.hidden = false;
    els.copyRandom.disabled = false;
    els.randomMeta.textContent = `已生成 ${count} 个数字`;
    els.rangeInfo.textContent = `范围 ${min.toString()} – ${max.toString()}${unique ? " · 不重复" : ""}`;
    setError(els.randomError, "");
  }

  function resetRandom() {
    els.randomForm.reset();
    setError(els.randomError, "");
    els.randomResult.replaceChildren();
    els.randomResult.hidden = true;
    els.randomPlaceholder.hidden = false;
    els.copyRandom.disabled = true;
    els.randomMeta.textContent = "尚未生成";
    els.rangeInfo.textContent = "范围 1 – 100";
  }

  function getSelectedSets() {
    return Object.entries(CHARSETS).flatMap(([key, chars]) => {
      const input = document.querySelector(`[data-charset="${key}"]`);
      if (!input || !input.checked) return [];
      const usable = els.avoidAmbiguous.checked
        ? Array.from(chars).filter((char) => !AMBIGUOUS.has(char)).join("")
        : chars;
      return usable ? [{ key, chars: usable }] : [];
    });
  }

  function pick(chars) {
    return chars[randomIndex(chars.length)];
  }

  function getPasswordLength() {
    const raw = String(els.lengthNumber.value).trim();
    if (!/^\d+$/.test(raw)) {
      throw new Error(`密码长度必须是 ${MIN_PASSWORD_LENGTH} 到 ${MAX_PASSWORD_LENGTH} 之间的整数`);
    }
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < MIN_PASSWORD_LENGTH || value > MAX_PASSWORD_LENGTH) {
      throw new Error(`密码长度必须是 ${MIN_PASSWORD_LENGTH} 到 ${MAX_PASSWORD_LENGTH} 之间的整数`);
    }
    return value;
  }

  function buildPassword(length, sets, requireEach, avoidRepeat) {
    const pool = sets.map((set) => set.chars).join("");
    if (!pool) throw new Error("请至少选择一种字符类型");

    const chars = [];
    if (requireEach && sets.length > 1) {
      if (length < sets.length) throw new Error("密码长度不能少于所选字符类型数量");
      sets.forEach((set) => chars.push(pick(set.chars)));
    }

    const canAvoidRepeat = avoidRepeat && new Set(pool).size > 1;
    while (chars.length < length) {
      const candidate = pick(pool);
      if (canAvoidRepeat && chars.length > 0 && candidate === chars[chars.length - 1]) continue;
      chars.push(candidate);
    }

    for (let i = chars.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    return chars.join("");
  }

  function estimateEntropy(length, sets) {
    const poolSize = new Set(sets.flatMap((set) => Array.from(set.chars))).size;
    return Math.round(length * Math.log2(poolSize || 1));
  }

  function strengthInfo(bits) {
    if (bits < 40) return { label: "较弱", level: "weak" };
    if (bits < 60) return { label: "一般", level: "medium" };
    if (bits < 80) return { label: "较强", level: "good" };
    return { label: "极强", level: "strong" };
  }

  function generatePassword(announce = true) {
    const length = getPasswordLength();
    const sets = getSelectedSets();
    if (!sets.length) throw new Error("请至少选择一种字符类型");

    const password = buildPassword(length, sets, els.requireEach.checked, els.avoidRepeat.checked);
    const entropy = estimateEntropy(length, sets);
    const strength = strengthInfo(entropy);
    const width = Math.max(6, Math.min(100, Math.round((entropy / 128) * 100)));

    els.passwordValue.textContent = password;
    els.passwordValue.hidden = false;
    els.passwordPlaceholder.hidden = true;
    els.copyPassword.disabled = false;
    els.regenerate.disabled = false;
    els.strengthText.textContent = strength.label;
    els.entropyText.textContent = `约 ${entropy} bits`;
    els.strengthBar.dataset.level = strength.level;
    els.strengthBar.style.width = `${width}%`;
    els.charsetCount.textContent = String(sets.length);
    els.passwordTime.textContent = `生成于 ${formatTime(new Date())}`;
    setError(els.passwordError, "");
    if (announce) showToast("密码已生成");
  }

  function resetPassword() {
    els.passwordForm.reset();
    syncLengthUI(Number(els.passwordLength.value));
    setError(els.passwordError, "");
    els.passwordValue.textContent = "";
    els.passwordValue.hidden = true;
    els.passwordPlaceholder.hidden = false;
    els.copyPassword.disabled = true;
    els.regenerate.disabled = true;
    els.strengthText.textContent = "等待生成";
    els.entropyText.textContent = "约 0 bits";
    els.strengthBar.dataset.level = "none";
    els.strengthBar.style.width = "0%";
    els.charsetCount.textContent = String(getSelectedSets().length);
    els.passwordTime.textContent = "尚未生成";
  }

  function syncLengthUI(value) {
    const length = Math.min(MAX_PASSWORD_LENGTH, Math.max(MIN_PASSWORD_LENGTH, value));
    els.passwordLength.value = String(length);
    els.lengthNumber.value = String(length);
    els.lengthOutput.textContent = String(length);
    const progress = ((length - MIN_PASSWORD_LENGTH) / (MAX_PASSWORD_LENGTH - MIN_PASSWORD_LENGTH)) * 100;
    els.passwordLength.style.setProperty("--range-progress", `${progress}%`);
  }

  function clampLengthInput() {
    const parsed = Number.parseInt(String(els.lengthNumber.value).trim(), 10);
    syncLengthUI(Number.isFinite(parsed) ? parsed : Number(els.passwordLength.value));
  }

  function refreshPasswordIfVisible() {
    els.charsetCount.textContent = String(getSelectedSets().length);
    if (!els.passwordValue.hidden) generatePassword(false);
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // Fall back to the legacy copy path below.
      }
    }
    if (typeof document.execCommand !== "function") throw new Error("copy failed");
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (!copied) throw new Error("copy failed");
  }

  async function handleCopy(text, message) {
    try {
      await copyText(text);
      showToast(message);
    } catch (_) {
      showToast("复制失败，请手动选择结果");
    }
  }

  function bindEvents() {
    els.themeToggle.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(next);
    });

    [els.tabRandom, els.tabPassword].forEach((tab, index, tabs) => {
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const offset = event.key === "ArrowRight" ? 1 : -1;
        const nextTab = tabs[(index + offset + tabs.length) % tabs.length];
        selectTab(nextTab, true);
      });
    });

    els.randomForm.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        generateRandomNumbers();
      } catch (error) {
        setError(els.randomError, error.message);
      }
    });
    els.randomForm.addEventListener("input", () => setError(els.randomError, ""));
    els.randomReset.addEventListener("click", resetRandom);
    els.copyRandom.addEventListener("click", () => {
      const text = Array.from(els.randomResult.children)
        .map((chip) => chip.textContent)
        .join(" ");
      handleCopy(text, "随机数已复制");
    });

    els.passwordForm.addEventListener("submit", (event) => {
      event.preventDefault();
      try {
        generatePassword();
      } catch (error) {
        setError(els.passwordError, error.message);
      }
    });
    els.passwordForm.addEventListener("input", () => setError(els.passwordError, ""));
    els.passwordForm.addEventListener("change", (event) => {
      if (!event.target.matches("input")) return;
      if (event.target === els.lengthNumber) clampLengthInput();
      refreshPasswordIfVisible();
    });
    els.passwordLength.addEventListener("input", () => {
      syncLengthUI(Number(els.passwordLength.value));
    });
    els.lengthNumber.addEventListener("input", () => {
      const raw = String(els.lengthNumber.value).trim();
      if (!/^\d+$/.test(raw)) return;
      const value = Number(raw);
      if (value >= MIN_PASSWORD_LENGTH && value <= MAX_PASSWORD_LENGTH) {
        els.passwordLength.value = String(value);
        els.lengthOutput.textContent = String(value);
        const progress = ((value - MIN_PASSWORD_LENGTH) / (MAX_PASSWORD_LENGTH - MIN_PASSWORD_LENGTH)) * 100;
        els.passwordLength.style.setProperty("--range-progress", `${progress}%`);
      }
    });
    els.lengthNumber.addEventListener("change", clampLengthInput);
    els.passwordReset.addEventListener("click", resetPassword);
    els.regenerate.addEventListener("click", () => {
      try {
        generatePassword();
      } catch (error) {
        setError(els.passwordError, error.message);
      }
    });
    els.copyPassword.addEventListener("click", () => {
      handleCopy(els.passwordValue.textContent, "密码已复制");
    });
  }

  function init() {
    if (els.year) els.year.textContent = String(new Date().getFullYear());
    initTheme();
    syncLengthUI(Number(els.passwordLength.value));
    els.charsetCount.textContent = String(getSelectedSets().length);
    bindEvents();

    if (!hasCrypto) {
      const message = "当前浏览器不支持 Web Crypto API，请更换现代浏览器后重试。";
      document.querySelectorAll('button[type="submit"], #regenerate').forEach((button) => {
        button.disabled = true;
      });
      setError(els.randomError, message);
      setError(els.passwordError, message);
    }
  }

  init();
})();
