const express = require('express');
const app = express();

app.use(express.urlencoded({ extended: false }));

const PORT = process.env.PORT || 3000;

/**
 * Minimal USSD gateway for Africa's Talking style callbacks.
 * Body: { text } where text is the accumulated user input separated by '*'.
 */
app.post('/ussd', (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text : '';
  const parts = text.split('*').filter(Boolean);
  const step = parts.length === 0 ? '' : parts[parts.length - 1];
  let response;

  if (text === '') {
    response = 'CON Welcome to KilowattX\n1. Check Balance\n2. Buy Energy';
  } else if (text === '1') {
    response = 'END Your balance request has been received. You will receive an SMS shortly.';
  } else if (text === '2') {
    response = 'END Buy Energy\nDial *334# to complete M-Pesa payment.';
  } else if (step === '1' || step === '2') {
    response = 'END Invalid option selected. Please dial again.';
  } else {
    response = 'END Invalid option.';
  }

  res.set('Content-Type', 'text/plain');
  res.send(response);
});

app.get('/health', (_req, res) => res.json({ status: 'healthy' }));

app.listen(PORT, () => {
  console.log(`USSD API running on port ${PORT}`);
});
