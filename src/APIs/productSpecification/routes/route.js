'use strict';

const express = require('express');
const { createProductSpecificationService } = require('../services/service');
const { createProductSpecificationController } = require('../controllers/controller');

function createProductSpecificationRouter({ ProductSpecification, jwtAuth, publicBaseUrl }) {
  if (typeof jwtAuth !== 'function') throw new TypeError('JWT middleware is required.');
  const router = express.Router();
  const controller = createProductSpecificationController(
    createProductSpecificationService({ ProductSpecification, publicBaseUrl }),
  );
  router.post('/productSpecification', jwtAuth, controller.create);
  router.get('/productSpecification', jwtAuth, controller.list);
  router.get('/productSpecification/:id', jwtAuth, controller.retrieve);
  return router;
}

module.exports = { createProductSpecificationRouter };
