'use strict';

const express = require('express');
const { createProductOfferingPriceService } = require('../services/service');
const { createProductOfferingPriceController } = require('../controllers/controller');

function createProductOfferingPriceRouter({ ProductOfferingPrice, jwtAuth, publicBaseUrl }) {
  if (typeof jwtAuth !== 'function') throw new TypeError('JWT middleware is required.');
  const router = express.Router();
  const controller = createProductOfferingPriceController(
    createProductOfferingPriceService({ ProductOfferingPrice, publicBaseUrl }),
  );
  router.post('/productOfferingPrice', jwtAuth, controller.create);
  router.get('/productOfferingPrice', jwtAuth, controller.list);
  router.get('/productOfferingPrice/:id', jwtAuth, controller.retrieve);
  router.patch('/productOfferingPrice/:id', jwtAuth, controller.patch);
  router.delete('/productOfferingPrice/:id', jwtAuth, controller.remove);
  return router;
}

module.exports = { createProductOfferingPriceRouter };
