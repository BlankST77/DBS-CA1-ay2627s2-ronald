document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  loadMyReviews(token);
});

async function loadMyReviews(token) {
  const loadingMessage = document.getElementById("loadingMessage");
  const errorMessage = document.getElementById("errorMessage");
  const emptyState = document.getElementById("emptyState");
  const reviewList = document.getElementById("reviewList");

  loadingMessage.hidden = false;
  errorMessage.hidden = true;
  emptyState.hidden = true;
  reviewList.hidden = true;

  try {
    const response = await fetch("/api/reviews/mine", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    const data = await response.json();
    if (!response.ok || !data.success || !Array.isArray(data.reviews)) {
      errorMessage.textContent = data.message || "Unable to load your reviews.";
      errorMessage.hidden = false;
      return;
    }

    if (data.reviews.length === 0) {
      emptyState.hidden = false;
      return;
    }

    renderReviews(data.reviews, reviewList);
    reviewList.hidden = false;
  } catch (err) {
    errorMessage.textContent = "Unable to load your reviews. Please try again.";
    errorMessage.hidden = false;
  } finally {
    loadingMessage.hidden = true;
  }
}

function renderReviews(reviews, reviewList) {
  const template = document.getElementById("reviewTemplate");
  reviewList.replaceChildren();

  for (const review of reviews) {
    const entry = template.content.cloneNode(true);
    entry.querySelector(".review-id").textContent = review.id;
    entry.querySelector(".product-name").textContent = review.productName;
    entry.querySelector(".review-text").textContent = review.reviewText;

    const stars = entry.querySelector(".stars");
    stars.textContent = "★".repeat(review.rating);
    stars.setAttribute("aria-label", `${review.rating} out of 5 stars`);

    const time = entry.querySelector("time");
    time.dateTime = review.updatedAt;
    time.textContent = formatReviewDate(review.updatedAt);

    entry.querySelector(".update-review").addEventListener("click", () => {
      window.location.href = `/review/update/?reviewId=${review.id}`;
    });

    entry.querySelector(".delete-review").addEventListener("click", () => {
      window.location.href = `/review/delete/?reviewId=${review.id}`;
    });

    reviewList.appendChild(entry);
  }
}

function formatReviewDate(updatedAt) {
  const date = new Date(updatedAt);
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();
  const time = date.toLocaleTimeString("en-US", { hour12: true });
  return `${day}/${month}/${year}, ${time}`;
}
