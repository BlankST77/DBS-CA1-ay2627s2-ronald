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
    renderProductReviews(data.reviews);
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

  document.getElementById("manufacturedOn").textContent = formatDateTime(product.manufacturedOn);
}

function formatDateTime(value) {
  if (!value) return "N/A";

  const date = new Date(value);
  const time = date.toLocaleTimeString("en-US", { hour12: true });
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}, ${time}`;
}

function renderProductReviews(reviews) {
  const reviewList = document.getElementById("productReviews");
  const template = document.getElementById("productReviewTemplate");
  const currentMemberId = Number(localStorage.getItem("memberId"));
  reviewList.replaceChildren();

  if (!Array.isArray(reviews)) {
    reviewList.textContent = "Unable to load reviews.";
    return;
  }

  if (reviews.length === 0) {
    reviewList.textContent = "No reviews for this product yet.";
    return;
  }

  for (const review of reviews) {
    const entry = template.content.cloneNode(true);
    const article = entry.querySelector(".product-review");
    article.dataset.reviewId = review.id;
    article.dataset.memberId = review.memberId;

    entry.querySelector(".member-username").textContent = review.memberUsername;
    entry.querySelector(".review-text").textContent = review.reviewText;

    const stars = entry.querySelector(".stars");
    stars.textContent = "★".repeat(review.rating);
    stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);

    const time = entry.querySelector("time");
    time.dateTime = review.updatedAt;
    time.textContent = formatDateTime(review.updatedAt);

    entry.querySelector(".comments").id = `comments-${review.id}`;
    entry.querySelector(".comment-status").id = `comment-status-${review.id}`;

    // Review authors can reply, but cannot start a thread on their own review.
    if (currentMemberId > 0 && currentMemberId !== review.memberId) {
      article.appendChild(buildCommentForm(review.id));
    }

    reviewList.appendChild(entry);
    loadComments(review.id);
  }
}

async function loadComments(reviewId) {
  const container = document.getElementById(`comments-${reviewId}`);
  const token = localStorage.getItem("token");
  // Leave open replies in place until the refreshed thread is ready.
  const feedback = document.getElementById(`comment-status-${reviewId}`);
  if (!container.childElementCount) {
    feedback.textContent = "Loading comments...";
  }

  try {
    const response = await fetch(`/api/comments/review/${reviewId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 401 || response.status === 403) {
      feedback.textContent = "Please sign in again to view comments.";
      return;
    }

    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.comments)) {
      feedback.textContent = "Unable to load comments.";
      return;
    }

    renderComments(container, data.comments);
    feedback.textContent = "";
    return true;
  } catch (err) {
    feedback.textContent = "Unable to load comments.";
  }
}

function renderComments(container, comments) {
  const openReplies = container.querySelectorAll(".comment-form");
  container.replaceChildren();

  // Group this review's comments without changing the order of siblings.
  const commentsByParent = new Map();
  for (const comment of comments) {
    const parentId = comment.parentCommentId;
    if (!commentsByParent.has(parentId)) {
      commentsByParent.set(parentId, []);
    }
    commentsByParent.get(parentId).push(comment);
  }

  // Top-level comments have no parent.
  const currentMemberId = Number(localStorage.getItem("memberId"));
  const review = container.closest(".product-review");
  const isReviewAuthor = currentMemberId === Number(review.dataset.memberId);
  renderCommentBranch(container, null, commentsByParent, currentMemberId, isReviewAuthor);

  // Reuse each open form so its draft and feedback stay with the same parent.
  for (const form of openReplies) {
    const button = container.querySelector(`#reply-button-${form.dataset.parentCommentId}`);
    if (button) {
      button.hidden = true;
      button.after(form);
    }
  }

  if (!container.childElementCount) {
    container.textContent = "No comments yet.";
  }
}

function renderCommentBranch(container, parentId, commentsByParent, currentMemberId, isReviewAuthor) {
  const comments = commentsByParent.get(parentId) || [];

  for (const comment of comments) {
    const entry = document.createElement("div");
    entry.className = "comment";
    entry.dataset.commentId = comment.id;

    if (!comment.deletedAt) {
      const text = document.createElement("p");
      text.textContent = `${comment.memberUsername}: ${comment.commentText} (${formatDateTime(comment.createdAt)})`;
      entry.appendChild(text);

      if (comment.memberId === currentMemberId) {
        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "delete-comment";
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
          deleteComment(comment.id, comment.reviewId);
        });
        entry.appendChild(deleteButton);
      }

      // Only the review author is restricted from replying to their own comments.
      if (currentMemberId > 0 && (!isReviewAuthor || comment.memberId !== currentMemberId)) {
        const replyButton = document.createElement("button");
        replyButton.type = "button";
        replyButton.id = `reply-button-${comment.id}`;
        replyButton.textContent = "Reply";
        replyButton.addEventListener("click", () => {
          showReplyForm(comment, replyButton);
        });
        entry.appendChild(replyButton);
      }
    }

    // Render replies first to check whether any descendants are still visible.
    if (commentsByParent.has(comment.id)) {
      const replies = document.createElement("div");
      replies.className = "replies";
      renderCommentBranch(replies, comment.id, commentsByParent, currentMemberId, isReviewAuthor);
      if (replies.childElementCount) {
        if (comment.deletedAt) {
          const placeholder = document.createElement("p");
          placeholder.className = "deleted-comment";
          placeholder.textContent = "Comment deleted";
          entry.appendChild(placeholder);
        }
        entry.appendChild(replies);
      }
    }

    if (entry.childElementCount) {
      container.appendChild(entry);
    }
  }
}

function buildCommentForm(reviewId, parentComment = null) {
  const template = document.getElementById("commentFormTemplate");
  const form = template.content.querySelector("form").cloneNode(true);
  const field = form.querySelector("textarea");
  const label = form.querySelector("label");
  form.dataset.reviewId = reviewId;

  if (parentComment) {
    form.dataset.parentCommentId = parentComment.id;
    field.id = `reply-text-${parentComment.id}`;
    label.textContent = `Reply to ${parentComment.memberUsername}`;
  } else {
    field.id = `comment-text-${reviewId}`;
  }

  label.htmlFor = field.id;
  const message = form.querySelector(".form-status");
  message.id = `${field.id}-status`;
  field.setAttribute("aria-describedby", message.id);
  field.addEventListener("input", () => {
    message.textContent = "";
  });
  form.addEventListener("submit", createComment);
  return form;
}

function showReplyForm(comment, replyButton) {
  const form = buildCommentForm(comment.reviewId, comment);
  const cancelButton = document.createElement("button");
  cancelButton.type = "button";
  cancelButton.textContent = "Cancel";
  cancelButton.addEventListener("click", () => {
    const currentButton = document.getElementById(`reply-button-${comment.id}`);
    form.remove();
    currentButton.hidden = false;
    currentButton.focus();
  });

  form.querySelector(".form-status").before(cancelButton);
  replyButton.hidden = true;
  replyButton.after(form);
  form.querySelector("textarea").focus();
}

async function createComment(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const field = form.querySelector("textarea");
  if (field.disabled) return;

  const reviewId = form.dataset.reviewId;
  const parentCommentId = form.dataset.parentCommentId
    ? Number(form.dataset.parentCommentId)
    : null;
  const message = form.querySelector(".form-status");
  // Check the full draft so a long paste is never silently cut off.
  if (!field.value.trim() || Array.from(field.value).length > 500) {
    message.textContent = "Comment text must have 1 to 500 characters.";
    field.focus();
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    message.textContent = "Please sign in again to post your comment.";
    return;
  }

  // Keep the draft unchanged while the server processes this form.
  const buttons = form.querySelectorAll("button");
  field.disabled = true;
  for (const button of buttons) {
    button.disabled = true;
  }
  message.textContent = "Posting comment...";

  try {
    const response = await fetch(`/api/comments/review/${reviewId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ commentText: field.value, parentCommentId }),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      message.textContent = data.message || "Unable to post your comment.";
      return;
    }

    form.reset();
    message.textContent = data.message || "Comment posted.";
    await loadComments(reviewId);
  } catch (err) {
    message.textContent = "Could not confirm submission. Refresh the page before trying again.";
  } finally {
    field.disabled = false;
    for (const button of buttons) {
      button.disabled = false;
    }
  }
}

async function deleteComment(commentId, reviewId) {
  if (!window.confirm("Delete this comment? Existing replies will remain.")) {
    return;
  }

  const message = document.getElementById(`comment-status-${reviewId}`);
  const token = localStorage.getItem("token");
  if (!token) {
    message.textContent = "Please sign in again to delete your comment.";
    return;
  }

  // Prevent overlapping deletions while this review's comments reload.
  const container = document.getElementById(`comments-${reviewId}`);
  const buttons = container.querySelectorAll(".delete-comment");
  for (const button of buttons) {
    button.disabled = true;
  }
  message.textContent = "Deleting comment...";

  try {
    const response = await fetch(`/api/comments/${commentId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 401 || response.status === 403) {
      message.textContent = "Please sign in again to delete your comment.";
      return;
    }

    const data = await response.json();
    if (!response.ok || !data.success) {
      message.textContent = data.message || "Unable to delete your comment.";
      return;
    }

    const refreshed = await loadComments(reviewId);
    if (refreshed) {
      message.textContent = "Comment deleted.";
    }
  } catch (err) {
    message.textContent = "Could not confirm deletion. Refresh the page before trying again.";
  } finally {
    for (const button of buttons) {
      button.disabled = false;
    }
  }
}
