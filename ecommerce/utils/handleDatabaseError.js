const databaseErrors = {
  "22023": { status: 400, message: "Invalid input." },
  "22P02": { status: 400, message: "Invalid input format." },
  "22003": { status: 400, message: "Number is out of range." },
  "42501": { status: 403, message: "You cannot perform this action." },
  P0002: { status: 404, message: "Record not found." },
  "23505": { status: 409, message: "This record already exists." },
};

const handleDatabaseError = (err, res) => {
  const error = databaseErrors[err.code];
  if (!error) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error." });
  }

  let { status, message } = error;

  // Only show messages deliberately raised by our PostgreSQL functions.
  if (err.routine === "exec_stmt_raise") {
    message = err.message;

    // create_review uses 22023 for both validation and purchase eligibility.
    if (message === "A completed purchase is required to review this product.") {
      status = 403;
    }
  }

  return res.status(status).json({ success: false, message });
};

module.exports = handleDatabaseError;
