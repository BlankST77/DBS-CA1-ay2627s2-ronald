// IDs from the URL or request body must fit PostgreSQL's positive SERIAL range.
const isValidId = (id) => {
  if (typeof id !== "string" && typeof id !== "number") {
    return false;
  }

  return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
};

module.exports = isValidId;
