module.exports = function (source) {
  return source.replace(/^(const|let)\s+/gm, 'var ');
};