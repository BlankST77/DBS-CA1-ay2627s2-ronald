let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const productId = new URLSearchParams(window.location.search).get("productId");
  if (productId) {
    document.body.classList.add("detail-view");
    document.title = "Retrieve Single Product";
    document.getElementById("catalogue").hidden = true;
    document.getElementById("productDetail").hidden = false;
    loadProductDetail(productId, token);
    return;
  }

  loadProducts();
});

// =============================================================
// TODO: Implement this function to create a comment
// This function should:
// 1. Read the review ID and comment text from the form
// 2. Send a POST request to /api/comment/create
// 3. Display a success or error message
// =============================================================
function createComment(reviewId) {
  // TODO: Students to implement this function
}

// =============================================================
// TODO: Implement this function to delete a comment
// This function should:
// 1. Read the comment ID from the form
// 2. Send a DELETE request to /api/comment/delete
// 3. Display a success or error message
// =============================================================
function deleteComment(commentId) {
  // TODO: Students to implement this function
}

async function loadProducts() {
  const token = localStorage.getItem("token");
  try {
    const res = await fetch("/api/product/retrieve/all", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) {
      allProducts = data.products;
      renderProducts(allProducts);
    } else {
      showError(data.message);
    }
  } catch (err) {
    showError("Failed to load products. Please try again.");
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productGrid");
  const countEl = document.getElementById("productCount");

  countEl.textContent = `Showing ${products.length} product${products.length !== 1 ? "s" : ""}`;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="no-results">
        <div class="no-results-icon">🔍</div>
        <h3>No products found</h3>
        <p>Try adjusting your search or filter.</p>
      </div>`;
    return;
  }

  grid.innerHTML = products.map((p) => {
    const stockClass = p.stockQuantity === 0 ? "out" : p.stockQuantity < 20 ? "low" : "";
    const stockLabel = p.stockQuantity === 0 ? "Out of Stock" : `${p.stockQuantity} in stock`;
    return `
      <div class="product-card">
        <div class="product-image-wrapper">
          <div class="product-image-placeholder">🍶</div>
          <span class="product-type-badge">${p.productType || "Bottle"}</span>
        </div>
        <div class="product-body">
          <div class="product-name" id="product-name-${p.id}">${p.name}</div>
          <div class="product-description">${p.description || "No description available."}</div>
          <div class="product-country">🌏 Made in ${p.country || "N/A"}</div>
          <div class="product-meta">
            <span class="product-price">S$${parseFloat(p.unitPrice).toFixed(2)}</span>
            <span class="product-stock ${stockClass}">${stockLabel}</span>
          </div>
          <a class="view-product" href="/product/retrieve/?productId=${p.id}"
             aria-describedby="product-name-${p.id}">View product</a>
          <button class="btn-review" onclick="goToReview(${p.id})">
            ✍️ Write a Review
          </button>
        </div>
      </div>`;
  }).join("");
}

function filterProducts() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const category = document.getElementById("categoryFilter").value;
  const sort = document.getElementById("sortFilter").value;

  let filtered = allProducts.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search) ||
      (p.description && p.description.toLowerCase().includes(search));
    const matchCategory = !category || p.productType === category;
    return matchSearch && matchCategory;
  });

  if (sort === "price-asc") filtered.sort((a, b) => a.unitPrice - b.unitPrice);
  else if (sort === "price-desc") filtered.sort((a, b) => b.unitPrice - a.unitPrice);
  else if (sort === "name-asc") filtered.sort((a, b) => a.name.localeCompare(b.name));

  renderProducts(filtered);
}

function goToReview(productId) {
  window.location.href = `/review/create?productId=${productId}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}

function showError(msg) {
  const el = document.getElementById("message");
  el.textContent = msg;
  el.className = "message error";
}

function showProductError(message) {
  document.getElementById("productMessage").textContent = message;
  document.getElementById("catalogueLink").hidden = false;
}

async function loadProductDetail(productId, token) {
  if (!/^[1-9]\d*$/.test(productId) || Number(productId) > 2147483647) {
    showProductError("Invalid product ID.");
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

    const data = await response.json();
    if (!response.ok || !data.success || data.product?.id !== Number(productId)) {
      showProductError(data.message || "Product not found.");
      return;
    }

    renderProductDetail(data.product);
    document.getElementById("productMessage").textContent = "";
    document.getElementById("productTable").hidden = false;
    document.getElementById("reviewsSection").hidden = false;
  } catch (err) {
    showProductError("Unable to load this product. Please try again.");
  }
}

function renderProductDetail(product) {
  document.getElementById("productName").textContent = product.name || "N/A";
  document.getElementById("productDescription").textContent = product.description || "N/A";
  document.getElementById("productPrice").textContent = Number(product.unitPrice).toFixed(2);
  document.getElementById("productCountry").textContent = product.country || "N/A";
  document.getElementById("productType").textContent = product.productType || "N/A";

  const image = document.getElementById("productImage");
  image.alt = product.name || "Product";
  image.onerror = () => {
    image.onerror = null;
    image.src = "/images/product.png";
  };
  image.src = product.imageUrl || "/images/product.png";

  const manufacturedOn = document.getElementById("manufacturedOn");
  if (product.manufacturedOn) {
    const date = new Date(product.manufacturedOn);
    const time = date.toLocaleTimeString("en-US", { hour12: true });
    manufacturedOn.textContent = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}, ${time}`;
  } else {
    manufacturedOn.textContent = "N/A";
  }
}
