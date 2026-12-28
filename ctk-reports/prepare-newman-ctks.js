"use strict";

require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const jwt = require("jsonwebtoken");

const suites = {
  "TMF620-v4": ["Product_Catalog", "http://127.0.0.1:13006/tmf-api/productCatalogManagement/v4/"],
  "TMF637-v4": ["Product_Inventory", "http://127.0.0.1:13006/tmf-api/productInventory/v4/"],
  "TMF638-v4": ["Service_Inventory", "http://127.0.0.1:13006/tmf-api/serviceInventory/v4/"],
};

const token = jwt.sign(
  { sub: "ctk" },
  process.env.JWT_ACCESS_SECRET,
  {
    algorithm: process.env.JWT_ALGORITHM || "HS256",
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
    expiresIn: "15m",
  },
);

function replaceAuthorization(value) {
  if (Array.isArray(value)) {
    for (const item of value) replaceAuthorization(item);
  } else if (value && typeof value === "object") {
    if (value.key?.toLowerCase() === "authorization" && typeof value.value === "string") {
      value.value = `Bearer ${token}`;
    }
    for (const item of Object.values(value)) replaceAuthorization(item);
  }
}

for (const [suite, [variable, url]] of Object.entries(suites)) {
  const source = path.join(__dirname, `temp2-${suite}.postman_collection.json`);
  const collection = JSON.parse(fs.readFileSync(source, "utf8"));
  collection.variable = [{ key: variable, value: url, type: "string", enabled: true }];
  replaceAuthorization(collection);
  const output = path.join(__dirname, `temp2-${suite}-ready.json`);
  fs.writeFileSync(output, JSON.stringify(collection));
  console.log(`${suite}: ready for direct Newman execution`);
}
