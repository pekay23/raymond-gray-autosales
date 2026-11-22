const fs = require('fs');
const path = 'C:\\Projects\\raymond-gray-autosales\\components\\InvoiceForm.tsx';
const content = fs.readFileSync(path, 'utf8');
const fixed = content.replace('creates a receipt if > 0', 'creates a receipt if > 0');
fs.writeFileSync(path, fixed, 'utf8');
console.log('Fixed');