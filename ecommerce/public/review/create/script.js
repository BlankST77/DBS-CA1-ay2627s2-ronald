document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("reviewForm").addEventListener("submit", submitReview);
  loadProducts(token);
});

function showProductError(message) {
  document.getElementById("message").textContent = message;
  document.getElementById("catalogueLink").hidden = false;
}

function selectProduct(product) {
  const button = document.getElementById("productId");
  button.value = product ? product.id : "";
  document.getElementById("selectedProduct").textContent = product ? `${product.id} - ${product.name}` : "";
  document.getElementById("productName").textContent = product ? " for " + product.name : "";
  document.getElementById("submitBtn").disabled = !product;
  document.getElementById("message").textContent = "";
  document.getElementById("catalogueLink").hidden = true;
}

function setupProductPicker(products) {
  const picker = document.getElementById("productPicker");
  const button = document.getElementById("productId");
  const dropdown = document.getElementById("productDropdown");
  const search = document.getElementById("productSearch");
  const results = document.getElementById("productResults");

  function closeDropdown() {
    dropdown.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }

  function createChoice(label, product) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.textContent = label;
    choice.addEventListener("click", () => {
      selectProduct(product);
      closeDropdown();
      button.focus();
    });
    return choice;
  }

  function filterProducts() {
    const query = search.value.trim().toLowerCase();
    results.replaceChildren();

    for (const product of products) {
      const label = `${product.id} - ${product.name}`;
      // An exact ID should come before matches in names such as "500ml".
      if (String(product.id) === query) {
        results.prepend(createChoice(label, product));
      } else if (label.toLowerCase().includes(query)) {
        results.appendChild(createChoice(label, product));
      }
    }

    document.getElementById("noProducts").hidden = results.childElementCount > 0;
    if (button.value && !query) {
      results.appendChild(createChoice("Clear selection", null));
    }
    results.scrollTop = 0;
  }

  button.disabled = false;
  button.addEventListener("click", () => {
    if (!dropdown.hidden) {
      closeDropdown();
      return;
    }
    search.value = "";
    filterProducts();
    dropdown.hidden = false;
    button.setAttribute("aria-expanded", "true");
    search.focus();
  });

  search.addEventListener("input", filterProducts);
  picker.addEventListener("keydown", (event) => {
    if (dropdown.hidden || event.isComposing) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown();
      button.focus();
    } else if (event.target === search && event.key === "Enter") {
      // Enter chooses a match without submitting the review.
      event.preventDefault();
      results.firstElementChild?.click();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = results.contains(event.target) ? event.target.nextElementSibling : results.firstElementChild;
      next?.focus();
    } else if (event.key === "ArrowUp" && results.contains(event.target)) {
      event.preventDefault();
      const previous = event.target.previousElementSibling || search;
      previous.focus();
    }
  });

  function closeIfOutside(event) {
    if (!picker.contains(event.target)) closeDropdown();
  }
  document.addEventListener("pointerdown", closeIfOutside);
  document.addEventListener("focusin", closeIfOutside);
}

async function loadProducts(token) {
  const productId = new URLSearchParams(window.location.search).get("productId");

  try {
    const response = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.products)) {
      showProductError("Unable to load products. Please try again.");
      return;
    }

    if (data.products.length === 0) {
      showProductError("No products are available.");
      return;
    }

    setupProductPicker(data.products);

    // Preselect the product when the member came from the catalogue.
    if (productId) {
      const product = data.products.find((item) => String(item.id) === productId);
      if (!product) {
        showProductError("Product unavailable. Choose another product from the list.");
        return;
      }
      selectProduct(product);
    }
  } catch (err) {
    showProductError("Unable to load products. Please try again.");
  }
}

async function submitReview(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const submitBtn = document.getElementById("submitBtn");
  const message = document.getElementById("message");
  const productSelect = document.getElementById("productId");
  const productId = Number(productSelect.value);
  if (submitBtn.disabled || !productId) {
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    showReviewError("Please sign in again in another tab, then submit your review.");
    return;
  }

  const rating = Number(document.getElementById("rating").value);
  const reviewText = document.getElementById("reviewText").value;

  productSelect.disabled = true;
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
      productSelect.disabled = false;
      submitBtn.disabled = false;
    }
  }
}

function showReviewError(text) {
  const message = document.getElementById("message");
  message.className = "message error";
  message.textContent = text;
}
