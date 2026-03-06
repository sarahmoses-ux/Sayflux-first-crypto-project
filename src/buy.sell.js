let basePrice = Number(window.currentBasePrice || 185.0);

// UTILITIES
function random(min, max) {
  return (Math.random() * (max - min) + min);
}

function formatTime() {
  return new Date().toLocaleTimeString();
}

// ORDER BOOK
function renderOrders(container, isSell) {
  container.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const price = basePrice + random(isSell ? 0.3 : -0.7, isSell ? 1.2 : -0.2);
    const amount = random(0.1, 5).toFixed(4);
    const total = (price * amount).toFixed(2);

    container.innerHTML += `
      <div class="grid grid-cols-3 text-sm rounded-md px-2 py-1
        ${isSell ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"}">
        <span>$${price.toFixed(2)}</span>
        <span>${amount}</span>
        <span class="text-right text-slate-300">$${total}</span>
      </div>
    `;
  }
}

// RECENT TRADES
function addTrade() {
  const trades = document.getElementById("recentTrades");
  const isUp = Math.random() > 0.5;
  const price = basePrice + random(-0.5, 0.5);
  const amount = random(0.01, 2).toFixed(4);

  const trade = document.createElement("div");
  trade.className = "grid grid-cols-3 text-sm";
  trade.innerHTML = `
    <span class="${isUp ? "text-green-400" : "text-red-400"}">
      $${price.toFixed(2)}
    </span>
    <span>${amount}</span>
    <span class="text-right text-slate-400">${formatTime()}</span>
  `;

  trades.prepend(trade);

  if (trades.children.length > 15) {
    trades.removeChild(trades.lastChild);
  }
}

// UPDATE LOOP
function updateMarket() {
  basePrice += random(-0.3, 0.3);

  renderOrders(document.getElementById("sellOrders"), true);
  renderOrders(document.getElementById("buyOrders"), false);
  addTrade();
}

// INITIAL LOAD
updateMarket();
setInterval(updateMarket, 2500);

// Allows other scripts (coin selection) to sync market engine price.
window.setMarketBasePrice = function setMarketBasePrice(price) {
  const next = Number(price);
  if (!next || Number.isNaN(next)) return;
  basePrice = next;
  updateMarket();
};
