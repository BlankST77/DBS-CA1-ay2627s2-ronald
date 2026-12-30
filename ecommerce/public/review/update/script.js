document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  loadSelectedReview(token);
});

function showLoadError(text) {
  const message = document.getElementById("message");
  message.className = "message error";
  message.textContent = text;
  document.getElementById("myReviewsLink").hidden = false;
}

async function loadSelectedReview(token) {
  const reviewId = new URLSearchParams(window.location.search).get("reviewId");
  if (!/^[1-9]\d*$/.test(reviewId) || Number(reviewId) > 2147483647) {
    showLoadError("Please select a valid review from My Reviews.");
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
      showLoadError(data.message || "Unable to load your reviews.");
      return;
    }

    const review = data.reviews.find((item) => item.id === Number(reviewId));
    if (!review) {
      showLoadError("This review is no longer in My Reviews.");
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
  } catch (err) {
    showLoadError("Unable to load your review. Please try again.");
  }
}
