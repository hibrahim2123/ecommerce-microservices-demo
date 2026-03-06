window.ShopSphere = window.ShopSphere || {};

window.ShopSphere.utils = {
  formatCurrency(value) {
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2
    }).format(Number(value || 0));
  },

  toErrorMessage(payload, status) {
    if (payload && typeof payload === "object") {
      return payload.message || payload.error || `Request failed (${status})`;
    }

    return `Request failed (${status})`;
  }
};
