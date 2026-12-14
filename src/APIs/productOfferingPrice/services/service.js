'use strict';

const FIELDS = new Set([
  'id', 'href', 'description', 'isBundle', 'lifecycleStatus', 'name',
  'priceType', 'recurringChargePeriodLength', 'recurringChargePeriodType',
  'unitOfMeasure', 'price', 'percentage', 'tax', 'bundledPopRelationship',
  'productOfferingTerm', 'validFor', '@type', '@baseType', '@schemaLocation',
]);

const WRITABLE = new Set([...FIELDS].filter((field) => !['id', 'href'].includes(field)));

function fail(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function integer(value, fallback, maximum) {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw fail(400, 'offset and limit must be nonnegative integers.');
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number > maximum) {
    throw fail(400, 'Pagination value is outside the supported range.');
  }
  return number;
}

function createProductOfferingPriceService({ ProductOfferingPrice, publicBaseUrl }) {
  if (!ProductOfferingPrice ||
      typeof ProductOfferingPrice.find !== 'function' ||
      typeof ProductOfferingPrice.create !== 'function' ||
      typeof ProductOfferingPrice.countDocuments !== 'function') {
    throw new TypeError('A TMF620 ProductOfferingPrice model is required.');
  }
  const base = new URL(publicBaseUrl);
  if (!['http:', 'https:'].includes(base.protocol) || base.username ||
      base.password || base.search || base.hash) {
    throw new TypeError('publicBaseUrl must be a trusted HTTP(S) URL.');
  }
  const apiBase = base.href.replace(/\/$/, '') +
    '/tmf-api/productCatalogManagement/v4';

  function selection(value) {
    if (value === undefined || value === '') return null;
    if (typeof value !== 'string' || !value.trim()) {
      throw fail(400, 'fields must be a nonempty comma-separated string.');
    }
    const fields = value.split(',').map((field) => field.trim());
    if (fields.some((field) => !FIELDS.has(field))) {
      throw fail(400, 'Unsupported ProductOfferingPrice field.');
    }
    return [...new Set(['id', 'href', ...fields])];
  }

  function represent(record, chosen) {
    const id = record._id ? String(record._id) : record.id;
    const date = new Date(record.updatedAt || record.lastUpdate);
    if (typeof id !== 'string' || !id || !Number.isFinite(date.getTime()) ||
        typeof record.name !== 'string' || !record.name) {
      throw new Error('Stored ProductOfferingPrice is incomplete.');
    }
    const result = {
      id,
      href: apiBase + '/productOfferingPrice/' + encodeURIComponent(id),
      lastUpdate: date.toISOString(),
      lifecycleStatus: record.lifecycleStatus || 'Active',
      name: record.name,
      isBundle: record.isBundle === true,
      '@type': record['@type'] || 'ProductOfferingPrice',
    };
    for (const key of FIELDS) {
      if (!['id', 'href', 'lastUpdate', 'lifecycleStatus', 'name', 'isBundle', '@type'].includes(key) &&
          record[key] !== undefined) {
        result[key] = record[key];
      }
    }
    if (!chosen) return result;
    return Object.fromEntries(chosen
      .filter((key) => result[key] !== undefined)
      .map((key) => [key, result[key]]));
  }

  function properties(body, { partial = false } = {}) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw fail(400, 'A ProductOfferingPrice object is required.');
    }
    if (Object.keys(body).some((key) => !WRITABLE.has(key))) {
      throw fail(400, 'The ProductOfferingPrice contains unsupported properties.');
    }
    if (!partial && (typeof body.name !== 'string' || !body.name.trim())) {
      throw fail(400, 'name must be a nonempty string.');
    }
    if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim())) {
      throw fail(400, 'name must be a nonempty string.');
    }
    if (body.lifecycleStatus !== undefined &&
        (typeof body.lifecycleStatus !== 'string' || !body.lifecycleStatus.trim())) {
      throw fail(400, 'lifecycleStatus must be a nonempty string.');
    }
    if (body.isBundle !== undefined && typeof body.isBundle !== 'boolean') {
      throw fail(400, 'isBundle must be a boolean.');
    }
    if (!partial && body.isBundle !== true &&
        (typeof body.priceType !== 'string' || !body.priceType.trim())) {
      throw fail(400, 'A non-bundle ProductOfferingPrice requires priceType.');
    }
    if (body.priceType !== undefined &&
        (typeof body.priceType !== 'string' || !body.priceType.trim())) {
      throw fail(400, 'priceType must be a nonempty string.');
    }
    return { ...body };
  }

  async function listProductOfferingPrice({ query = {} }) {
    const allowed = new Set(['fields', 'offset', 'limit', 'id', 'name', 'lastUpdate', 'lifecycleStatus', 'priceType']);
    if (Object.keys(query).some((key) => !allowed.has(key))) {
      throw fail(400, 'Unsupported ProductOfferingPrice filter.');
    }
    const chosen = selection(query.fields);
    const offset = integer(query.offset, 0, Number.MAX_SAFE_INTEGER);
    const limit = integer(query.limit, 100, 1000);
    const filter = {};
    for (const key of ['id', 'name', 'lastUpdate', 'lifecycleStatus', 'priceType']) {
      const value = query[key];
      if (value === undefined || value === '') continue;
      if (typeof value !== 'string' || !value.trim() || value.length > 256) {
        throw fail(400, key + ' must be a nonempty string.');
      }
      if (key === 'id') {
        if (!/^[a-fA-F0-9]{24}$/.test(value)) return { prices: [], total: 0 };
        filter._id = value;
      } else if (key === 'lastUpdate') {
        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) throw fail(400, 'lastUpdate must be a valid date-time.');
        filter.updatedAt = date;
      } else {
        filter[key] = value;
      }
    }
    const total = await ProductOfferingPrice.countDocuments(filter);
    if (limit === 0) return { prices: [], total };
    const rows = await ProductOfferingPrice.find(filter)
      .sort({ _id: 1 }).skip(offset).limit(limit).lean();
    return { prices: rows.map((row) => represent(row, chosen)), total };
  }

  async function retrieveProductOfferingPrice({ id, query = {} }) {
    if (Object.keys(query).some((key) => key !== 'fields')) {
      throw fail(400, 'Only fields is supported for ProductOfferingPrice retrieval.');
    }
    const chosen = selection(query.fields);
    if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, 'ProductOfferingPrice not found.');
    }
    const record = await ProductOfferingPrice.findOne({ _id: id }).lean();
    if (!record) throw fail(404, 'ProductOfferingPrice not found.');
    return represent(record, chosen);
  }

  async function createProductOfferingPrice({ body }) {
    const payload = properties(body);
    payload.isBundle = payload.isBundle === true;
    payload.lifecycleStatus = payload.lifecycleStatus || 'Active';
    const record = await ProductOfferingPrice.create(payload);
    return represent(record.toObject ? record.toObject() : record, null);
  }

  async function patchProductOfferingPrice({ id, body }) {
    if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, 'ProductOfferingPrice not found.');
    }
    const payload = properties(body, { partial: true });
    if (!Object.keys(payload).length) throw fail(400, 'At least one property is required.');
    const record = await ProductOfferingPrice.findOneAndUpdate(
      { _id: id }, { $set: payload }, { new: true, runValidators: true },
    );
    if (!record) throw fail(404, 'ProductOfferingPrice not found.');
    return represent(record.toObject ? record.toObject() : record, null);
  }

  async function deleteProductOfferingPrice({ id }) {
    if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, 'ProductOfferingPrice not found.');
    }
    const record = await ProductOfferingPrice.findOneAndDelete({ _id: id });
    if (!record) throw fail(404, 'ProductOfferingPrice not found.');
  }

  return {
    listProductOfferingPrice,
    retrieveProductOfferingPrice,
    createProductOfferingPrice,
    patchProductOfferingPrice,
    deleteProductOfferingPrice,
  };
}

module.exports = { createProductOfferingPriceService };
