/* EDIT THIS FILE for delivery fees, payment labels and checkout settings. */
const settings = {
  // Get your free Web3Forms Access Key for wamaaofficial@gmail.com at https://web3forms.com
  web3formsAccessKey: 'd4c6d357-f176-4d72-b60d-f4569b87e629',
  orderSubject: 'New WAMAA Order Received',
  delivery: {
    dhaka: { label: 'Inside Dhaka', charge: 70 },
    outside: { label: 'Outside Dhaka', charge: 130 }
  },
  payment: { cod: 'Cash on Delivery', direct: 'Direct Payment' },
  requestTimeoutMs: 25000,
  text: {
    desktopHint: 'Drag a bag to swing it · Click to view',
    mobileHint: 'Swipe to see more · Tap a bag',
    sending: 'Sending order…',
    confirm: 'Confirm Order',
    unavailable: 'Sold out',
    sendError: 'We could not confirm your order was received. Your cart is saved. Please check your connection before trying again.',
    activationError: 'Ordering is not ready yet. Your cart is saved. Please try again later.',
    directNote: 'Direct Payment is a demo in this preview. No money is collected.'
  }
};
