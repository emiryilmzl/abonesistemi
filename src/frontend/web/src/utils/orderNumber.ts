export function generateOrderNumber() {
  const randomValues = new Uint8Array(11)

  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(randomValues)
    return `#${Array.from(randomValues, value => value % 10).join('')}`
  } else {
    return `#${Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join('')}`
  }
}
