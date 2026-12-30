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

    document.getElementById("reviewId").value = review.id;
    message.textContent = "";

    const dialog = document.getElementById("deleteDialog");
    const deleteBtn = document.getElementById("deleteBtn");
    deleteBtn.addEventListener("click", () => {
      dialog.returnValue = "cancel";
      dialog.showModal();
    });

    dialog.addEventListener("close", () => {
      if (dialog.returnValue === "delete") {
        deleteReview(review.id);
      }
    });

    deleteBtn.disabled = false;
  } catch (err) {
    showReviewError("Unable to load your review. Please try again.");
  }
}

async function deleteReview(reviewId) {
  const deleteBtn = document.getElementById("deleteBtn");
  if (deleteBtn.disabled) {
    return;
  }

  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  deleteBtn.disabled = true;
  const message = document.getElementById("message");
  message.className = "message";
  message.textContent = "Deleting review...";

  try {
    const response = await fetch(`/api/reviews/${reviewId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    if (response.status === 401 || response.status === 403) {
      window.location.href = "/auth/login";
      return;
    }

    if (response.status === 404) {
      showReviewError("This review is no longer in My Reviews.");
      return;
    }

    const data = await response.json();
    if (response.ok && data.success) {
      window.location.replace("/review/retrieve/all/");
      return;
    }

    showReviewError(data.message || "Unable to delete your review. Please try again.");
  } catch (err) {
    showReviewError("Could not confirm deletion. Check My Reviews before trying again.");
  }

  deleteBtn.disabled = false;
}
