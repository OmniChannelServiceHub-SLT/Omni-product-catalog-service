// TMF620 - Product Catalog Management: ProductOffering resource.
// Every "list of purchasable packages" API this service owns is really the
// same TMF resource type (ProductOffering), just a different offeringType:
//   vasAddon         -> listVASDataBundlePackages
//   broadbandPackage -> listBBPackages, listBBPackageDetails
//   dataGift         -> createDataGiftPackages
//   dataGiftMobile   -> listDataGiftPackagesMobile
//   advancedReporting-> listAdvancedReportingPackage
// One collection, one model, filtered by offeringType - instead of one
// collection per business feature.
const mongoose = require('mongoose');

const productOfferingSchema = new mongoose.Schema(
  {
    offeringType: {
      type: String,
      required: false,
      enum: ['vasAddon', 'broadbandPackage', 'peoPackage', 'voicePackage', 'peoVasProduct', 'dataGift', 'dataGiftMobile', 'advancedReporting'],
    },
    packageId: { type: String }, // addon id / catalog package id / BB package code
    giftVolume: Number,
    giftPricePerGB: Number,
    name: { type: String, required: true },
    lifecycleStatus: { type: String, default: 'Active' },
    description: { type: String },
    category: { type: String }, // vasAddon grouping, e.g. "Home Schooling & WFH"
    productSpecificationId: { type: String },

    // TMF620 ProductOffering attributes used by standard catalog operations.
    isBundle: Boolean,
    isSellable: Boolean,
    statusReason: String,
    version: String,
    agreement: [mongoose.Schema.Types.Mixed],
    attachment: [mongoose.Schema.Types.Mixed],
    bundledProductOffering: [mongoose.Schema.Types.Mixed],
    channel: [mongoose.Schema.Types.Mixed],
    marketSegment: [mongoose.Schema.Types.Mixed],
    place: [mongoose.Schema.Types.Mixed],
    prodSpecCharValueUse: [mongoose.Schema.Types.Mixed],
    productOfferingPrice: [mongoose.Schema.Types.Mixed],
    productOfferingTerm: [mongoose.Schema.Types.Mixed],
    productSpecification: mongoose.Schema.Types.Mixed,
    resourceCandidate: mongoose.Schema.Types.Mixed,
    serviceCandidate: mongoose.Schema.Types.Mixed,
    serviceLevelAgreement: mongoose.Schema.Types.Mixed,
    validFor: mongoose.Schema.Types.Mixed,
    '@type': String,
    '@baseType': String,
    '@schemaLocation': String,

    // pricing - used by vasAddon, dataGift, dataGiftMobile, advancedReporting
    prePrice: { type: String },
    postPrice: { type: String },
    taxValue: { type: String },
    prePaidTax: { type: String },
    postPaidTax: { type: String },

    // vasAddon-only extras
    payable: { type: Boolean, default: undefined },
    prePaidAllowed: { type: Boolean, default: undefined },
    postPaidAllowed: { type: Boolean, default: undefined },
    iconUrl: { type: String },
    colorCode: { type: String },
    recurring: { type: Boolean, default: undefined },

    // broadbandPackage-only fields
    packageType: { type: String }, // ADSL, SLT Fiber, SLT 4G
    packageGroup: { type: String }, // Standard, Any, Unlimited
    accessType: { type: String }, // Access mode supported by an interim package
    channelCount: { type: Number }, // PEO TV package channel count
    includedCallAllowance: { type: String }, // Voice package call allowance description
    phoneUnitOwnership: { type: String }, // Customer or SLT supplied phone unit
    tier: { type: Number }, // rank within packageType, used for upgrade/downgrade
    monthlyRental: { type: Number },
    standardGB: { type: Number },
    freeGB: { type: Number },
  },
  { timestamps: true, collection: 'tmf620_product_offerings' }
);

module.exports = mongoose.model('TMF620_ProductOffering', productOfferingSchema);
