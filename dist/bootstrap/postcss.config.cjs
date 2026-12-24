const prefixVariable = (value) => value.replace(/^--(?!bs-)/, '--bs-');
const prefixBootstrapVariables = {
  postcssPlugin: 'mympd-bootstrap-variable-prefix',
  Declaration(decl) {
    decl.prop = prefixVariable(decl.prop);
    decl.value = decl.value.replace(/var\(\s*--(?!bs-)([\w-]+)/g, 'var(--bs-$1');
  },
  AtRule(rule) {
    if (rule.name === 'property') {
      rule.params = prefixVariable(rule.params.trim());
    }
    rule.params = rule.params.replace(/var\(\s*--(?!bs-)([\w-]+)/g, 'var(--bs-$1');
  }
};

module.exports = { plugins: [prefixBootstrapVariables, require('autoprefixer')] };
