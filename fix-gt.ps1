$content = Get-Content "C:\Projects\raymond-gray-autosales\components\InvoiceForm.tsx" -Raw
$content = $content -replace 'creates a receipt if > 0', 'creates a receipt if > 0'
Set-Content "C:\Projects\raymond-gray-autosales\components\InvoiceForm.tsx" -Value $content -NoNewline