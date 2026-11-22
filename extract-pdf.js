import fs from "fs";
import pdf from "pdf-parse";

const data = fs.readFileSync("Estimate_0745_2026-12-20.pdf");
pdf(data).then(function(data) {
    console.log(data.text);
}).catch(function(err) {
    console.error(err);
});