"use strict";

require("dotenv").config();
const jwt = require("jsonwebtoken");
const base = "http://127.0.0.1:13006";
const token = jwt.sign(
  { sub: "ctk" },
  process.env.JWT_ACCESS_SECRET,
  {
    algorithm: process.env.JWT_ALGORITHM || "HS256",
    issuer: process.env.JWT_ISSUER,
    audience: process.env.JWT_AUDIENCE,
    expiresIn: "10m",
  },
);
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/json",
  "Content-Type": "application/json",
};

async function request(method, path, payload, expected = [200]) {
  const response = await fetch(base + path, {
    method,
    headers,
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!expected.includes(response.status)) {
    throw new Error(`${method} ${path}: received ${response.status}; expected ${expected.join("/")}; ${raw.slice(0, 300)}`);
  }
  console.log(`PASS ${method} ${path} -> ${response.status}`);
  return data;
}

function mandatory(resource, keys, label) {
  for (const key of keys) {
    if (resource?.[key] === undefined) throw new Error(`${label} is missing ${key}`);
  }
}

async function main() {
  const catalog = "/tmf-api/productCatalogManagement/v4";
  const spec = await request("POST", `${catalog}/productSpecification`, { name: "CTK spec" }, [201]);
  mandatory(spec, ["id", "href", "lastUpdate", "lifecycleStatus", "name"], "ProductSpecification POST");
  await request("GET", `${catalog}/productSpecification?limit=1`);
  await request("GET", `${catalog}/productSpecification?id=${spec.id}`);
  await request("GET", `${catalog}/productSpecification/${spec.id}`);

  const offer = await request("POST", `${catalog}/productOffering`, {
    name: "CTK offering",
    productSpecification: { id: spec.id, href: spec.href, name: spec.name, "@referredType": "ProductSpecification" },
  }, [201]);
  mandatory(offer, ["id", "href", "lastUpdate", "lifecycleStatus", "name", "productSpecification"], "ProductOffering POST");
  await request("GET", `${catalog}/productOffering?limit=50`);
  await request("GET", `${catalog}/productOffering?id=${offer.id}`);
  await request("PATCH", `${catalog}/productOffering/${offer.id}`, { name: "CTK offering updated" }, [200]);
  await request("DELETE", `${catalog}/productOffering/${offer.id}`, undefined, [204]);
  await request("GET", `${catalog}/productOffering/${offer.id}`, undefined, [404]);

  const price = await request("POST", `${catalog}/productOfferingPrice`, {
    name: "CTK price", isBundle: false, priceType: "recurring",
  }, [201]);
  mandatory(price, ["id", "href", "lastUpdate", "lifecycleStatus", "name", "priceType"], "ProductOfferingPrice POST");
  await request("GET", `${catalog}/productOfferingPrice?limit=50`);
  await request("GET", `${catalog}/productOfferingPrice?id=${price.id}`);
  await request("PATCH", `${catalog}/productOfferingPrice/${price.id}`, { name: "CTK price updated" }, [200]);
  await request("DELETE", `${catalog}/productOfferingPrice/${price.id}`, undefined, [204]);

  const inventory = "/tmf-api/productInventory/v4/product";
  const products = await request("GET", inventory);
  if (!Array.isArray(products) || products.length === 0) throw new Error("TMF637 returned no CTK-visible Products");
  mandatory(products[0], ["id", "href", "productCharacteristic", "productOffering", "relatedParty", "status"], "Product collection");
  await request("GET", `${inventory}?id=${encodeURIComponent(products[0].id)}`);

  const services = "/tmf-api/serviceInventory/v4/service";
  const service = await request("POST", services, {
    state: "active", serviceSpecification: { id: "1212", "@referredType": "ServiceSpecification" },
  }, [201]);
  mandatory(service, ["id", "href", "state", "serviceSpecification", "serviceDate"], "Service POST");
  await request("GET", services);
  await request("GET", `${services}?state=${encodeURIComponent(service.state)}`);
  await request("GET", `${services}?serviceDate=${encodeURIComponent(service.serviceDate)}`);
  await request("GET", `${services}/${service.id}`);
  await request("GET", `${services}/404ID`, undefined, [404]);
  console.log("All targeted CTK flow checks passed.");
}

main().catch((error) => {
  console.error("FAIL", error.message);
  process.exitCode = 1;
});
