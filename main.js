const rangeLabels = {
  "1H": Array.from({ length: 24 }, (_, i) => i.toString()),
  "24H": Array.from({ length: 24 }, (_, i) => i.toString()),
  "7D": ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  "30D": ["W1", "W2", "W3", "W4"],
  "1Y": ["Jan", "Mar", "May", "Jul", "Sep", "Nov", "Dec"],
};

const rangePatterns = {
  "1H": [0.8, 0.2, 0.1, 1.1, 1.7, -0.4, -1.9, -2.0, 1.2, 4.4, 3.5, 3.7, -4.6, -2.1, -1.2, 1.0, 0.3, -0.9, -4.8, -4.2, 0.7, -1.1, -5.2, -3.9],
  "24H": [-0.4, 0.7, 1.6, 1.9, 0.2, 1.1, -1.6, 1.0, 0.7, -2.8, -0.3, -1.2, -0.9, -2.3, -2.4, -3.5, 0.8, -3.0, -1.4, -2.1, -2.9, -1.0, -4.9, -2.9],
  "7D": [-5.8, -3.6, -1.4, -2.6, 0.2, -0.3, 0],
  "30D": [-8.0, -4.4, -1.9, 0],
  "1Y": [-33.5, -28.0, -19.9, -15.7, -9.7, -4.0, 0],
};

const rangeButtons = Array.from(document.querySelectorAll(".range-btn"));
const coinCards = Array.from(document.querySelectorAll(".coin-card"));

const chartPriceEl = document.getElementById("chart-price");
const chartChangeEl = document.getElementById("chart-change");
const chartAssetLabelEl = document.getElementById("chart-asset-label");
const marketPriceEl = document.getElementById("marketPrice");
const amountLabelEl = document.getElementById("amount-label");
const buyBtnEl = document.getElementById("buyBtn");
const amountInputEl = document.getElementById("btcAmount");
const usdTotalEl = document.getElementById("usdTotal");
const tradeBuyBtnEl = document.getElementById("trade-buy-btn");
const tradeSellBtnEl = document.getElementById("trade-sell-btn");
const orderMarketBtnEl = document.getElementById("order-market-btn");
const orderLimitBtnEl = document.getElementById("order-limit-btn");
const limitPriceWrapEl = document.getElementById("limit-price-wrap");
const limitPriceInputEl = document.getElementById("limitPriceInput");
const marketPriceLabelEl = document.getElementById("marketPriceLabel");

let activeRange = "24H";
let activeCoin = {
  symbol: "BTC",
  name: "Bitcoin",
  price: 65000,
};
let tradeSide = "buy";
let currentMarketPrice = activeCoin.price;
let orderType = "market";

function formatMoney(value) {
  if (value >= 1000) return `$${Math.round(value).toLocaleString()}`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  return `$${value.toFixed(4)}`;
}

function formatUsdValue(value) {
  if (!value || Number.isNaN(value)) return "0.00";
  return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function roundForSeries(value) {
  if (value >= 1000) return Math.round(value);
  if (value >= 1) return Number(value.toFixed(2));
  return Number(value.toFixed(4));
}

function calcAxisBounds(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const spread = Math.max(max - min, min * 0.04, 1);
  const pad = spread * 0.16;
  return { min: min - pad, max: max + pad };
}

function buildSeries(basePrice, range) {
  const pattern = rangePatterns[range];
  return pattern.map((pct) => roundForSeries(basePrice * (1 + pct / 100)));
}

function getYFormatter(basePrice) {
  if (basePrice >= 1000) return (v) => Math.round(v).toString();
  if (basePrice >= 1) return (v) => Number(v).toFixed(2);
  return (v) => Number(v).toFixed(4);
}

function setRangeButtonState(range) {
  rangeButtons.forEach((button) => {
    const isActive = button.dataset.range === range;
    button.classList.toggle("bg-[#8f2dff]", isActive);
    button.classList.toggle("text-white", isActive);
    button.classList.toggle("bg-[#24304d]", !isActive);
    button.classList.toggle("text-[#9ca8c6]", !isActive);
  });
}

function setCoinCardState(symbol) {
  coinCards.forEach((card) => {
    const active = card.dataset.symbol === symbol;
    card.style.outline = active ? "2px solid #8f2dff" : "none";
    card.style.outlineOffset = active ? "2px" : "0";
    card.style.boxShadow = active ? "0 0 0 1px rgba(143,45,255,0.35), 0 12px 30px rgba(14,23,43,0.45)" : "";
  });
}

function updateHeader(values, coinName) {
  const first = values[0];
  const last = values[values.length - 1];
  const change = ((last - first) / first) * 100;
  const up = change >= 0;

  chartPriceEl.textContent = formatMoney(last);
  chartChangeEl.textContent = `${up ? "+" : ""}${change.toFixed(2)}%`;
  chartChangeEl.classList.toggle("text-emerald-400", up);
  chartChangeEl.classList.toggle("text-red-400", !up);
  chartAssetLabelEl.textContent = `${coinName} Price`;
}

function updateTradePanel(symbol, price) {
  currentMarketPrice = price;
  amountLabelEl.textContent = `Amount (${symbol})`;
  buyBtnEl.textContent = `${tradeSide === "buy" ? "Buy" : "Sell"} ${symbol}`;
  refreshOrderPriceDisplay();
  syncUsdFromAmount();

  // Sync order book / trades generator.
  window.currentBasePrice = price;
  if (typeof window.setMarketBasePrice === "function") {
    window.setMarketBasePrice(price);
  }
}

function getEffectiveOrderPrice() {
  if (orderType === "limit") {
    const limitPrice = Number(limitPriceInputEl?.value || 0);
    if (limitPrice > 0 && !Number.isNaN(limitPrice)) return limitPrice;
  }
  return currentMarketPrice;
}

function refreshOrderPriceDisplay() {
  const effectivePrice = getEffectiveOrderPrice();
  marketPriceLabelEl.textContent = orderType === "limit" ? "Limit Price" : "Market Price";
  marketPriceEl.textContent = formatMoney(effectivePrice);
}

function syncUsdFromAmount() {
  const amount = Number(amountInputEl?.value || 0);
  if (!amount || Number.isNaN(amount)) {
    usdTotalEl.value = "0.00";
    return;
  }
  const total = amount * getEffectiveOrderPrice();
  usdTotalEl.value = formatUsdValue(total);
}

function setTradeSideUI(side) {
  const isBuy = side === "buy";

  tradeBuyBtnEl.classList.toggle("bg-[#00b14f]", isBuy);
  tradeBuyBtnEl.classList.toggle("text-white", isBuy);
  tradeBuyBtnEl.classList.toggle("bg-[#1a2444]", !isBuy);
  tradeBuyBtnEl.classList.toggle("text-[#9ba7c2]", !isBuy);

  tradeSellBtnEl.classList.toggle("bg-[#dc2626]", !isBuy);
  tradeSellBtnEl.classList.toggle("text-white", !isBuy);
  tradeSellBtnEl.classList.toggle("bg-[#1a2444]", isBuy);
  tradeSellBtnEl.classList.toggle("text-[#9ba7c2]", isBuy);

  buyBtnEl.classList.toggle("bg-[#00b14f]", isBuy);
  buyBtnEl.classList.toggle("hover:bg-[#00a349]", isBuy);
  buyBtnEl.classList.toggle("bg-[#dc2626]", !isBuy);
  buyBtnEl.classList.toggle("hover:bg-[#b91c1c]", !isBuy);
  buyBtnEl.textContent = `${isBuy ? "Buy" : "Sell"} ${activeCoin.symbol}`;
}

function setOrderTypeUI(type) {
  const isMarket = type === "market";

  orderMarketBtnEl.classList.toggle("bg-[#8627ff]", isMarket);
  orderMarketBtnEl.classList.toggle("text-white", isMarket);
  orderMarketBtnEl.classList.toggle("bg-[#1a2444]", !isMarket);
  orderMarketBtnEl.classList.toggle("text-[#9ba7c2]", !isMarket);

  orderLimitBtnEl.classList.toggle("bg-[#8627ff]", !isMarket);
  orderLimitBtnEl.classList.toggle("text-white", !isMarket);
  orderLimitBtnEl.classList.toggle("bg-[#1a2444]", isMarket);
  orderLimitBtnEl.classList.toggle("text-[#9ba7c2]", isMarket);

  limitPriceWrapEl.classList.toggle("hidden", isMarket);
  refreshOrderPriceDisplay();
  syncUsdFromAmount();
}

function renderForState() {
  const labels = rangeLabels[activeRange];
  const values = buildSeries(activeCoin.price, activeRange);
  const bounds = calcAxisBounds(values);

  lineChart.updateOptions(
    {
      xaxis: { categories: labels },
      yaxis: {
        min: bounds.min,
        max: bounds.max,
        tickAmount: 4,
        labels: {
          style: { colors: "#9aa7c8", fontSize: "12px" },
          formatter: getYFormatter(activeCoin.price),
        },
      },
      tooltip: {
        y: { formatter: (val) => `Price : ${formatMoney(val)}` },
      },
    },
    false,
    false
  );
  lineChart.updateSeries([{ name: activeCoin.symbol, data: values }], true);

  setRangeButtonState(activeRange);
  updateHeader(values, activeCoin.name);
  updateTradePanel(activeCoin.symbol, values[values.length - 1]);
}

const initialValues = buildSeries(activeCoin.price, activeRange);
const initialBounds = calcAxisBounds(initialValues);

const lineChart = new ApexCharts(document.querySelector("#line-chart"), {
  chart: {
    type: "line",
    height: "100%",
    toolbar: { show: false },
    zoom: { enabled: false },
    foreColor: "#95a2c4",
    fontFamily: "Helvetica, Arial, sans-serif",
    animations: { enabled: true, easing: "easeinout", speed: 350 },
    dropShadow: {
      enabled: true,
      top: 0,
      left: 0,
      blur: 6,
      color: "#22f5bf",
      opacity: 0.45,
    },
  },
  series: [{ name: activeCoin.symbol, data: initialValues }],
  stroke: { curve: "smooth", width: 3.8, lineCap: "round" },
  colors: ["#2df8c4"],
  fill: {
    type: "gradient",
    gradient: {
      shade: "dark",
      type: "vertical",
      shadeIntensity: 0.15,
      gradientToColors: ["#2df8c4"],
      inverseColors: false,
      opacityFrom: 0.3,
      opacityTo: 0.05,
      stops: [0, 100],
    },
  },
  markers: { size: 0, hover: { size: 5 } },
  grid: {
    borderColor: "#2a3557",
    strokeDashArray: 0,
    xaxis: { lines: { show: false } },
    yaxis: { lines: { show: true } },
  },
  xaxis: {
    categories: rangeLabels[activeRange],
    axisBorder: { color: "#3a466a" },
    axisTicks: { color: "#3a466a" },
    labels: { style: { colors: "#9aa7c8", fontSize: "12px" } },
    tooltip: { enabled: false },
  },
  yaxis: {
    min: initialBounds.min,
    max: initialBounds.max,
    tickAmount: 4,
    labels: {
      style: { colors: "#9aa7c8", fontSize: "12px" },
      formatter: getYFormatter(activeCoin.price),
    },
  },
  legend: { show: false },
  dataLabels: { enabled: false },
  tooltip: {
    theme: "dark",
    x: { show: true },
    y: { formatter: (val) => `Price : ${formatMoney(val)}` },
  },
});

lineChart.render();
setCoinCardState(activeCoin.symbol);
renderForState();
setTradeSideUI(tradeSide);
setOrderTypeUI(orderType);
syncUsdFromAmount();

if (amountInputEl) {
  amountInputEl.addEventListener("input", syncUsdFromAmount);
}

if (tradeBuyBtnEl) {
  tradeBuyBtnEl.addEventListener("click", () => {
    tradeSide = "buy";
    setTradeSideUI(tradeSide);
  });
}

if (tradeSellBtnEl) {
  tradeSellBtnEl.addEventListener("click", () => {
    tradeSide = "sell";
    setTradeSideUI(tradeSide);
  });
}

if (orderMarketBtnEl) {
  orderMarketBtnEl.addEventListener("click", () => {
    orderType = "market";
    setOrderTypeUI(orderType);
  });
}

if (orderLimitBtnEl) {
  orderLimitBtnEl.addEventListener("click", () => {
    orderType = "limit";
    setOrderTypeUI(orderType);
  });
}

if (limitPriceInputEl) {
  limitPriceInputEl.addEventListener("input", () => {
    refreshOrderPriceDisplay();
    syncUsdFromAmount();
  });
}

rangeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeRange = button.dataset.range || "24H";
    renderForState();
  });
});

coinCards.forEach((card) => {
  card.addEventListener("click", () => {
    const symbol = card.dataset.symbol || "BTC";
    const name = card.dataset.name || symbol;
    const price = Number(card.dataset.price || "0");
    if (!price) return;

    activeCoin = { symbol, name, price };
    setCoinCardState(symbol);
    renderForState();
  });
});
