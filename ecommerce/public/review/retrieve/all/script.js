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

    const count = data.reviews.length;
    if (count === 0) {
      emptyState.hidden = false;
      return;
    }

    reviewList.textContent = count === 1 ? "1 review" : `${count} reviews`;
    reviewList.hidden = false;
  } catch (err) {
    errorMessage.textContent = "Unable to load your reviews. Please try again.";
    errorMessage.hidden = false;
  } finally {
    loadingMessage.hidden = true;
  }
}
