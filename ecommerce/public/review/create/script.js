// TODO: Implement the code to delete a review and its associated comments
document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;
  loadSelectedProduct(token);
});

function showProductError(message) {
  document.getElementById("productName").textContent = message;
  document.getElementById("catalogueLink").hidden = false;
}

async function loadSelectedProduct(token) {
  const productId = localStorage.getItem("selectedProductId");
  if (!/^[1-9]\d*$/.test(productId) || Number(productId) > 2147483647) {
    showProductError("No valid product selected.");
    return;
  }

  try {
    const response = await fetch(`/api/product/retrieve/${productId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    if (response.status === 404) {
      showProductError("The selected product is no longer available.");
      return;
    }

    const data = await response.json();
    if (!response.ok || !data.success || data.product?.id !== Number(productId)) {
      showProductError("Unable to load the selected product. Please try again.");
      return;
    }

    document.getElementById("productName").textContent = data.product.name;
    const form = document.getElementById("reviewForm");
    // Keep the displayed product even if another tab changes the catalogue selection.
    form.dataset.productId = productId;
    form.hidden = false;
  } catch (err) {
    showProductError("Unable to load the selected product. Please try again.");
  }
}
