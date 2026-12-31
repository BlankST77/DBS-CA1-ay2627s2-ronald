// URL IDs must be positive integers within PostgreSQL's SERIAL range.
const isValidId = (id) => {
  return /^[1-9]\d*$/.test(id) && Number(id) <= 2147483647;
};

module.exports = isValidId;
