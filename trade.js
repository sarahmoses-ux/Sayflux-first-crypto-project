const btcInput = document.getElementById("btcAmount");
const usdInput = document.getElementById("usdTotal");
const buyBtn = document.getElementById("buyBtn");

const BTC_PRICE = 65000; // market price

// Convert BTC to USD automatically
btcInput.addEventListener("input", () => {
  const btc = parseFloat(btcInput.value);

  if (!btc || btc <= 0) {
    usdInput.value = "";
    return;
  }

  const usd = btc * BTC_PRICE;
  usdInput.value = usd.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
});

// Buy BTC validation
buyBtn.addEventListener("click", () => {
  const btc = parseFloat(btcInput.value);

  if (!btc || btc <= 0) {
    alert("Please enter an amount");
    return;
  }

  alert(`You have successfully placed an order of ${btc} BTC`);
});
