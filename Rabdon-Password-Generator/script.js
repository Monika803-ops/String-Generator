const output = document.getElementById("output");
const copyBtn = document.getElementById("copyBtn");
const generateBtn = document.getElementById("generateBtn");
const lengthRange = document.getElementById("length");
const lengthValue = document.getElementById("lengthValue");
const upper = document.getElementById("upper");
const lower = document.getElementById("lower");
const nums = document.getElementById("nums");
const syms = document.getElementById("syms");
const excludeSimilar = document.getElementById("excludeSimilar");
const warning = document.getElementById("warning");
const toast = document.getElementById("toast");
const bars = Array.from(document.querySelectorAll(".bar"));
const strengthText = document.getElementById("strengthText");

const CHARSETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  nums: "0123456789",
  syms: "!@#$%^&*()-_=+[]{};:,.<>/?|~",
};

const SIMILAR = new Set(["O","0","I","l","1"]);

function secureRandomInt(maxExclusive) {
  if (window.crypto && window.crypto.getRandomValues) {
    const array = new Uint32Array(1);
    const limit = Math.floor(0xFFFFFFFF / maxExclusive) * maxExclusive;
    let x;
    do {
      window.crypto.getRandomValues(array);
      x = array[0];
    } while (x >= limit);
    return x % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function buildPool(opts) {
  let pool = "";
  if (opts.upper) pool += CHARSETS.upper;
  if (opts.lower) pool += CHARSETS.lower;
  if (opts.nums)  pool += CHARSETS.nums;
  if (opts.syms)  pool += CHARSETS.syms;
  if (opts.excludeSimilar) {
    pool = [...pool].filter(ch => !SIMILAR.has(ch)).join("");
  }
  return pool;
}

function generateString(len, opts) {
  const pool = buildPool(opts);
  if (!pool) return "";

  const chosenSets = [];
  if (opts.upper) chosenSets.push(CHARSETS.upper);
  if (opts.lower) chosenSets.push(CHARSETS.lower);
  if (opts.nums)  chosenSets.push(CHARSETS.nums);
  if (opts.syms)  chosenSets.push(CHARSETS.syms);

  let result = [];

  for (const set of chosenSets) {
    let candidates = set;
    if (opts.excludeSimilar) {
      candidates = [...set].filter(ch => !SIMILAR.has(ch)).join("");
    }
    if (candidates.length > 0) {
      const idx = secureRandomInt(candidates.length);
      result.push(candidates[idx]);
    }
  }

  while (result.length < len) {
    const idx = secureRandomInt(pool.length);
    result.push(pool[idx]);
  }

  for (let i = result.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result.join("");
}

function estimateStrength(str, opts) {
  let score = 0;
  if (str.length >= 8) score++;
  if (str.length >= 12) score++;
  const types = [
    /[A-Z]/.test(str),
    /[a-z]/.test(str),
    /[0-9]/.test(str),
    /[^A-Za-z0-9]/.test(str),
  ].filter(Boolean).length;
  if (types >= 2) score++;
  if (types >= 3) score++;
  if (opts.syms) score++;
  if (score <= 2) return {level: 1, text: "Weak"};
  if (score === 3 || score === 4) return {level: 2, text: "Medium"};
  return {level: 3, text: "Strong"};
}

function renderStrength(str, opts) {
  const { level, text } = estimateStrength(str, opts);
  bars.forEach((bar, i) => {
    bar.className = "bar";
    if (i < level) {
      bar.classList.add("active");
      if (level === 1) bar.classList.add("weak");
      if (level === 2) bar.classList.add("medium");
      if (level === 3) bar.classList.add("strong");
    }
  });
  strengthText.textContent = text;
}

function getOptions() {
  return {
    upper: upper.checked,
    lower: lower.checked,
    nums: nums.checked,
    syms: syms.checked,
    excludeSimilar: excludeSimilar.checked,
  };
}

function doGenerate() {
  const len = parseInt(lengthRange.value, 10);
  const opts = getOptions();
  const hasAnySet = opts.upper || opts.lower || opts.nums || opts.syms;
  warning.hidden = hasAnySet;
  generateBtn.disabled = !hasAnySet;
  if (!hasAnySet) {
    output.value = "";
    renderStrength("", opts);
    return;
  }
  const str = generateString(len, opts);
  output.value = str;
  renderStrength(str, opts);
}

async function copyToClipboard() {
  const text = output.value || "";
  if (!text) return;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast("Copied!");
  } catch {
    showToast("Copy failed");
  }
}

let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 1200);
}

lengthRange.addEventListener("input", () => {
  lengthValue.textContent = lengthRange.value;
});

[upper, lower, nums, syms, excludeSimilar].forEach(el => {
  el.addEventListener("change", doGenerate);
});

generateBtn.addEventListener("click", doGenerate);
copyBtn.addEventListener("click", copyToClipboard);

document.addEventListener("DOMContentLoaded", () => {
  lengthValue.textContent = lengthRange.value;
  doGenerate();
});
