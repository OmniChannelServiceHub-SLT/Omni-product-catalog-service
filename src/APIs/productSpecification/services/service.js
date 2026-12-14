'use strict';

const FIELDS = new Set([
  'id', 'href', 'lastUpdate', 'lifecycleStatus', 'name', 'description',
  'brand', 'isBundle', 'version', 'attachment',
  'bundledProductSpecification', 'productSpecCharacteristic',
  'productSpecificationRelationship', 'targetProductSchema', 'validFor',
  '@type', '@baseType', '@schemaLocation',
]);

const WRITABLE = new Set([
  'name', 'description', 'brand', 'isBundle', 'lifecycleStatus', 'version',
  'attachment', 'bundledProductSpecification', 'productSpecCharacteristic',
  'productSpecificationRelationship', 'targetProductSchema', 'validFor',
  '@type', '@baseType', '@schemaLocation',
]);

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

function createProductSpecificationService({ ProductSpecification, publicBaseUrl }) {
  if (!ProductSpecification ||
      typeof ProductSpecification.find !== 'function' ||
      typeof ProductSpecification.create !== 'function' ||
      typeof ProductSpecification.countDocuments !== 'function') {
    throw new TypeError('A TMF620 ProductSpecification model is required.');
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
      throw fail(400, 'Unsupported ProductSpecification field.');
    }
    return [...new Set(['id', 'href', ...fields])];
  }

  function represent(record, chosen) {
    const id = record._id ? String(record._id) : record.id;
    const date = new Date(record.updatedAt || record.lastUpdate);
    if (typeof id !== 'string' || !id || !Number.isFinite(date.getTime()) ||
        typeof record.name !== 'string' || !record.name) {
      throw new Error('Stored ProductSpecification is incomplete.');
    }
    const result = {
      id,
      href: apiBase + '/productSpecification/' + encodeURIComponent(id),
      lastUpdate: date.toISOString(),
      lifecycleStatus: record.lifecycleStatus || 'Active',
      name: record.name,
      '@type': record['@type'] || 'ProductSpecification',
    };
    for (const key of FIELDS) {
      if (!['id', 'href', 'lastUpdate', 'lifecycleStatus', 'name', '@type'].includes(key) &&
          record[key] !== undefined) {
        result[key] = record[key];
      }
    }
    if (!chosen) return result;
    return Object.fromEntries(chosen
      .filter((key) => result[key] !== undefined)
      .map((key) => [key, result[key]]));
  }

  function properties(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw fail(400, 'A ProductSpecification object is required.');
    }
    if (Object.keys(body).some((key) => !WRITABLE.has(key))) {
      throw fail(400, 'The ProductSpecification contains unsupported properties.');
    }
    if (typeof body.name !== 'string' || !body.name.trim()) {
      throw fail(400, 'name must be a nonempty string.');
    }
    if (body.lifecycleStatus !== undefined &&
        (typeof body.lifecycleStatus !== 'string' || !body.lifecycleStatus.trim())) {
      throw fail(400, 'lifecycleStatus must be a nonempty string.');
    }
    return { ...body };
  }

  async function listProductSpecification({ query = {} }) {
    const allowed = new Set(['fields', 'offset', 'limit', 'id', 'name', 'lastUpdate', 'lifecycleStatus']);
    if (Object.keys(query).some((key) => !allowed.has(key))) {
      throw fail(400, 'Unsupported ProductSpecification filter.');
    }
    const chosen = selection(query.fields);
    const offset = integer(query.offset, 0, Number.MAX_SAFE_INTEGER);
    const limit = integer(query.limit, 100, 1000);
    const filter = {};
    for (const key of ['id', 'name', 'lastUpdate', 'lifecycleStatus']) {
      const value = query[key];
      if (value === undefined || value === '') continue;
      if (typeof value !== 'string' || !value.trim() || value.length > 256) {
        throw fail(400, key + ' must be a nonempty string.');
      }
      if (key === 'id') {
        if (!/^[a-fA-F0-9]{24}$/.test(value)) return { specifications: [], total: 0 };
        filter._id = value;
      } else if (key === 'lastUpdate') {
        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) throw fail(400, 'lastUpdate must be a valid date-time.');
        filter.updatedAt = date;
      } else {
        filter[key] = value;
      }
    }
    const total = await ProductSpecification.countDocuments(filter);
    if (limit === 0) return { specifications: [], total };
    const rows = await ProductSpecification.find(filter)
      .sort({ _id: 1 }).skip(offset).limit(limit).lean();
    return { specifications: rows.map((row) => represent(row, chosen)), total };
  }

  async function retrieveProductSpecification({ id, query = {} }) {
    if (Object.keys(query).some((key) => key !== 'fields')) {
      throw fail(400, 'Only fields is supported for ProductSpecification retrieval.');
    }
    const chosen = selection(query.fields);
    if (typeof id !== 'string' || !/^[a-fA-F0-9]{24}$/.test(id)) {
      throw fail(404, 'ProductSpecification not found.');
    }
    const record = await ProductSpecification.findOne({ _id: id }).lean();
    if (!record) throw fail(404, 'ProductSpecification not found.');
    return represent(record, chosen);
  }

  async function createProductSpecification({ body }) {
    const record = await ProductSpecification.create(properties(body));
    return represent(record.toObject ? record.toObject() : record, null);
  }

  return { listProductSpecification, retrieveProductSpecification, createProductSpecification };
}

module.exports = { createProductSpecificationService };
