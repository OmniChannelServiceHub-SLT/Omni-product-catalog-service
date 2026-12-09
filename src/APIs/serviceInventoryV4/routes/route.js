'use strict';

const express = require('express');
const { createServiceInventoryV4Service } = require('../services/service');
const { createServiceInventoryV4Controller } = require('../controllers/controller');

function createServiceInventoryV4Router({ ServiceModel, jwtAuth, publicBaseUrl }) {
  if (typeof jwtAuth !== 'function') throw new TypeError('JWT middleware is required.');
  const router = express.Router();
  const controller = createServiceInventoryV4Controller(
    createServiceInventoryV4Service({ ServiceModel, publicBaseUrl }),
  );
  router.post('/service', jwtAuth, controller.create);
  router.get('/service', jwtAuth, controller.list);
  router.get('/service/:id', jwtAuth, controller.retrieve);
  router.patch('/service/:id', jwtAuth, controller.patch);
  return router;
}

module.exports = { createServiceInventoryV4Router };
