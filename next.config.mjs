export default {
  output: 'export',
  devIndicators: false,
  webpack(config) {
    // Keep the local preview usable on low-storage machines.
    config.cache = false
    return config
  }
}
