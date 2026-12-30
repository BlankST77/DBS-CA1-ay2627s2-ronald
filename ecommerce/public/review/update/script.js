document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  loadSelectedReview(token);
});

function showReviewError(text) {
  const message = document.getElementById("message");
  message.className = "message error";
  message.textContent = text;
  document.getElementById("myReviewsLink").hidden = false;
}

async function loadSelectedReview(token) {
  const reviewId = new URLSearchParams(window.location.search).get("reviewId");
  if (!/^[1-9]\d*$/.test(reviewId) || Number(reviewId) > 2147483647) {
    showReviewError("Please select a valid review from My Reviews.");
    return;
  }

  const message = document.getElementById("message");
  message.textContent = "Loading review...";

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
      showReviewError(data.message || "Unable to load your reviews.");
      return;
    }

    const review = data.reviews.find((item) => item.id === Number(reviewId));
    if (!review) {
      showReviewError("This review is no longer in My Reviews.");
      return;
    }

    const rating = document.getElementById("rating");
    const reviewText = document.getElementById("reviewText");
    document.getElementById("reviewId").value = review.id;
    rating.value = review.rating;
    reviewText.value = review.reviewText;
    rating.disabled = false;
    reviewText.disabled = false;
    message.textContent = "";

    const form = document.getElementById("reviewForm");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitReviewUpdate(review.id);
    });
    document.getElementById("submitBtn").disabled = false;
  } catch (err) {
    showReviewError("Unable to load your review. Please try again.");
  }
}

async function submitReviewUpdate(reviewId) {
  const submitBtn = document.getElementById("submitBtn");
  if (submitBtn.disabled) {
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    showReviewError("Please sign in again in another tab, then retry your update.");
    return;
  }

  const rating = Number(document.getElementById("rating").value);
  const reviewText = document.getElementById("reviewText").value;
  const message = document.getElementById("message");

  submitBtn.disabled = true;
  message.className = "message";
  message.textContent = "Updating review...";

  try {
    const response = await fetch(`/api/reviews/${reviewId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rating, reviewText }),
    });

    const data = await response.json();
    if (response.ok && data.success) {
      window.location.href = "/review/retrieve/all/";
      return;
    }

    showReviewError(data.message || "Unable to update your review. Please try again.");
  } catch (err) {
    showReviewError("Could not confirm your update. Check My Reviews before trying again.");
  }

  submitBtn.disabled = false;
}
