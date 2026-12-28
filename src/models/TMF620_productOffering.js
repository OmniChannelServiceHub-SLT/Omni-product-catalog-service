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
      required: true,
      enum: ['vasAddon', 'broadbandPackage', 'peoPackage', 'voicePackage', 'peoVasProduct', 'dataGift', 'dataGiftMobile', 'advancedReporting'],
    },
    packageId: { type: String, required: true }, // addon id / catalog package id / BB package code
    giftVolume: Number,
    giftPricePerGB: Number,
    name: { type: String, required: true },
    lifecycleStatus: String,
    description: { type: String },
    isBundle: { type: Boolean },
    isSellable: { type: Boolean },
    statusReason: { type: String },
    productSpecification: { type: mongoose.Schema.Types.Mixed },
    productOfferingPrice: { type: [mongoose.Schema.Types.Mixed] },
    productOfferingTerm: { type: [mongoose.Schema.Types.Mixed] },
    productSpecificationCharacteristicUse: { type: [mongoose.Schema.Types.Mixed] },
    category: { type: String }, // vasAddon grouping, e.g. "Home Schooling & WFH"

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
