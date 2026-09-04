const express = require('express');
const app = express();
app.use(express.urlencoded({ extended: false }));

const PORT = process.env.PORT || 3000;

app.post('/ussd', (req, res) => {
    const { text } = req.body;
    let response = "";
    if (text === '') response = "CON Welcome to KilowattX\n1. Check Balance\n2. Buy Energy";
    else if (text === '1') response = "END Your Balance: Fetching...\nLive Usage: Connecting to meter...";
    else if (text === '2') response = "END Buy Energy\nDial *334# to complete M-Pesa payment.";
    else response = "END Invalid option.";
    res.set('Content-Type', 'text/plain');
    res.send(response);
});

app.listen(PORT, () => {
    console.log(`USSD API running on port ${PORT}`);
});
