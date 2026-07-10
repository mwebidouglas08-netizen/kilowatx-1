const express = require('express');
const app = express();
app.use(express.urlencoded({ extended: false }));
app.post('/ussd', (req, res) => {
    const { text } = req.body;
    let response = "";
    if (text === '') response = "CON Welcome to KilowattX\\n1. Check Balance\\n2. Buy Energy";
    else if (text === '1') response = "END Your Balance: 14.5 kWh\\nLive Usage: 1.2 kW";
    else response = "END Invalid option.";
    res.set('Content-Type', 'text/plain');
    res.send(response);
});
app.listen(3000, () => console.log('USSD API running on port 3000'));