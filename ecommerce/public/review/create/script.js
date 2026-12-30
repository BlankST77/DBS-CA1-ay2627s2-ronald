document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;
  document.getElementById("reviewForm").addEventListener("submit", submitReview);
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
    document.getElementById("submitBtn").disabled = false;
  } catch (err) {
    showProductError("Unable to load the selected product. Please try again.");
  }
}

async function submitReview(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitBtn = document.getElementById("submitBtn");
  const message = document.getElementById("message");
  if (submitBtn.disabled || !form.dataset.productId) {
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    showReviewError("Please sign in again in another tab, then submit your review.");
    return;
  }

  const productId = Number(form.dataset.productId);
  const rating = Number(document.getElementById("rating").value);
  const reviewText = document.getElementById("reviewText").value;

  submitBtn.disabled = true;
  message.className = "message";
  message.textContent = "Submitting review...";

  try {
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, rating, reviewText }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      showReviewError(data.message || "Unable to submit your review. Please try again.");
      return;
    }

    form.hidden = true;
    message.className = "message success";
    message.textContent = "Review submitted successfully.";
    document.getElementById("myReviewsLink").hidden = false;
  } catch (err) {
    showReviewError("Could not confirm your submission. Check My Reviews before trying again.");
  } finally {
    if (!form.hidden) {
      submitBtn.disabled = false;
    }
  }
}

function showReviewError(text) {
  const message = document.getElementById("message");
  message.className = "message error";
  message.textContent = text;
}
